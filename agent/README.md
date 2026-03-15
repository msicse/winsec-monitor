# Windows Monitoring Agent

Collects system telemetry from a Windows machine and sends it to the backend API.

## Prerequisites

- Python 3.10+
- Backend API running (default: `http://localhost:8000`)

## Installation

From the `agent` folder:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Update `.env` as needed (at minimum confirm `BACKEND_URL`).

## Run Locally

```powershell
python -m src.main
```

Logs are written to `agent/logs/` by default.

## Important Environment Variables

- `BACKEND_URL`: Backend base URL (default: `http://localhost:8000`)
- `API_KEY`: API key used in the Authorization header
- `DATA_INTERVAL`: Data send interval in seconds
- `ENABLE_SCREENSHOT`: `True`/`False` for screenshot capture
- `SCREENSHOT_INTERVAL`: Screenshot interval in seconds

## Run as Windows Service (Optional)

Use deployment scripts in `agent/deployment/`:

- `install_agent.ps1`
- `uninstall_agent.ps1`
- See `agent/deployment/QUICK_START.md` for service setup.