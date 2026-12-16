# ProjectDisplayer

This repository contains the Practice School showcase frontend and API backend.

## Repository layout

- `ProjectShowCase/` — Vite/React frontend.
- `backend/` — Express API, PostgreSQL migrations, Docker Compose services, and workers.

## Local development

Start the backend's supporting services from `backend/`:

```powershell
cd backend
docker compose up -d
```

Configure `backend/.env` using `backend/.env.example`, install backend dependencies with `npm ci`, and start the API with `npm run dev`. Apply database migrations with `npm run db:migrate` after configuring PostgreSQL.

In another terminal, run the frontend:

```powershell
cd ProjectShowCase
npm ci
npm run dev
```

The local frontend API URL is configured in the ignored `ProjectShowCase/.env.local` file. Keep real `.env` files and credentials out of Git.

For the client-facing production deployment procedure, start with [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md). Backend commands and API contracts are documented in `backend/README.md` and `backend/API.md`.
