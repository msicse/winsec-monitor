# Windows Services Monitoring Stack

Monorepo for a machine monitoring system with these components:

- `backend/`: FastAPI ingestion and query API
- `agent/`: Windows monitoring agent that sends telemetry to backend
- `frontend/`: Next.js dashboard
- `frontend_react/`: React + Vite dashboard (alternative frontend)

## Prerequisites

- Windows PowerShell
- Python 3.10+
- Node.js 18+

## Quick Start (Full Stack)

Run these in separate terminals.

### 1. Start Backend (first)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Verify: `http://localhost:8000/docs`

### 2. Start Agent (second)

```powershell
cd agent
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python -m src.main
```

Agent defaults:

- `BACKEND_URL=http://localhost:8000`
- Logs in `agent/logs/`

### 3. Start a Frontend (third)

Choose one frontend.

#### Option A: Next.js (`frontend/`)

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open: `http://localhost:3000`

#### Option B: React + Vite (`frontend_react/`)

```powershell
cd frontend_react
npm install
Copy-Item .env.example .env
npm run dev
```

Open: `http://localhost:5173`

## Environment Files

- `backend/.env.example` -> copy to `backend/.env`
- `agent/.env.example` -> copy to `agent/.env`
- `frontend/.env.example` -> copy to `frontend/.env.local`
- `frontend_react/.env.example` -> copy to `frontend_react/.env`

## Typical Startup Order

1. Backend
2. Agent
3. Frontend

If the frontend loads but shows no data, check:

- Backend is running on `http://localhost:8000`
- Agent `BACKEND_URL` points to backend
- Frontend API URL env var points to backend
