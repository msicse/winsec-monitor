from fastapi import FastAPI, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from sqlalchemy import desc
from .database.database import SessionLocal, AgentData, AgentAction
from pydantic import BaseModel, Field
from datetime import datetime, timedelta
import logging
import gzip
import json
import os
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional, List, Dict, Any

app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for dev; restrict in prod
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class IngestData(BaseModel):
    machine_id: str
    processes: list
    system_info: dict
    cpu_usage: float = None
    memory_usage: dict = None
    disk_usage: list = None
    network_stats: dict = None
    network_interfaces: list = None
    network_connections: list = None
    installed_apps: list = None  # List of installed applications
    screenshot: str = None  # Base64 encoded screenshot
    type: str = None  # 'data' or 'screenshot'


class ActionRequest(BaseModel):
    action_type: str
    payload: Dict[str, Any] = Field(default_factory=dict)
    requested_by: Optional[str] = "frontend"


class ActionResultRequest(BaseModel):
    status: str
    result: Dict[str, Any] = Field(default_factory=dict)
    error: Optional[str] = None


ALLOWED_ACTION_TYPES = {
    "kill_process",
    "uninstall_application",
    "disable_startup_program",
}


def is_screenshot_record(record: AgentData) -> bool:
    data = record.data or {}
    return data.get("type") == "screenshot"


def has_screenshot(record: AgentData) -> bool:
    data = record.data or {}
    return bool(data.get("screenshot"))


def is_data_record(record: AgentData) -> bool:
    data = record.data or {}
    if data.get("type") == "screenshot":
        return False

    # A telemetry record should have at least one core telemetry field.
    core_fields = [
        "system_info",
        "processes",
        "cpu_usage",
        "memory_usage",
        "disk_usage",
        "network_stats",
        "network_interfaces",
        "network_connections",
        "installed_apps",
    ]
    return any(field in data for field in core_fields)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def verify_action_auth(request: Request):
    configured_token = (
        os.getenv("BACKEND_API_KEY", "").strip()
        or os.getenv("API_KEY", "").strip()
    )
    if not configured_token:
        return

    auth_header = request.headers.get("authorization", "").strip()
    expected = f"Bearer {configured_token}"
    if auth_header != expected:
        raise HTTPException(status_code=401, detail="Unauthorized")

@app.post("/ingest")
async def ingest_data(request: Request, db: Session = Depends(get_db)):
    # Check if data is compressed
    content_encoding = request.headers.get('content-encoding', '').lower()
    
    try:
        if content_encoding == 'gzip':
            # Handle compressed data
            compressed_body = await request.body()
            decompressed_body = gzip.decompress(compressed_body)
            data_dict = json.loads(decompressed_body.decode('utf-8'))
            logging.debug(f"Received compressed data: {len(compressed_body)} bytes → {len(decompressed_body)} bytes")
        else:
            # Handle uncompressed data (Pydantic model)
            data_dict = await request.json()
        
        # Validate required fields
        if 'machine_id' not in data_dict:
            raise HTTPException(status_code=400, detail="machine_id is required")
        
        machine_id = data_dict['machine_id']
        
        # Build comprehensive data object
        data_obj = {
            "processes": data_dict.get('processes', []),
            "system_info": data_dict.get('system_info', {})
        }
        
        # Add optional fields if provided
        if 'cpu_usage' in data_dict:
            data_obj["cpu_usage"] = data_dict['cpu_usage']
        if 'memory_usage' in data_dict:
            data_obj["memory_usage"] = data_dict['memory_usage']
        if 'disk_usage' in data_dict:
            data_obj["disk_usage"] = data_dict['disk_usage']
        if 'network_stats' in data_dict:
            data_obj["network_stats"] = data_dict['network_stats']
        if 'network_interfaces' in data_dict:
            data_obj["network_interfaces"] = data_dict['network_interfaces']
        if 'network_connections' in data_dict:
            data_obj["network_connections"] = data_dict['network_connections']
        if 'installed_apps' in data_dict:
            data_obj["installed_apps"] = data_dict['installed_apps']
        if 'screenshot' in data_dict:
            data_obj["screenshot"] = data_dict['screenshot']
        if 'type' in data_dict:
            data_obj["type"] = data_dict['type']
        elif 'screenshot' in data_dict:
            data_obj["type"] = "screenshot"
        else:
            data_obj["type"] = "data"
        
        db_data = AgentData(
            machine_id=machine_id, 
            data=data_obj, 
            timestamp=datetime.utcnow()
        )
        db.add(db_data)
        db.commit()
        
        process_count = len(data_obj.get('processes', []))
        logging.info(f"Data ingested from {machine_id}: {process_count} processes")
        
        return {
            "message": "Data ingested", 
            "timestamp": db_data.timestamp,
            "compressed": content_encoding == 'gzip'
        }
        
    except gzip.BadGzipFile:
        logging.error("Failed to decompress data: Invalid gzip format")
        raise HTTPException(status_code=400, detail="Invalid compressed data")
    except json.JSONDecodeError as e:
        logging.error(f"Failed to parse JSON: {e}")
        raise HTTPException(status_code=400, detail="Invalid JSON format")
    except Exception as e:
        logging.error(f"Error ingesting data: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/data")
def get_data(machine_id: str = None, include_screenshots: bool = False, db: Session = Depends(get_db)):
    query = db.query(AgentData)
    if machine_id:
        query = query.filter(AgentData.machine_id == machine_id)

    records = query.order_by(desc(AgentData.timestamp)).all()
    if include_screenshots:
        return records

    return [record for record in records if is_data_record(record)]

@app.get("/machines")
def get_machines(db: Session = Depends(get_db)):
    """Get list of all machines with summary information"""
    try:
        # Pull records newest-first and keep the first telemetry record per machine.
        records = db.query(AgentData).order_by(desc(AgentData.timestamp)).all()
        latest_data_by_machine = {}
        for record in records:
            if record.machine_id in latest_data_by_machine:
                continue
            if is_data_record(record):
                latest_data_by_machine[record.machine_id] = record

        machines = []
        for record in latest_data_by_machine.values():
            data = record.data
            system_info = data.get('system_info', {})
            
            # Calculate status (online if last seen within 5 minutes)
            time_diff = datetime.utcnow() - record.timestamp
            is_online = time_diff < timedelta(minutes=5)
            
            machine_summary = {
                "machine_id": record.machine_id,
                "hostname": system_info.get('hostname', 'Unknown'),
                "os": system_info.get('os', 'Unknown'),
                "platform": system_info.get('platform', 'Unknown'),
                "cpu_count": system_info.get('cpu_count', 0),
                "cpu_usage": data.get('cpu_usage', 0),
                "memory_usage": data.get('memory_usage', {}),
                "disk_usage": data.get('disk_usage', []),
                "process_count": len(data.get('processes', [])),
                "network_connections": len(data.get('network_connections', [])),
                "last_seen": record.timestamp,
                "status": "online" if is_online else "offline",
                "id": record.id
            }
            machines.append(machine_summary)
        
        return {
            "total": len(machines),
            "machines": machines
        }
    except Exception as e:
        logging.error(f"Error fetching machines: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/machines/{machine_id}")
def get_machine_details(
    machine_id: str, 
    limit: int = 10,
    db: Session = Depends(get_db)
):
    """Get detailed information for a specific machine with history"""
    try:
        records = db.query(AgentData).filter(
            AgentData.machine_id == machine_id
        ).order_by(desc(AgentData.timestamp)).limit(limit).all()

        records = [record for record in records if is_data_record(record)]
        
        if not records:
            raise HTTPException(status_code=404, detail="Machine not found")
        
        return {
            "machine_id": machine_id,
            "record_count": len(records),
            "records": [
                {
                    "id": record.id,
                    "timestamp": record.timestamp,
                    "data": record.data
                } for record in records
            ]
        }
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error fetching machine details: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/machines/{machine_id}/latest")
def get_machine_latest(machine_id: str, db: Session = Depends(get_db)):
    """Get the latest snapshot for a specific machine"""
    try:
        records = db.query(AgentData).filter(
            AgentData.machine_id == machine_id
        ).order_by(desc(AgentData.timestamp)).all()

        if not records:
            raise HTTPException(status_code=404, detail="Machine not found")

        latest_data_record = next((record for record in records if is_data_record(record)), None)
        latest_screenshot_record = next((record for record in records if has_screenshot(record)), None)

        reference_record = latest_data_record or latest_screenshot_record
        if not reference_record:
            raise HTTPException(status_code=404, detail="Machine not found")

        data = latest_data_record.data if latest_data_record else {}
        system_info = data.get('system_info', {})

        # Calculate status
        time_diff = datetime.utcnow() - reference_record.timestamp
        is_online = time_diff < timedelta(minutes=5)

        screenshot_data = None
        if latest_screenshot_record:
            screenshot_data = (latest_screenshot_record.data or {}).get('screenshot')
        if not screenshot_data:
            screenshot_data = data.get('screenshot')
        
        return {
            "machine_id": reference_record.machine_id,
            "timestamp": reference_record.timestamp,
            "status": "online" if is_online else "offline",
            "system_info": system_info,
            "cpu_usage": data.get('cpu_usage'),
            "memory_usage": data.get('memory_usage'),
            "disk_usage": data.get('disk_usage'),
            "network_stats": data.get('network_stats'),
            "network_interfaces": data.get('network_interfaces'),
            "network_connections": data.get('network_connections'),
            "processes": data.get('processes', []),
            "installed_apps": data.get('installed_apps', []),
            "screenshot": screenshot_data
        }
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error fetching latest machine data: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/machines/{machine_id}/history")
def get_machine_history(
    machine_id: str,
    hours: int = 24,
    db: Session = Depends(get_db)
):
    """Get historical data for a specific machine"""
    try:
        since = datetime.utcnow() - timedelta(hours=hours)
        
        records = db.query(AgentData).filter(
            AgentData.machine_id == machine_id,
            AgentData.timestamp >= since
        ).order_by(AgentData.timestamp).all()

        records = [record for record in records if is_data_record(record)]
        
        if not records:
            raise HTTPException(status_code=404, detail="No data found for machine")
        
        # Extract time-series data
        history = {
            "machine_id": machine_id,
            "period_hours": hours,
            "data_points": []
        }
        
        for record in records:
            data = record.data
            history["data_points"].append({
                "timestamp": record.timestamp,
                "cpu_usage": data.get('cpu_usage'),
                "memory_usage": data.get('memory_usage', {}).get('percent'),
                "process_count": len(data.get('processes', [])),
                "network_connections": len(data.get('network_connections', []))
            })
        
        return history
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error fetching machine history: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/machines/{machine_id}/actions")
def queue_machine_action(
    machine_id: str,
    action: ActionRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    verify_action_auth(request)

    if action.action_type not in ALLOWED_ACTION_TYPES:
        raise HTTPException(status_code=400, detail=f"Unsupported action_type: {action.action_type}")

    db_action = AgentAction(
        machine_id=machine_id,
        action_type=action.action_type,
        payload=action.payload or {},
        requested_by=action.requested_by,
        status="pending",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )

    db.add(db_action)
    db.commit()
    db.refresh(db_action)

    return {
        "message": "Action queued",
        "action_id": db_action.id,
        "status": db_action.status,
    }


@app.get("/machines/{machine_id}/actions/pending")
def get_pending_machine_actions(
    machine_id: str,
    request: Request,
    limit: int = 10,
    db: Session = Depends(get_db)
):
    verify_action_auth(request)

    limit = max(1, min(limit, 100))
    actions = db.query(AgentAction).filter(
        AgentAction.machine_id == machine_id,
        AgentAction.status == "pending",
    ).order_by(AgentAction.created_at).limit(limit).all()

    now = datetime.utcnow()
    for action in actions:
        action.status = "in_progress"
        action.started_at = now
        action.updated_at = now
    if actions:
        db.commit()

    return [
        {
            "id": action.id,
            "machine_id": action.machine_id,
            "action_type": action.action_type,
            "payload": action.payload or {},
            "requested_by": action.requested_by,
            "created_at": action.created_at,
        }
        for action in actions
    ]


@app.post("/machines/{machine_id}/actions/{action_id}/result")
def submit_machine_action_result(
    machine_id: str,
    action_id: int,
    result: ActionResultRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    verify_action_auth(request)

    action = db.query(AgentAction).filter(
        AgentAction.id == action_id,
        AgentAction.machine_id == machine_id,
    ).first()

    if not action:
        raise HTTPException(status_code=404, detail="Action not found")

    final_status = result.status.lower().strip()
    if final_status not in {"completed", "failed"}:
        final_status = "failed"

    action.status = final_status
    action.result = result.result or {}
    action.error = result.error
    action.completed_at = datetime.utcnow()
    action.updated_at = datetime.utcnow()

    db.commit()

    return {
        "message": "Action result saved",
        "action_id": action.id,
        "status": action.status,
    }


@app.get("/machines/{machine_id}/actions")
def list_machine_actions(
    machine_id: str,
    request: Request,
    limit: int = 25,
    db: Session = Depends(get_db)
):
    verify_action_auth(request)

    limit = max(1, min(limit, 200))
    actions = db.query(AgentAction).filter(
        AgentAction.machine_id == machine_id,
    ).order_by(desc(AgentAction.created_at)).limit(limit).all()

    return {
        "machine_id": machine_id,
        "actions": [
            {
                "id": action.id,
                "action_type": action.action_type,
                "payload": action.payload or {},
                "status": action.status,
                "result": action.result or {},
                "error": action.error,
                "requested_by": action.requested_by,
                "created_at": action.created_at,
                "started_at": action.started_at,
                "completed_at": action.completed_at,
            }
            for action in actions
        ],
    }