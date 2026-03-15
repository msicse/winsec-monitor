# Monitoring Backend (FastAPI)

Ingestion and query API for machine monitoring data.

## Prerequisites

- Python 3.10+

## Installation

From the `backend` folder:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

## Configuration

`DATABASE_URL` is loaded from `.env`.

- Default SQLite: `sqlite:///./monitoring.db`
- Example file: `backend/.env.example`

The database table is created automatically on app startup.

## Run (Development)

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- API base URL: `http://localhost:8000`
- Swagger docs: `http://localhost:8000/docs`

## Production Note

For production, run without `--reload` and place the API behind a reverse proxy.