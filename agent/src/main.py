import requests
import logging
import time
import schedule
try:
    from .utils.config import (
        BACKEND_URL,
        API_KEY,
        DATA_INTERVAL,
        ACTION_POLL_INTERVAL,
        ENABLE_SCREENSHOT,
        SCREENSHOT_INTERVAL,
        ENABLE_COMPRESSION,
        FILTER_PROCESSES,
        MIN_CPU_PERCENT,
        MIN_MEMORY_MB,
        MAX_PROCESSES,
        MAX_CONNECTIONS
    )
    from .core.monitor import get_processes, get_system_info, get_cpu_usage, get_memory_usage, get_disk_usage
    from .core.network_monitor import get_network_connections, get_network_stats, get_network_interfaces
    from .core.screenshot import capture_screenshot, take_screenshot, capture_screenshot_base64
    from .core.machine_id import get_or_create_machine_id
    from .core.app_manager import (
        get_installed_applications,
        kill_process,
        uninstall_application_windows,
        disable_startup_program,
    )
    from .utils.data_filter import filter_processes, filter_network_connections, compress_data, get_compression_stats
except ImportError:
    from utils.config import (
        BACKEND_URL,
        API_KEY,
        DATA_INTERVAL,
        ACTION_POLL_INTERVAL,
        ENABLE_SCREENSHOT,
        SCREENSHOT_INTERVAL,
        ENABLE_COMPRESSION,
        FILTER_PROCESSES,
        MIN_CPU_PERCENT,
        MIN_MEMORY_MB,
        MAX_PROCESSES,
        MAX_CONNECTIONS
    )
    from core.monitor import get_processes, get_system_info, get_cpu_usage, get_memory_usage, get_disk_usage
    from core.network_monitor import get_network_connections, get_network_stats, get_network_interfaces
    from core.screenshot import capture_screenshot, take_screenshot, capture_screenshot_base64
    from core.machine_id import get_or_create_machine_id
    from core.app_manager import (
        get_installed_applications,
        kill_process,
        uninstall_application_windows,
        disable_startup_program,
    )
    from utils.data_filter import filter_processes, filter_network_connections, compress_data, get_compression_stats

def send_data():
    """Collect and send monitoring data to backend"""
    try:
        logging.debug("Starting data collection...")
        
        # Collect system info
        logging.debug("Collecting system info...")
        system_info = get_system_info()
        logging.debug(f"System info collected: {system_info.get('hostname', 'Unknown')}")
        
        # Collect processes
        logging.debug("Collecting processes...")
        processes = get_processes()
        original_process_count = len(processes)
        logging.debug(f"Collected {original_process_count} processes")
        
        # Filter processes if enabled
        if FILTER_PROCESSES:
            processes = filter_processes(
                processes,
                min_cpu_percent=MIN_CPU_PERCENT,
                min_memory_mb=MIN_MEMORY_MB,
                max_count=MAX_PROCESSES
            )
            logging.debug(f"Filtered to {len(processes)} processes (removed {original_process_count - len(processes)})")
        
        # Collect CPU usage
        logging.debug("Collecting CPU usage...")
        cpu_usage = get_cpu_usage()
        logging.debug(f"CPU usage: {cpu_usage}%")
        
        # Collect memory usage
        logging.debug("Collecting memory usage...")
        memory_usage = get_memory_usage()
        logging.debug(f"Memory usage: {memory_usage.get('percent', 0)}%")
        
        # Collect disk usage
        logging.debug("Collecting disk usage...")
        disk_usage = get_disk_usage()
        logging.debug(f"Collected {len(disk_usage)} disk partitions")
        
        # Collect network stats
        logging.debug("Collecting network stats...")
        network_stats = get_network_stats()
        logging.debug(f"Network stats collected: {network_stats.get('bytes_sent', 0)} bytes sent")
        
        # Collect network interfaces
        logging.debug("Collecting network interfaces...")
        network_interfaces = get_network_interfaces()
        logging.debug(f"Collected {len(network_interfaces)} network interfaces")
        
        # Collect network connections
        logging.debug("Collecting network connections...")
        network_connections = get_network_connections()
        original_connection_count = len(network_connections)
        
        # Filter connections
        network_connections = filter_network_connections(network_connections, max_count=MAX_CONNECTIONS)
        logging.debug(f"Collected {len(network_connections)} active connections (filtered from {original_connection_count})")
        
        # Collect installed applications
        logging.debug("Collecting installed applications...")
        installed_apps = get_installed_applications()
        logging.debug(f"Collected {len(installed_apps)} installed applications")
        
        # Build data payload
        data = {
            'machine_id': system_info['machine_id'],
            'processes': processes,
            'system_info': system_info,
            'cpu_usage': cpu_usage,
            'memory_usage': memory_usage,
            'disk_usage': disk_usage,
            'network_stats': network_stats,
            'network_interfaces': network_interfaces,
            'network_connections': network_connections,
            'installed_apps': installed_apps
        }
        
        # Prepare headers
        headers = {'Authorization': f'Bearer {API_KEY}'}
        
        # Compress data if enabled
        if ENABLE_COMPRESSION:
            compressed_data = compress_data(data)
            stats = get_compression_stats(data, compressed_data)
            logging.debug(f"Compression: {stats['original_bytes']} → {stats['compressed_bytes']} bytes ({stats['ratio_percent']}% saved)")
            
            headers['Content-Encoding'] = 'gzip'
            headers['Content-Type'] = 'application/json'
            payload = compressed_data
        else:
            payload = data
        
        logging.debug(f"Sending data to {BACKEND_URL}/ingest...")
        response = requests.post(
            f"{BACKEND_URL}/ingest", 
            data=payload if ENABLE_COMPRESSION else None,
            json=None if ENABLE_COMPRESSION else payload,
            headers=headers,
            timeout=10
        )
        
        if response.status_code == 200:
            if ENABLE_COMPRESSION:
                logging.info(f"✓ Data sent successfully from {system_info['hostname']} - {len(processes)}/{original_process_count} processes, {len(network_connections)}/{original_connection_count} connections (saved {stats['savings_kb']} KB)")
            else:
                logging.info(f"✓ Data sent successfully from {system_info['hostname']} - {len(processes)} processes, {len(network_connections)} connections")
        else:
            logging.error(f"✗ Failed to send data: HTTP {response.status_code} - {response.text}")
            
    except requests.exceptions.Timeout:
        logging.error("✗ Request timeout while sending data to backend")
    except requests.exceptions.ConnectionError:
        logging.error(f"✗ Connection error: Cannot reach backend at {BACKEND_URL}")
    except requests.exceptions.RequestException as e:
        logging.error(f"✗ Network error sending data: {e}")
    except Exception as e:
        logging.exception(f"✗ Unexpected error in send_data: {e}")

def send_screenshot():
    """Capture and send screenshot of all monitors"""
    if not ENABLE_SCREENSHOT:
        return
    
    try:
        logging.debug("Starting screenshot capture...")
        
        # Option 1: Save screenshots locally (all monitors)
        logging.debug("Capturing screenshots of all monitors...")
        saved_files = take_screenshot()
        
        if saved_files:
            logging.info(f"✓ Screenshots saved: {len(saved_files)} monitor(s) captured")
            for file_path in saved_files:
                logging.debug(f"  - {file_path}")
        else:
            logging.warning("⚠ No screenshots were saved")
        
        # Option 2: Send primary monitor screenshot to backend as base64
        logging.debug("Encoding primary monitor for backend transmission...")
        screenshot_b64 = capture_screenshot_base64()
        
        if screenshot_b64:
            logging.debug(f"Screenshot encoded: {len(screenshot_b64)} characters")
            
            data = {
                'machine_id': get_or_create_machine_id(),
                'screenshot': screenshot_b64,
                'type': 'screenshot'
            }
            
            logging.debug("Sending screenshot to backend...")
            response = requests.post(
                f"{BACKEND_URL}/ingest", 
                json=data,
                headers={'Authorization': f'Bearer {API_KEY}'},
                timeout=30
            )
            
            if response.status_code == 200:
                logging.info("✓ Screenshot sent to backend successfully")
            else:
                logging.error(f"✗ Failed to send screenshot: HTTP {response.status_code} - {response.text}")
        else:
            logging.error("✗ Failed to encode screenshot")
            
    except requests.exceptions.Timeout:
        logging.error("✗ Timeout while sending screenshot to backend")
    except requests.exceptions.RequestException as e:
        logging.error(f"✗ Network error sending screenshot: {e}")
    except Exception as e:
        logging.exception(f"✗ Unexpected error in send_screenshot: {e}")


def execute_action(action):
    """Execute a backend-issued action command and return a result object."""
    action_type = (action or {}).get('action_type')
    payload = (action or {}).get('payload') or {}

    if action_type == 'kill_process':
        pid = payload.get('pid')
        if pid is None:
            return {'success': False, 'message': 'pid is required'}
        try:
            pid = int(pid)
        except (TypeError, ValueError):
            return {'success': False, 'message': 'pid must be an integer'}
        return kill_process(pid)

    if action_type == 'uninstall_application':
        app_name = (payload.get('name') or '').strip()
        if not app_name:
            return {'success': False, 'message': 'name is required'}
        return uninstall_application_windows(app_name)

    if action_type == 'disable_startup_program':
        program_name = (payload.get('name') or '').strip()
        if not program_name:
            return {'success': False, 'message': 'name is required'}
        return disable_startup_program(program_name)

    return {'success': False, 'message': f'Unsupported action_type: {action_type}'}


def poll_pending_actions():
    """Poll backend for pending actions for this machine and execute them."""
    try:
        machine_id = get_or_create_machine_id()
        headers = {'Authorization': f'Bearer {API_KEY}'}
        endpoint = f"{BACKEND_URL}/machines/{machine_id}/actions/pending"

        logging.debug(f"Checking for pending actions: {endpoint}")
        response = requests.get(endpoint, headers=headers, timeout=10)

        if response.status_code != 200:
            logging.warning(f"Action poll failed: HTTP {response.status_code} - {response.text}")
            return

        actions = response.json()
        if not isinstance(actions, list):
            logging.warning(f"Unexpected actions response format: {type(actions)}")
            return

        if not actions:
            logging.debug("No pending actions")
            return

        logging.info(f"Received {len(actions)} pending action(s)")

        for action in actions:
            action_id = action.get('id')
            action_type = action.get('action_type')
            logging.info(f"Executing action #{action_id}: {action_type}")

            status = 'failed'
            result_payload = {}
            error_message = None

            try:
                execution_result = execute_action(action)
                result_payload = execution_result or {}
                if execution_result.get('success'):
                    status = 'completed'
                    logging.info(f"✓ Action #{action_id} completed")
                else:
                    status = 'failed'
                    error_message = execution_result.get('message', 'Action failed')
                    logging.warning(f"✗ Action #{action_id} failed: {error_message}")
            except Exception as action_error:
                status = 'failed'
                result_payload = {'success': False}
                error_message = str(action_error)
                logging.exception(f"✗ Exception executing action #{action_id}: {action_error}")

            result_endpoint = f"{BACKEND_URL}/machines/{machine_id}/actions/{action_id}/result"
            result_body = {
                'status': status,
                'result': result_payload,
                'error': error_message,
            }

            try:
                result_response = requests.post(
                    result_endpoint,
                    json=result_body,
                    headers=headers,
                    timeout=10,
                )
                if result_response.status_code != 200:
                    logging.error(
                        f"Failed to submit result for action #{action_id}: "
                        f"HTTP {result_response.status_code} - {result_response.text}"
                    )
            except requests.exceptions.RequestException as post_error:
                logging.error(f"Failed to post result for action #{action_id}: {post_error}")

    except requests.exceptions.RequestException as e:
        logging.error(f"Action poll network error: {e}")
    except Exception as e:
        logging.exception(f"Unexpected error in poll_pending_actions: {e}")

def run_agent():
    """Main agent loop with scheduling"""
    logging.info("=" * 60)
    logging.info("🚀 Starting Windows Monitoring Agent")
    logging.info("=" * 60)
    
    try:
        machine_id = get_or_create_machine_id()
        logging.info(f"📋 Machine ID: {machine_id}")
        logging.info(f"🌐 Backend URL: {BACKEND_URL}")
        logging.info(f"⏱️  Data interval: {DATA_INTERVAL} seconds")
        logging.info(f"🧭 Action poll interval: {ACTION_POLL_INTERVAL} seconds")
        
        if ENABLE_SCREENSHOT:
            logging.info(f"📸 Screenshot capture: ENABLED (every {SCREENSHOT_INTERVAL // 60} minutes)")
        else:
            logging.info("📸 Screenshot capture: DISABLED")
        
        logging.info("-" * 60)
        
    except Exception as e:
        logging.error(f"✗ Error during initialization: {e}")
        return
    
    # Send initial data
    logging.info("📤 Sending initial data...")
    send_data()

    # Check for pending commands once on startup
    logging.info("📥 Checking for pending actions...")
    poll_pending_actions()
    
    # Schedule periodic data collection
    logging.debug(f"⏰ Scheduling data collection every {DATA_INTERVAL} seconds")
    schedule.every(DATA_INTERVAL).seconds.do(send_data)

    # Schedule periodic action polling
    logging.debug(f"⏰ Scheduling action polling every {ACTION_POLL_INTERVAL} seconds")
    schedule.every(ACTION_POLL_INTERVAL).seconds.do(poll_pending_actions)
    
    # Schedule screenshot capture if enabled
    if ENABLE_SCREENSHOT:
        logging.debug(f"⏰ Scheduling screenshot capture every {SCREENSHOT_INTERVAL} seconds")
        schedule.every(SCREENSHOT_INTERVAL).seconds.do(send_screenshot)
    
    logging.info("✓ Agent is running and monitoring...")
    logging.info("=" * 60)
    
    # Run scheduler loop
    error_count = 0
    while True:
        try:
            schedule.run_pending()
            time.sleep(1)
            error_count = 0  # Reset error count on success
            
        except KeyboardInterrupt:
            logging.info("\n" + "=" * 60)
            logging.info("🛑 Agent stopped by user (Ctrl+C)")
            logging.info("=" * 60)
            break
            
        except Exception as e:
            error_count += 1
            logging.error(f"✗ Error in agent loop (count: {error_count}): {e}")
            
            if error_count > 10:
                logging.critical("❌ Too many errors (>10), agent may be unstable")
                logging.info("⏳ Waiting 30 seconds before continuing...")
                time.sleep(30)
                error_count = 0
            else:
                logging.debug("⏳ Waiting 5 seconds before retry...")
                time.sleep(5)

if __name__ == "__main__":
    run_agent()