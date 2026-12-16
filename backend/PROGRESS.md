# Backend Project Progress

## Status

Requirements discussion and initial scope reconciliation are complete. The server foundation, approved database schema, and first authentication flows are implemented; the initial migration is applied to the configured local PostgreSQL database.

## Agreed baseline

- Build the backend in the `backend-expo` project root.
- Use the detailed `AGENTS/SKILL.md` as the parent engineering guide.
- Current product scope is the reduced scope in `AGENTS/changed-scope.md` and `AGENTS/Updated-agent-skill.md`.
- Node.js, Express, JavaScript, npm, PostgreSQL, Drizzle, Zod, JWT access tokens with rotating refresh tokens, Argon2id, Google OAuth/OIDC, REST `/api/v1`, OpenAPI 3.1, Pino, Silo (S3-compatible), FFmpeg, BullMQ/Redis and Docker Compose.
- Student Google sign-up is allowed. Administrators are not publicly registered.
- Email/password registrations require verification before normal use; Google sign-up requires a verified Google identity.
- Account linking is allowed only through an explicit authenticated flow; do not link solely by matching emails.
- Access JWTs last 15 minutes; each device has a rotating refresh session with a 90-day absolute lifetime and reuse revocation.
- Email verification tokens are single-use, hash-stored, expire after 24 hours, and resending invalidates prior outstanding tokens.
- Use configurable SMTP without committing credentials. Google OAuth uses authorization code flow with state, nonce, PKCE, and a one-time frontend exchange code.
- No project drafts. Create the project and its single initial submission together upon submission.
- No categories, tags, project search/filters, resubmission, submission-version history, or change requests.
- Public listing and details, student technology stack, project collaborators, admin review, publishing/unpublishing, notifications, audit logs, and media processing remain in scope.
- Initial student/project submission fields: student name and email; separate project title, description, technology stack, required GitHub URL, optional hosted URL, video upload, and collaborator names/emails where available.
- Approved core database model: canonical normalized user emails and provider identities; stable project lifecycle separate from a unique initial submission; registered primary submitter plus collaborators; PostgreSQL text array for technology stack; review history with required rejection reasons.
- Confirmed beginner-friendly feature-first folder convention: shared `config`, `database`, and `middleware`; feature modules grouped into meaningful models, repositories, routes, controllers, services, and schemas. Existing source has not yet been relocated.

## Implemented

- Node/Express server entry point and app.
- Validated environment configuration, Pino request logging, request IDs, Helmet, restricted CORS, JSON body limit, standard error/not-found responses, and a liveness endpoint.
- Minimal health endpoint test using Node's built-in test runner.
- npm manifest/lockfile, environment example, ignore rules and setup README.
- Drizzle/Postgres database connection module, initial schema and migration configuration.
- Auth module: email registration/verification/resend, password login, refresh rotation/logout, Google login and explicit account linking, session cookies, rate limits, and origin validation.
- Initial consolidated 11-table migration in `drizzle/0000_opposite_bulldozer.sql`.
- Auth secrets and SMTP/Google OAuth settings are read from environment variables. No credentials were added to the workspace.
- Project module: authenticated student submission and paginated â€œMy Projectsâ€ listing, transactionally creating the project, one immutable initial submission, primary submitter membership, and unlinked collaborator records.
- Project submissions normalize and de-duplicate technology names, validate GitHub repository URLs, enforce student ownership on the server, and expose the latest review outcome in the ownerâ€™s list.

## Verification

- `npm install` â€” completed; npm reported 0 vulnerabilities.
- `npm test` â€” passed (1 test).
- `node --check` across `src/`, `tests/`, and `drizzle.config.js` â€” passed after schema additions.
- Started `src/server.js` and requested `GET /health` â€” returned HTTP success with the expected response envelope.
- `npm run db:generate` â€” generated the initial six-table migration.
- Re-ran `npm run db:generate` â€” no schema changes; `npx drizzle-kit check` passed.
- `npm test` after schema additions â€” passed (1 test).
- `npm audit --omit=dev` â€” 0 production dependency vulnerabilities after auth dependencies.
- `npm audit` â€” reports four moderate development-only advisories through Drizzle Kit's transitive `esbuild` dependency; no forced downgrade was applied.
- `npm run db:migrate` â€” applied the initial schema to the configured local PostgreSQL database.
- Queried `information_schema` and verified all 11 expected tables exist.
- Project submission integration test uses the configured local PostgreSQL database and verifies transaction creation, primary submitter derives from auth (not request data), collaborator remains unlinked, validation rejects non-GitHub URLs and duplicate submitter emails, list ownership isolation, and access revocation after account deactivation.
- `npm test` after project module â€” passed (8 tests, including the live PostgreSQL integration test).
- `node --check` across `src/` and `tests/` â€” passed.
- `npm run db:generate` â€” no project schema changes; `npx drizzle-kit check` passed.
- `npm audit --omit=dev` â€” 0 production dependency vulnerabilities.
- Auth tests cover access token signature/claims, opaque refresh-token hashing, email normalization/password length, trusted-origin checks, refresh-cookie requirement, and disabled Google config behavior.
- `npm test` after auth implementation â€” passed (7 tests).
- Google library PKCE verifier/challenge generation â€” passed without network calls.
- `node --check` across `src/`, `tests/`, and `drizzle.config.js` â€” passed.
- `npm run db:generate` â€” no schema changes; `npx drizzle-kit check` passed.
- `npm audit --omit=dev` â€” 0 production dependency vulnerabilities.
- Google/SMTP live flows and database-backed auth were not integration-tested because no PostgreSQL instance or OAuth/SMTP credentials are configured.

## Confirmed product behaviors

- Students may submit multiple distinct projects.
- Pending submissions cannot be edited by students.
- Admin approval publishes; rejection requires a reason.
- Each project has one registered primary submitter; collaborators may be registered or unregistered.
- GitHub URL is required; live URL is optional.
- Project cards use a thumbnail and 15-second preview; project details show the full video.

## Still to decide before affected implementation

- Email changes and handling a linked Google identity with a different verified email.
- Final production video size/duration limits, preview extraction point, thumbnail frame, and storage-retention policy. The implemented local defaults are provisional.
- Production storage exposure/TLS/domain configuration and backup policy.
- First-admin provisioning and invitation details.
- Account/project/media retention policy.
- Email provider-specific settings and deployment target details.
- Email delivery retry/outbox behavior; current SMTP delivery failures are logged and verification can be requested again.

## Next steps

1. Integrate the confirmed Google callback/exchange/session contract with the actual frontend when available; this backend workspace does not contain that frontend.
2. Review the completed media upload/storage/processing batch; media readiness now exists in PostgreSQL and uses Silo, Redis/BullMQ and FFmpeg.
3. After you choose the first administrator's Google email, run the documented promotion command; no account has been promoted yet.
4. Complete production operations (including the deferred database backup/WAL plan), then integrate with the frontend when available.

## Current batch: public published-project reads

### Implemented

- Added public `GET /api/v1/projects` with validated, bounded `limit`/`offset` pagination, newest-first ordering, submission details, and team member names/roles.
- Added public `GET /api/v1/projects/:projectId` for published projects only. Pending, rejected, unpublished, and nonexistent IDs return the same project not-found response.
- Kept project submission and `GET /api/v1/projects/mine` authenticated.
- Public team output excludes collaborator email addresses. No media URL is exposed because media storage and readiness are not implemented yet.
- No database schema or migration change was needed.

### Verification

- `node --check` on the five changed project JavaScript files â€” passed.
- Automated tests were not added or run in this batch.
- `git diff --check` could not run because this workspace is not recognized as a Git repository.

### Blockers and deferred work

- Administrator review, approval, rejection, and unpublishing remain deferred until required video readiness can be represented and checked. The current schema has no media asset or processing state.
- First-administrator provisioning remains unresolved; no production bootstrap endpoint was added.

## Local development setup: email/password integration

### User direction

- Object storage setup is deferred for now. Focus first on other backend flows that can be tested, including email/password login.

### Setup completed

- Added a locally generated `AUTH_ACCESS_TOKEN_SECRET` to `.env` without displaying it.
- Configured `.env` SMTP settings for local Mailpit on `127.0.0.1:1025`; the existing database URL was preserved.
- Updated `.env.example` with the non-secret local Mailpit and frontend URL settings; the auth secret remains a commented instruction and must not be copied as an empty value.
- Added Google OAuth environment values to `.env` and replaced the earlier inactive R2 placeholders with active local Silo/Redis settings; generated local Silo credentials are stored only in `.env`.
- Created `API.md` as the current route reference. It lists mounted endpoints, auth requirements, request shapes, local URLs, setup dependencies, and deferred APIs; update it with each completed API/setup batch.
- Started the official `axllent/mailpit:latest` Docker image as `practice-school-mailpit`, with ports bound to localhost only.
- Confirmed the container is healthy. Mailpit inbox is available at `http://localhost:8025`.
- Started the API with `node src/server.js` on `http://127.0.0.1:3000` for local frontend integration.
- The local mail inbox captures verification emails; no external SMTP account is needed for email/password registration testing.

### Still unavailable or deferred

- User reports Google OAuth credentials have been set up in Google Cloud. A value-free check on 2026-12-14 initially found the Google variables missing from `.env`; a later value-free check confirmed `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` are now present and non-empty in `.env`.
- The user has chosen a single Google sign-in button that also creates a student account on first successful sign-in; GitHub sign-in may be added later. The current backend implements Google login and first-time student creation, with explicit account linking and no email-based auto-linking. The three Google settings are present in `.env`, and local Google login plus session exchange have now succeeded end to end.
- Google sign-in does not silently merge with an existing password-only account that has the same email. That account must sign in using its current method and explicitly link Google. Keep this in mind before removing or disabling the existing email/password endpoints.
- Google OAuth handoff batch: added `FRONTEND_AUTH_CALLBACK_URL`, defaulting to the existing local web callback, without changing the backend Google callback URL or email-verification base URL. Added the setting to `.env.example` and documented its role in `API.md`.
- User clarified this project is the backend, not an Expo app. The configurable Google completion callback defaults to the web frontend route `http://localhost:5173/auth/callback`; no mobile deep-link scheme is required for the current backend setup. The matching web frontend is outside this workspace, so frontend callback handling has not been inspected.
- A local check found `AUTH_ACCESS_TOKEN_SECRET` missing from `.env`; generated and stored a fresh 48-byte random secret without displaying it. Started the API with `npm.cmd run dev`: `GET /health` returned `200`, and `GET /api/v1/auth/google/login` returned `302` redirecting to `accounts.google.com`.
- Google consent, callback verification, code exchange/session issuance, refresh rotation, logout revocation, and rejection of a revoked refresh cookie have all been verified through local HTTP flows. The browser development page exposes the same refresh/logout actions.
- Added a loopback-only `dev-auth-client` page for the local complete flow. It follows the callback code, calls the exchange endpoint, keeps the access token in memory, and exposes refresh/logout actions. Added `npm run dev:auth-client` and documented how to use it in `README.md` and `API.md`.
- `node --check dev-auth-client/server.js` and `node --check dev-auth-client/client.js` passed. The local auth client is running; requests to `/` and `/auth/callback` both returned `200` with HTML content. Full provider sign-in still requires the user to complete Google consent in a browser.
- The first browser attempt returned a callback error because the PKCE verifier validator rejected `.` and `~`, valid RFC 7636 characters produced by Google's library. Updated the validator; a later browser sign-in and session exchange succeeded.
- `node --check src/modules/auth/auth.controller.js` passed after the PKCE validator fix; API health and the local auth callback page both returned `200` after restart.
- On the subsequent browser attempt, the backend callback returned to the local client and `POST /api/v1/auth/google/exchange` returned `200`; Google sign-in and application session issuance are confirmed end to end. The previous `EACCES` was caused by the restricted local server process being unable to make the outbound Google token request; running the API with outbound network access resolved it.
- Admin approval remains gated on the new `submission_media.status = ready` state; the admin review batch is next after media review.
- Admin review remains unimplemented; first-admin provisioning is unresolved.
- No automated test suite has been run for this local auth-client setup; the manual HTTP/API results above are recorded separately.

## Current batch: Silo-backed project video media

### Implemented

- Added `submission_media` with a single asset per initial submission, upload/processing states, expected and actual size, original/preview/thumbnail keys, media metadata, safe failure codes, and a ready-state database constraint.
- Added an additive Drizzle migration and applied it to the configured local PostgreSQL database.
- Added a Silo S3-compatible storage adapter, private bucket initializer, browser CORS setup, presigned POST upload policy with exact file-size and MP4 content-type conditions, object HEAD validation, and short-lived signed GET URLs.
- Added authenticated owner-only upload authorization, completion, and status endpoints. Public media URLs are issued only for ready media on published projects.
- Added BullMQ queue/worker processing with retries; worker checks MP4 signature and ffprobe metadata, limits decoded dimensions, generates a 15-second 640x360 preview and first-frame thumbnail, checks output files, and marks media ready only after both derivatives are stored.
- Added local Docker Compose services for Silo and Redis, generated local-only credentials in `.env`, and added storage initialization and worker scripts. Updated Silo references in the architecture/engineering guides.
- The 30 MB cap is configurable and remains a prototype default. Preview begins at the start of the clip; thumbnail uses its first frame because exact extraction choices remain open.

### Verification

- Docker Compose configuration validated; Redis and Silo containers reached healthy status. `npm run storage:init` created/configured the private bucket.
- Generated and applied `drizzle/0001_nifty_justin_hammer.sql`.
- Syntax checks passed for the media module, config, schema, app, worker, and storage initializer.
- Manual synthetic-video integration flow passed: Silo form upload `204`, completion/enqueue `202`, worker status `ready`, published original/preview/thumbnail signed URLs each returned `200`, and unpublished media returned `404`. Temporary database rows and uploaded objects were removed afterward.
- Google code exchange returned `200`, refresh rotation returned `200`, logout returned `200`, and refresh with the revoked cookie returned `401`; temporary auth fixture rows were removed.
- `drizzle-kit check` passed, and `npm audit --omit=dev` reported 0 production dependency vulnerabilities. The full automated test suite was not run in this batch.

### Remaining

- The actual production frontend remains outside this backend workspace.
- Production object-storage endpoint/TLS, bucket credentials/policy, final video limits, and retention remain deployment decisions.
- Administrator review was subsequently implemented; approval requires this media row to be `ready`.

Update this file after each agreed decision, implementation slice, and verification run.

## Current batch: administrator provisioning and project review

### Implemented

- Added admin-only routes to list pending projects, approve/reject a pending project, and unpublish a published project. Active administrator role is checked from PostgreSQL for every request.
- Review decisions lock the project row and enforce a single pending-to-final transition. Approval requires media status `ready`; rejection requires a non-empty reason. Decisions are recorded in `review_history` and `audit_logs`.
- Added an additive `audit_logs` table with actor/resource indexes and validation constraints.
- Added `npm run admin:promote -- --email <verified-google-email> --confirm-email <same-google-email>`. It only promotes an active user whose Google identity has a matching verified provider email. It writes an audit event and provides no public bootstrap route or default credentials.
- Updated `API.md` with the admin endpoints, authorization behavior, request bodies, conflict responses, and first-admin setup steps.

### Verification

- Generated `drizzle/0002_bright_gravity.sql` and applied it to the configured local PostgreSQL database successfully.
- Redis and Silo report healthy in Docker Compose.
- `node --check` passed for the admin module, CLI, schema, and app; `drizzle-kit check` passed.
- The API health endpoint returned `200`, and an unauthenticated request to `/api/v1/admin/projects` returned `401`.
- No real account promotion or full approve/reject fixture flow was run. Promotion awaits your chosen Google email.

### Waiting on user input

- The first administrator's Google email must be selected before running the promotion command. No account has been promoted.

### Next

- Complete the production operations and deployment plan; first-admin promotion still needs your chosen Google email.

## Current batch: in-app and email notifications

### Implemented

- Added durable `notifications` and `email_outbox` PostgreSQL tables. A project operation writes its in-app notice and email outbox row in the same transaction; SMTP is handled by a separate process.
- Project submission notifies the submitting student and active administrators. Approval/rejection notifies the primary submitter and creates an email delivery record.
- Added authenticated `GET /api/v1/notifications` with bounded pagination and `PATCH /api/v1/notifications/:notificationId/read`, scoped to the signed-in account.
- Added an outbox worker (`npm run notifications:worker`) that claims work with `FOR UPDATE SKIP LOCKED`, retries delivery with backoff, recovers expired claims, and marks delivery failed after eight attempts. Email transport errors do not expose SMTP details in logs or the database.
- Updated `API.md` with notification routes, worker setup, retry behavior, and email configuration.
- Added local Mailpit SMTP settings to `.env` (`127.0.0.1:1025`, local sender, no TLS); no real email credentials were added. The notification worker starts and confirms SMTP is configured.
- The notification route returned `401` without authentication, and all notification/admin/project module syntax checks passed.
- Generated and applied `drizzle/0003_wakeful_cannonball.sql`; `drizzle-kit check` passed with the new schema.
- Added admin-only ownership transfer to an active, registered student collaborator; previous and new owners receive in-app notices, and the action is audited.
- Added admin account deactivation/reactivation with in-app/email notices and audit events. Deactivation revokes all refresh sessions; a lock protects the last active administrator from being deactivated.
- Generated and applied `drizzle/0004_public_killer_shrike.sql` for the expanded notification event constraint. Syntax and `drizzle-kit check` passed; admin routes still return `401` without auth.

### Remaining

- An end-to-end email delivery fixture has not yet been sent through Mailpit.
- Production operations (readiness checks, backup/WAL strategy, secrets, TLS, deploy topology and recovery procedure) remain.
- No first administrator has been promoted; that step awaits the user's chosen Google email.

## Current batch: production operations

### Implemented

- Added `GET /ready`, separate from liveness. It checks PostgreSQL, Redis, and the configured Silo bucket with bounded response time and returns `503` when a dependency is not ready.
- Added a production container image with FFmpeg/ffprobe and production dependencies, plus an opt-in Compose `app` profile for API, media worker, and notification worker. The default Compose profile continues to start only Redis and Silo.
- Added `.dockerignore`, production Compose health checks, and [`docs/production-readiness.md`](docs/production-readiness.md) with rollout order, network boundaries, environment settings, operator actions, and recovery decision checklist.
- Documented Supabase PostgreSQL as the planned managed database; the production API and workers connect to it through `DATABASE_URL`.
- Kept backups as an explicit decision gate. The engineering guide defers backup provisioning; no backup job, storage account, or cloud resource was created. The runbook lists required retention, RPO/RTO, access, and restore-drill decisions.

### Verification

- `docker compose --profile app config --quiet` passed.
- `/ready` returned `200` with PostgreSQL, Redis, and Silo all `ready`.
- `npm.cmd test` passed: 8 tests, including the PostgreSQL-backed project submission integration test.
- JavaScript syntax checks across `src/`, `scripts/`, `tests/`, and `drizzle.config.js` passed; `drizzle-kit check` passed.
- The Docker image build was started, but cancelled during Debian's FFmpeg dependency download because the environment was transferring packages very slowly. Compose configuration is valid; a complete image build remains unverified.

### Still required before production

- Choose the production domain/reverse proxy/TLS, SMTP provider, Silo deployment/capacity, final media policy, and database/Silo backup plan.
- Choose the first administrator's Google email and run the documented promotion command.
- Complete a Mailpit notification email delivery smoke test and a full admin review/ownership/account-status HTTP integration flow with temporary fixtures.

## Frontend sync: Batch 1 â€” Google sign-in

### Implemented

- Connected the frontend sign-in button to `GET /api/v1/auth/google/login` and changed the sign-in screen to the agreed Google-only flow. First Google sign-in creates a student account through the existing backend behavior.
- Added `/auth/callback`, which reads the one-time code from the URL fragment and exchanges it through the backend. The code is removed from browser history before exchange; the access token remains in memory and the refresh token uses the backend's HttpOnly cookie.
- Preserved the selected local destination (`/projects`, `/uploads`, or `/profile`) across the provider redirect.
- Added ignored local frontend `.env.local` settings for API mode and `http://localhost:3000/api/v1`; documented the equivalent settings in the frontend `.env.example`.

### Verification

- Frontend `npm test`: 6 passed. `npm run lint` passed. `npm run build` passed.
- User completed Google sign-in in the frontend and confirmed they landed back signed in. This verifies the browser OAuth round trip, callback fragment handling, and backend exchange end to end.

### Next

- Batch complete. Next candidate: public project listing/detail reads, reviewed with the user as one separate feature before implementation.

## Frontend sync: Batch 2 â€” public project browsing

### Implemented

- Connected the home project list to `GET /api/v1/projects` and requested the maximum supported page size (50).
- Corrected API project normalization for the backend response shape: submission fields are nested under `submission`, and public team members are returned under `team`.
- Connected the project detail screen to `GET /api/v1/projects/:projectId` and added an â€œOpen project pageâ€ link from each home modal, passing the backend project UUID.
- Public team mapping uses the primary submitter as the lead and avoids exposing collaborator emails from the API response.

### Verification

- Added a unit case for normalizing the nested public API response.
- Frontend `npm test`: 7 passed. `npm run lint` passed. `npm run build` passed.
- User checked the home page and confirmed it showed no published work. This matches the current database having no published project records; the live detail response cannot yet be exercised with real published data.

### Next

- Batch confirmed by the user. A separate next feature can connect published video/thumbnail playback to the media endpoint.

## Frontend sync: Batch 3 â€” published video and thumbnail playback

### Implemented

- Added a frontend service call to `GET /api/v1/projects/:projectId/media`, which returns short-lived signed URLs only for ready media belonging to a published project.
- The home carousel lazily requests the thumbnail and 15-second preview for the active project, caches the URL briefly, and uses the preview for card/modal playback.
- The project detail page loads the thumbnail and original video URL, displays the uploaded video in its player, and wires play/pause, seek, mute, and duration controls to the actual media element.
- Projects without an available ready media row keep the existing poster fallback and do not attempt to play a missing URL.

### Verification

- Frontend `npm test`: 7 passed. `npm run lint` passed. `npm run build` passed.
- No published projects currently exist, so signed media URLs and playback could not be exercised against a live published record.

### Next

- Wait until the user has a published project to verify public video playback. The next separate feature can connect the student project submission form to the API.

## Frontend sync: Batch 4 â€” student submission and Silo video upload

### Implemented

- Connected the student submission form to `POST /api/v1/projects`, filtering the signed-in primary submitter out of collaborator entries so the backend does not reject the owner as their own collaborator.
- Required the backend-required technology stack and an MP4 walkthrough in API mode, with a 30 MB client-side limit.
- Connected the returned project UUID to the Silo presigned form upload and `POST /media/complete`, which queues backend video processing.
- Kept demo submissions on their existing local storage path.

### Verification

- Frontend lint passed. Frontend tests passed: 7/7. Production build passed.
- Live upload still needs a student to submit a real project while the media worker and Silo are running.

## Frontend sync: Batch 5 â€” administrator login and review

### Implemented

- Routed administrator Google sessions to `/admin/dashboard`; API-mode admin routes now require a backend session with the administrator role. The legacy password page redirects to Google sign-in in API mode.
- Connected the dashboard and pending review queue to backend project data and review decisions.
- Disabled approval until the backend reports ready media.
- Added an administrator-only endpoint for short-lived signed media URLs on ready, pending-review projects, and connected the review page video player to it. Updated `API.md` with this route.

### Verification

- Frontend lint and production build passed after the admin media route was added.
- End-to-end review remains dependent on an active administrator account and a student submission whose video processing has reached `ready`.

## Frontend sync: Batch 6 â€” student notifications and submission status

### Implemented

- Connected the profile's submission list to the backend and maps backend review statuses and rejection feedback into the existing UI.
- Added the student's notification list and mark-as-read action using the notifications API.

### Verification

- Frontend lint and production build passed. Frontend tests passed: 7/7 before the final admin media viewer addition.
- Live notifications require a project submission or review event to create notification records.

### Remaining integration steps

- Promote the intended administrator after that Google account has signed in once, using the command documented in the administrator section of `API.md`.
- Sign in as a student, submit an MP4, wait for the media status to become `ready`, then sign in as the administrator to review it. This exercises the full cross-application path.
- No additional frontend environment keys are needed; the current API base URL setting is sufficient for local integration.

## Repository layout â€” backend moved into ProjectExpo

- Moved the backend project from the sibling `backend-expo` folder to `ProjectExpo/backend`, alongside the existing `ProjectShowCase` frontend.
- Preserved the backend's local `.env` and dependencies for local development. The backend `.gitignore` excludes `.env`, `node_modules`, and build output; the frontend's `.gitignore` excludes its corresponding local files.
- Added repository-level setup notes to `ProjectExpo/README.md`.
- Backend Docker Compose, Dockerfile, migrations, scripts, and API docs use paths relative to the backend directory and were preserved without path changes.
- Stopped the local frontend and API development servers to release Windows file locks during the move, then restarted both from their new locations. `/health` and the frontend root returned HTTP 200 afterward. Docker services were not changed.

## Client deployment handoff guide

- Added the repository-root `DEPLOYMENT_GUIDE.md` with required client-owned accounts, DNS/OAuth/SMTP setup, production environment configuration, Supabase migrations, Silo initialization, Compose startup, separate frontend build/hosting, first-admin promotion, smoke checks, and explicit backup/deployment responsibilities.
- Linked the guide from the root README so a client can find it when opening the repository.

## Local admin review loading fix

- Restored the original `backend-expo` Compose project name after the repository move so Redis and Silo reuse their existing named volumes instead of starting with new empty volumes.
- Started Redis and Silo; `/ready` reports PostgreSQL, Redis, and object storage ready. Started the local FFmpeg media worker for queued project videos.
- Fixed frontend API requests to use `cache: no-store`. The backend had returned body-less `304 Not Modified` responses, which the JSON client could not parse.
- Frontend lint and production build passed. The user should reload the admin page to verify the queue now loads and that ready submissions can be reviewed.
- Follow-up log inspection found parallel admin requests could race the rotating refresh cookie after access-token expiry. The API client now shares one in-flight refresh request across concurrent calls, preventing a dashboard load from revoking its own refresh session.
- Frontend lint and production build passed after the refresh fix. The user must sign out and back in once if the previous refresh token was revoked by the earlier race.

## Student post-submission handoff

- After the project is created and the selected MP4 has been uploaded and queued, the student is routed to `/profile?submission=<id>` instead of remaining on the reset upload form.
- The profile highlights and scrolls to that specific submission and shows its current review status. The existing upload link remains available for students submitting additional projects.
- Frontend lint and production build passed. No new environment settings or database changes were needed.

## Student notifications inbox

- Moved notifications out of the student profile into a dedicated `/notifications` page and added it to the student curtain sidebar. Unauthenticated navigation preserves this destination through Google sign-in.
- Added per-notification delete and Clear inbox actions.
- Implemented user-scoped soft deletion with `deleted_at`, so inbox entries disappear while email outbox records remain available for delivery. Added authenticated `DELETE /api/v1/notifications/:notificationId` and `DELETE /api/v1/notifications` routes and documented them in `API.md`.
- Generated and applied `drizzle/0005_superb_banshee.sql` to the configured local PostgreSQL database.
- Frontend lint and production build passed. Backend notification module syntax checks and `drizzle-kit check` passed. Automated notification API tests were not run.

## Student submission approval progress

### Implemented

- The student `GET /api/v1/projects/mine` response now includes the submission media processing status, allowing the frontend to distinguish upload and processing progress from review readiness.
- The upload form displays an in-progress message while it saves project details and prepares the transfer. As soon as the backend registers the video as uploading, the student moves to the focused submission in their profile; if transfer fails, the profile displays a clear warning.
- Each profile submission now shows a four-stage progress indicator: Submitting, Processing video, Waiting for approval, and Approved. Waiting for approval is shown only when media is ready, meaning admins can review the video and project details. Rejected and unpublished projects have explicit status labels.
- Pending submissions refresh their status every five seconds while the profile stays open, and stop polling after review is complete.
- Updated the API reference for the additional `media.status` field. No migration or environment setup is needed.

### Verification

- Frontend `npm.cmd run lint` passed.
- Frontend `npm.cmd run build` passed. The first attempt was blocked by Windows permissions writing Vite's temporary file under `node_modules`; the retry with workspace permission completed successfully.
- `node --check src/modules/projects/project.repository.js` passed.
- Automated tests and live upload/admin review were not run in this batch.

## Personal production deployment instructions

- Created `MY_PRODUCTION_SETUP.md` in the repository root as a step-by-step operator runbook for the Linux server, Supabase PostgreSQL, Google OAuth, SMTP, private Silo/Redis, API and workers, Caddy HTTPS routing, frontend hosting, admin promotion, and deployment checks.
- Kept the existing client deployment guide unchanged. Added a root `.gitignore` entry so this personal runbook is not committed or sent with the client repository.
- Documented the production upload prerequisite: Compose currently sets Silo's internal Docker hostname as the S3 endpoint; that endpoint must be changed to a browser-reachable HTTPS Silo hostname before real student uploads.
- Updated the personal runbook to use PostgreSQL in a private Docker container on the Linux server instead of Supabase. It notes that production Compose still needs a persistent PostgreSQL service and health dependencies added before deployment, and that server-side backups/restores are the operator's responsibility.


## Admin dashboard: published, unpublished, republish, and permanent deletion

### Implemented

- The admin project-list endpoint accepts `pending_review`, `published`, and `unpublished` status filters.
- The dashboard now displays pending approval (link to the review queue), published projects, and unpublished projects.
- Published projects can be unpublished after a confirmation that explains they leave the public showcase but retain their project record and video.
- Unpublished projects can be republished after confirmation. The backend requires their associated video to remain ready and records the action in the audit log.
- Unpublished projects can be permanently deleted after a warning and exact-title confirmation. The backend removes their Silo media, project/submission/team/review records, and associated notifications/outbox rows, while preserving audit logs and a minimal permanent-deletion event. Storage deletion failure leaves database records available for retry.
- Updated `API.md` with list filters and republish/delete behavior.

### Verification

- Frontend lint passed and the Vite production build passed.
- Node syntax checks passed for the changed admin backend modules.
- Backend API integration tests and live republish/delete operations were not run; this destructive flow still needs an authorized test fixture before real use.
