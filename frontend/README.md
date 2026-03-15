# SecMind Pro Frontend (React + Vite)

Alternative dashboard frontend for machine monitoring data.

## Prerequisites

- Node.js 18+
- Backend API running (default: `http://localhost:8000`)

## Installation

From the `frontend_react` folder:

```powershell
npm install
Copy-Item .env.example .env
```

Set backend URL in `.env`:

```env
VITE_API_URL=http://localhost:8000
```

## Run (Development)

```powershell
npm run dev
```

Open `http://localhost:5173`.

## Build and Preview

```powershell
npm run build
npm run preview
```

## Lint

```powershell
npm run lint
```
