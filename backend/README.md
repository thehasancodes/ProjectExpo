# Practice School Backend

Initial backend foundation for the Practice School Project Showcase and Management Platform.

## Requirements

- Node.js 20 or newer
- npm

## Run locally

1. Install packages with `npm install`.
2. Copy `.env.example` to `.env` and adjust local settings.
3. Start the development server with `npm run dev`.
4. Check `http://127.0.0.1:3000/health`.

To exercise Google sign-in locally, run `npm run dev:auth-client` in a second terminal and open `http://localhost:5173`. Use its Google button, complete consent in your browser, then use the page's refresh and logout buttons. This small client is only for local development; it is not the production frontend. The backend callback defaults to `http://localhost:5173/auth/callback`.

## Local media processing

The media pipeline uses a private Silo bucket, Redis, BullMQ, and FFmpeg. Local settings are stored in `.env`; generated Silo credentials are not committed.

1. Start local infrastructure with `docker compose up -d redis silo`.
2. Apply migrations with `npm run db:migrate`.
3. Create the private bucket and set its browser CORS rules with `npm run storage:init`.
4. Run the API with `npm run dev` and the media worker with `npm run media:worker` in separate terminals.

The worker requires `ffmpeg` and `ffprobe` on `PATH`, or their executable paths in `FFMPEG_PATH` and `FFPROBE_PATH`. The 30 MB upload cap is a configurable prototype limit, not a final production limit. The local Silo console is at `http://localhost:9001`; the S3 API is at `http://localhost:9000`.

## Docker app profile

The default Compose services are Redis and Silo. `docker compose --profile app up -d --build` also builds and starts the API, media worker, and email notification worker. The API is bound to `127.0.0.1:3000` for a same-host HTTPS reverse proxy. The production-style container profile expects a hosted PostgreSQL URL and production-ready Google, SMTP, Silo, and auth-secret values in `.env`; do not use local loopback SMTP/Silo endpoints inside containers. Apply migrations from a trusted deployment runner before starting a new application version. See [`docs/production-readiness.md`](docs/production-readiness.md) before deploying.

## First administrator

There is no public administrator signup route. After the chosen person signs in with Google once, an operator with direct database access can promote that existing verified account with `npm run admin:promote -- --email <google-email> --confirm-email <same-google-email>`. The command checks the active account and verified Google identity, then records the promotion in `audit_logs`.

`GET /health` is a liveness check that does not depend on other services. `GET /ready` checks PostgreSQL, Redis, and Silo and returns `503` unless all three are reachable. The API process must be able to reach the private database and storage endpoints; do not expose Redis or Silo directly to the public internet.
Set `DATABASE_URL` in `.env` before running Drizzle commands. PostgreSQL must be running before `npm run db:migrate`.
Before using authentication, generate and set `AUTH_ACCESS_TOKEN_SECRET`. Configure SMTP to enable email/password registration. Google sign-in requires Google OAuth client credentials and a callback URL matching the Google Cloud OAuth client configuration. Do not commit `.env` or share these secrets.
Production startup requires `DATABASE_URL`, the JWT secret, all Google OAuth settings, and SMTP host/from settings; incomplete production configuration is rejected at startup.

## Scripts

- `npm run dev` — start with Node's watch mode.
- `npm start` — start the API server.
- `npm run db:generate` — generate a migration from `src/database/schema.js`.
- `npm run db:migrate` — apply generated migrations to the PostgreSQL database configured by `DATABASE_URL`.
- `npm test` — run the Node.js test suite.

## Authentication routes

The initial auth routes are mounted at `/api/v1/auth`:

- `POST /register`, `POST /email/verify`, `POST /email/resend`
- `POST /login`, `POST /refresh`, `POST /logout`
- `GET /google/login`, `GET /google/callback`, `POST /google/link`, `POST /google/exchange`

Access JWTs expire after 15 minutes. A device's HttpOnly refresh-cookie session has a 90-day absolute lifetime and rotates on refresh; detected token reuse revokes that session. Email verification links expire after 24 hours and are single-use. Cookie-authenticated requests require an allowed `Origin`. For a cross-site frontend/API deployment, use HTTPS and set `AUTH_COOKIE_SAME_SITE=none`; otherwise use `lax` or `strict`.

Google login uses authorization code flow with state, nonce, and PKCE. It returns a short-lived one-time exchange code in the frontend URL fragment; the frontend exchanges that code with the API rather than receiving tokens in a URL query or fragment.
The frontend should read and immediately remove the exchange code fragment from browser history. The verification email link also places its token in a fragment; the frontend submits it to `POST /email/verify`.

## Project submission routes

- `POST /api/v1/projects` — submit one project as the authenticated student. Accepts `title`, `description`, `technologyStack`, `githubUrl`, optional `hostedUrl`, and optional collaborator `{ name, email }` entries.
- `GET /api/v1/projects/mine` — list the authenticated student's projects and latest review outcome; accepts `limit` (1–50) and `offset`.

The submitter and project owner are always derived from the access token, not request data. Collaborators are saved as unlinked names/emails; matching email addresses never link user accounts. The GitHub URL must be an HTTPS repository URL on `github.com`; public accessibility is still verified during admin review. A project starts in `pending_review`. A ready video is required before approval/publication; upload authorization, Silo storage, processing, admin review, and public media routes are implemented and documented in `API.md`.

Product scope and unresolved decisions are tracked in `AGENTS/` and `PROGRESS.md`.
