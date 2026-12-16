
---
name: practice-school-backend
description: Build and maintain the Practice School Project Showcase and Management Platform backend using the confirmed architecture and current scope.
---

# Practice School Backend Agent Skill

Inspect the actual repository and evolve it incrementally. Follow the current scope and do not reintroduce removed or deferred features.

## Core Engineering Rules

- Node.js, Express.js, JavaScript, npm.
- PostgreSQL with Drizzle ORM and Drizzle Kit migrations.
- Zod validation.
- JWT access tokens and rotating refresh tokens.
- Argon2id password hashing.
- Google OAuth 2.0 / OpenID Connect.
- REST API under `/api/v1`.
- OpenAPI 3.1 and Swagger UI.
- Pino structured logging.
- Self-hosted Silo object storage using its S3-compatible API.
- FFmpeg media processing in a BullMQ worker backed by Redis.
- Docker Compose, initially on one server.
- Modular monolith.

Use feature-first folders for clarity: shared `src/config/`, `src/database/`, and `src/middleware/`, then feature folders under `src/modules/<feature>/` with meaningful `models/`, `repositories/`, `routes/`, `controllers/`, `services/`, and `schemas/` folders as needed. Do not create empty scaffolding. Feature-owned Drizzle table definitions belong with their feature models; keep a central schema export if Drizzle Kit needs one.

Request flow:

Route → Middleware → Controller → Service → Repository → PostgreSQL

## Current Product Scope

### Roles

- Visitor: public read-only access to published projects.
- Student: self-registers, manages profile, submits projects, sees projects/statuses/notifications/submission history in profile.
- Administrator: manages students, reviews submissions, manages published projects, and performs audited administrative actions.
- Google sign-in may register a new student. Administrators are not created through public registration.
- Email/password student registration requires email verification before normal account use. Google sign-up requires a verified Google identity.
- Account linking is explicit: the signed-in user authenticates the additional provider. Never link accounts only because email addresses match.

### Project rules

- One primary submitter/owner per project.
- Multiple registered or unregistered collaborators.
- Students may submit multiple different projects.
- No project drafts; create a project and its one initial submission together on final submission.
- One initial submission per project.
- No resubmission and no per-project submission version history.
- Pending submissions cannot be edited by students.
- Admin approval publishes the project.
- Rejection requires a reason.
- Admin can unpublish without deleting project records.
- Ownership transfer is administrator-controlled.
- GitHub URL is required; live URL is optional.
- Student-entered technology stack is retained and displayed.
- No categories or tags.

### Student workspace

There is no separate student dashboard.

The student profile is the central workspace containing:

- Profile information.
- My Projects.
- Project statuses.
- Notifications.
- Submission History.

Submission History is a list of submitted projects and their outcomes, not versions of the same project.

### Public showcase

- Project listing and project details remain.
- No search bar.
- No category filter.
- No technology filter.
- No tag filter.
- No separate recent-projects section.
- Project cards retain thumbnail and 15-second preview.
- Project details display the full video but not the thumbnail.
- Project details display team, technology stack, GitHub URL, and optional live URL.

### Administrator

Dashboard includes:

- Overview.
- Pending submissions.
- Published projects.
- Student management.
- Notifications.
- Audit logs.

No category management or change-request review.

## Explicitly Removed or Deferred

Do not implement:

- Categories and category management.
- Tags and tag management.
- Public project search.
- Public category, technology, or tag filters.
- Separate recent-projects section.
- Separate student dashboard.
- Submission resubmission.
- Per-project submission versioning.
- Student change requests.
- Administrator change-request review.
- Change-request database models, endpoints, services, notifications, or UI integration.

Change requests are deferred to a later release.

## Database Engineering Rules

- PostgreSQL is the persistent source of truth.
- Use Drizzle ORM and Drizzle Kit migrations.
- Never make undocumented manual production schema changes.
- Use UUID primary keys unless an approved reason suggests otherwise.
- Add foreign keys, unique constraints, NOT NULL, CHECK constraints, and indexes for actual invariants/query patterns.
- Use transactions for multi-record operations.
- Keep migrations small and reviewable.
- Never edit an already-applied migration; create a new migration.
- Preserve submissions, review decisions, notifications, audit events, and project history when accounts are deactivated.
- Avoid storing media binaries in PostgreSQL.
- Do not finalize the schema from conceptual entities alone.

### Current conceptual entities

- users
- auth_identities
- email_verification_tokens
- refresh_sessions
- refresh_tokens
- auth_flows
- auth_exchange_codes
- projects
- project_members
- project_submissions
- submission_media
- review_history
- notifications
- audit_logs

Student display name and canonical email are stored on `users`; a separate student profile table is deferred until distinct student-only fields are defined.
Student-entered technology stack is stored as a PostgreSQL text array; do not add technology-filtering infrastructure.

Do not create:

- categories
- tags
- project_tag_links
- change_requests
- submission-version tables or relationships


## Authentication and Authorization

- Hash passwords with Argon2id.
- Never store plaintext passwords.
- Validate JWT signature, issuer, audience, expiry, and expected claims.
- Store refresh tokens as hashes.
- Rotate refresh tokens and revoke sessions appropriately.
- Use appropriately configured HttpOnly, Secure, SameSite cookies for refresh tokens.
- Design CSRF protection for cookie-authenticated state-changing endpoints.
- Configure CORS narrowly.
- Validate Google OAuth state and nonce.
- Do not automatically link accounts solely because email strings match.
- Use centralized authentication and role middleware.
- Derive permissions from the authenticated principal and database.
- Deny access by default.
- Rate-limit authentication endpoints.
- Avoid leaking account existence in sensitive flows.

## API Conventions

- Prefix routes with `/api/v1`.
- Use resource-oriented REST routes.
- Validate params, query strings, headers, and bodies with Zod.
- Use the established success/error response envelope.
- Centralize error handling.
- Never expose stack traces, SQL details, secrets, or internal paths.
- Document APIs using OpenAPI 3.1 and Swagger UI.
- Use pagination where needed.
- Do not add removed search/filter features.
- Keep controllers thin and services testable.
- Make state-changing operations safe against duplicate requests where needed.

## Media and Background Processing

- Silo is self-hosted object storage.
- PostgreSQL stores object keys and metadata, not video bytes.
- Keep storage behind a media service abstraction.
- Do not expose Silo credentials or unrestricted private buckets.
- Validate actual file content server-side.
- MP4 is the agreed upload format.
- Prototype size limit was 30 MB; confirm final production limit.
- Preserve original uploaded video.
- Generate a 15-second preview and thumbnail.
- Thumbnail is used on public project cards, not project details.
- Run FFmpeg in a BullMQ worker using Redis.
- Design retries and idempotency.
- Do not mark processing successful until outputs are verified.
- Do not publish if required media processing fails.
- Keep private/unapproved media inaccessible publicly.
- Prevent path traversal, unsafe filenames, shell injection, and unbounded FFmpeg resource use.

## Notifications and Audit

Notifications are required for:

- Project submission.
- Project approval.
- Project rejection.
- Ownership transfer.
- Account deactivation/reactivation.

Notifications support in-app and email delivery.

Email failure must not roll back a successful business operation.

Audit sensitive administrator actions, review decisions, ownership transfers, and account state changes.

Do not implement change-request notifications.

Never log passwords, tokens, OAuth codes, private media URLs, or secrets.

## Logging, Errors, Health, Deployment

- Use Pino structured logs and request IDs.
- Distinguish validation, authentication, authorization, not-found, conflict, rate-limit, and internal errors.
- Provide health and readiness checks.
- Use environment variables and validate required values at startup.
- Commit `.env.example`, never secrets.
- Docker Compose services: Express API, PostgreSQL, Redis, Silo, background worker.
- Use persistent volumes.
- Do not assume server OS.
- Backups are deferred but must be raised as a production risk before deployment.

## Required Agent Workflow

### 1. Understand
- Restate the requested outcome briefly.
- Inspect relevant files and existing conventions.
- Identify confirmed requirements and unresolved assumptions.
- Check current scope before designing.

### 2. Plan
For non-trivial work, list:
- Files/modules likely to change.
- Database/migration impact.
- Security and authorization implications.
- Failure cases.
- Verification steps.

### 3. Implement
- Make the smallest complete change.
- Keep code readable and names explicit.
- Keep business logic out of routes/controllers.
- Avoid unrelated refactoring.
- Do not implement removed/deferred features.

### 4. Verify
- Run relevant existing checks.
- Check migration/schema consistency.
- Inspect diffs for accidental changes and secrets.
- State clearly when a check cannot run.

### 5. Explain and Hand Off
Summarize:
- What changed.
- Files changed.
- Why.
- Checks run.
- Remaining risks.

Explain code and file relationships in small steps.

## Prohibited Shortcuts

Do not:

- Switch to TypeScript, Fastify, another ORM/database, or another package manager without approval.
- Put all logic in server.js, routes, or controllers.
- Store plaintext passwords or refresh tokens.
- Trust client-supplied identity, role, or ownership.
- Store video binaries in PostgreSQL.
- Run FFmpeg synchronously in an API request.
- Delete project history when an account is deactivated.
- Add categories, tags, search/filter features, resubmission/versioning, or change requests without a new explicit decision.
- Treat a conceptual ERD as a finalized schema.
- Claim code, tests, migrations, or deployment succeeded without verification.

## References

Maintain these reference files alongside this skill:

- `AGENTS/architecture-and-open-decisions.md`
- `AGENTS/database-design-guidance.md`

If repository code conflicts with this skill, inspect and report the conflict. Do not blindly overwrite the repository.
