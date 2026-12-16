# Client Deployment Guide

This guide explains how to deploy the Practice School project showcase from this repository on one Linux server. The repository contains:

- `backend/` — Express API, database migrations, Redis, Silo object storage, and background workers.
- `ProjectShowCase/` — Vite/React frontend. It is built and hosted separately; Docker Compose does not serve it.

The backend uses Google OAuth for sign-in and Supabase for hosted PostgreSQL. Supabase Auth is not used. Redis and Silo run as containers on the server.

## 1. Accounts and infrastructure to prepare

The client or server operator must provide:

1. A Linux server with Docker Engine and the Docker Compose plugin, plus a domain and DNS access.
2. A Supabase project and a PostgreSQL connection URL reachable from the server. Use a connection method suitable for both migrations and the running application.
3. A Google OAuth client owned by the client. Add the production website as an authorized origin and register the backend callback URI shown below.
4. An SMTP provider account and a verified sender address/domain for notification email.
5. Enough persistent server disk for Silo video files, plus a separate backup destination and an agreed retention policy.

Do not send production secrets in email or commit them to Git. Put them directly in the server's `backend/.env` and restrict file permissions to the deployment operator.

## 2. Choose the production URLs

The examples below assume:

- Website: `https://rustlabs.in`
- API: `https://api.rustlabs.in`

Use the actual registered domains if these names are unavailable. Create DNS records that point both names to the server. Configure a reverse proxy such as Nginx or Caddy to terminate HTTPS. The API container only binds to `127.0.0.1:3000`; proxy public API traffic to that port. Serve the frontend's built `dist/` directory over HTTPS and configure the static host to return `index.html` for frontend routes such as `/auth/callback`.

Configure the Google OAuth client with:

- Authorized JavaScript origin: `https://rustlabs.in`
- Authorized redirect URI: `https://api.rustlabs.in/api/v1/auth/google/callback`

The backend will redirect successful sign-ins to `https://rustlabs.in/auth/callback`.

## 3. Get the repository onto the server

Clone the GitHub repository, then enter the backend directory:

```bash
git clone <repository-url>
cd <repository-folder>/backend
cp .env.example .env
chmod 600 .env
```

Edit `backend/.env` on the server. Set the production values for:

- `NODE_ENV=production`
- `DATABASE_URL` — the Supabase PostgreSQL URL
- `AUTH_ACCESS_TOKEN_SECRET` — generate a new random secret; do not reuse a development value
- `CORS_ORIGINS=https://rustlabs.in`
- `FRONTEND_BASE_URL=https://rustlabs.in`
- `FRONTEND_AUTH_CALLBACK_URL=https://rustlabs.in/auth/callback`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI=https://api.rustlabs.in/api/v1/auth/google/callback`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, `SMTP_SECURE`, `SMTP_USER`, and `SMTP_PASSWORD`
- `SILO_ROOT_USER` and `SILO_ROOT_PASSWORD` for the private Silo service
- `OBJECT_STORAGE_ACCESS_KEY_ID` and `OBJECT_STORAGE_SECRET_ACCESS_KEY` for the backend's Silo account, plus the bucket settings

Use unique, strong secrets. Do not use the example values. The Compose file supplies the internal container addresses for Redis and Silo to the API and media worker; keep those services on the private Docker network. Keep the Silo console and Redis unavailable from the public internet.

Set `AUTH_COOKIE_SAME_SITE` according to the actual frontend/API relationship. If both are subdomains of the same site, `lax` is usually appropriate. If they are truly cross-site, use `none` only with HTTPS on both.

## 4. Start supporting services and apply database migrations

From `backend/`, start Redis and Silo:

```bash
docker compose up -d
docker compose ps
```

Install the locked backend dependencies and apply the checked-in migrations to the production database:

```bash
npm ci
npm run db:migrate
```

Run migrations once as a controlled deployment step before starting the new application version. Do not run migrations independently from multiple application containers.

Build the backend image and initialize the private Silo bucket and its browser CORS rule:

```bash
docker compose --profile app run --build --rm api npm run storage:init
```

The `CORS_ORIGINS` value must contain the exact frontend origin. The bucket should remain private; users upload through short-lived signed forms and public media URLs are issued only for published projects.

## 5. Start the API and workers

Start the production application profile:

```bash
docker compose --profile app up -d --build
docker compose ps
```

The `app` profile starts the API, video-processing worker, and email-notification worker. Plain `docker compose up -d` starts only Redis and Silo.

Check the API from the server:

```bash
curl -fsS https://api.rustlabs.in/health
curl -fsS https://api.rustlabs.in/ready
```

`/ready` should return HTTP 200 and report PostgreSQL, Redis, and Silo ready. If it does not, inspect `docker compose logs api media-worker notifications-worker` and verify the environment and network settings.

## 6. Build and host the frontend

The frontend is deployed separately from Compose. From a second directory or deployment runner, enter `ProjectShowCase/` and build it with the production API URL:

```bash
cd <repository-folder>/ProjectShowCase
npm ci
VITE_DATA_MODE=api VITE_API_BASE_URL=https://api.rustlabs.in/api/v1 npm run build
```

Publish the generated `dist/` files to the client's static hosting service or copy them to the HTTPS web server. Configure SPA fallback to `index.html`. `VITE_API_BASE_URL` is embedded at build time; rebuild the frontend if the API URL changes.

## 7. Promote the first administrator

The chosen admin must first sign in once with Google through the production website. Then, from `backend/` on a trusted machine with the production database configuration loaded, run:

```bash
npm run admin:promote -- --email <verified-google-email> --confirm-email <same-email>
```

The command promotes only an existing active account with a matching verified Google identity. There is no public administrator signup. Keep the command and database access restricted to trusted operators.

## 8. Smoke-test before inviting users

1. Sign in with Google and confirm the browser returns to the website.
2. Submit a student project with a valid GitHub URL and an MP4 video.
3. Confirm the media worker reaches `ready` and the submission appears in the admin review queue.
4. Approve the project and verify it appears on the public showcase; then verify unpublish and republish.
5. Test permanent deletion only with a disposable project. Confirm the project disappears and its Silo objects are removed.
6. Check notification email delivery and the notification worker logs.

## 9. Backups and ongoing operations

This repository does not configure automatic backups. Before accepting real users, agree on database and Silo backup retention, recovery point and recovery time objectives, access controls, and restore drills. Supabase database backups do not back up the Silo media volume. Arrange encrypted off-server Silo backups and monitor disk capacity, `/ready`, worker failures, and failed email deliveries.

For a later release, pull the reviewed commit, apply any reviewed migrations once, rebuild/restart the Compose app profile, rebuild and redeploy the frontend, and repeat the smoke checks. Keep `.env` and all provider credentials out of Git throughout.

## What deployment does not automate

- Creating the Supabase project, Google OAuth client, SMTP account, DNS records, TLS certificate, or backup destination.
- Hosting the frontend static build.
- Applying migrations automatically at application startup.
- Promoting the first administrator.
- Production Silo backup and restore.

The backend variable template is `backend/.env.example`; the frontend template is `ProjectShowCase/.env.example`. The API route reference and first-admin command are in `backend/API.md`.
