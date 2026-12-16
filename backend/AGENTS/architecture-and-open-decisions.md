# Architecture and Open Decisions

## Project

Practice School Project Showcase and Management Platform.

## Confirmed architecture

- Node.js + Express.js
- JavaScript, not TypeScript
- npm
- PostgreSQL + Drizzle ORM + Drizzle Kit
- Zod validation
- JWT access tokens + rotating refresh tokens
- Argon2id password hashing
- Google OAuth 2.0 / OpenID Connect
- REST API under `/api/v1`
- OpenAPI 3.1 + Swagger UI
- Pino logging
- Self-hosted Silo object storage using its S3-compatible API
- FFmpeg media processing
- BullMQ + Redis background jobs
- Docker Compose, initially on one server
- Modular monolith

## Confirmed source layout

- Shared configuration: `src/config/`
- Shared database connection/migration/schema exports: `src/database/`
- Shared cross-cutting middleware: `src/middleware/`
- Feature-owned code under `src/modules/<feature>/`, grouped into meaningful `models/`, `repositories/`, `routes/`, `controllers/`, `services/`, and `schemas/` folders.
- Do not create empty folders. Feature-only middleware may remain inside the owning feature module.
- Feature-owned Drizzle table definitions belong with the feature models; keep a central schema export for Drizzle Kit if required.

## Confirmed product scope

- Roles: Visitor, Student, Administrator. No faculty/supervisor role initially.
- Students self-register with email/password or Google sign-up.
- Email/password student registration requires email verification before normal account use. Google sign-up requires a verified Google identity.
- A user's normalized unique account email is stored on `users`; password and Google credentials/subjects are stored separately in `auth_identities`.
- Account linking is explicit and attaches an additional provider identity to the currently authenticated user. Provider email equality alone never links accounts.
- Access JWTs expire after 15 minutes.
- Each browser/device receives its own refresh session with a 90-day absolute lifetime. Refresh tokens are opaque, stored as hashes, rotated on use, and reuse revokes the session.
- Email verification tokens are single-use, stored as hashes, expire after 24 hours, and resending invalidates older outstanding tokens.
- Google sign-in/linking uses authorization code flow with state, nonce, PKCE, and a short-lived one-time code exchanged by the frontend for the app session.
- Email is sent through configurable SMTP; the specific mail provider remains undecided.
- Administrators are created or invited by an existing authorized administrator, not through public registration.
- Students may submit multiple different projects.
- Each project has one registered primary submitter and may have registered or unregistered collaborators.
- Ownership transfer is administrator-controlled and limited to a registered team member.
- No draft workflow: create the project and its single initial submission together when submitted.
- A project has one unique initial `project_submissions` row. Submitted content is retained there; project lifecycle is tracked separately.
- A project has one registered primary submitter and may have collaborators with a name and optional email/user link.
- Student-entered technology stack is stored as a PostgreSQL text array initially; no catalogue or filtering is planned.
- Project submissions accept title, description, technology stack, required HTTPS GitHub repository URL, optional hosted URL, and collaborator names/optional emails.
- Collaborators are stored without automatic user linking by email. The primary submitter is derived from the authenticated user.
- A project enters `pending_review` on submission. A video is required before approval/publication; upload and processing are implemented in a later slice.
- Submissions go to administrator review. Pending submissions cannot be edited by students.
- Approval publishes; rejection requires a reason. The reason is captured in review history.
- No resubmission, per-project submission version history, or change-request workflow in this release.
- Admin can unpublish without deleting historical records.
- Potential duplicates are flagged for admin review, not automatically rejected based on title similarity.
- GitHub URL is required and must be public; live URL is optional.
- No project categories or tags.
- Public project listing and details remain; no search, category/technology/tag filters, or separate recent-projects section.
- Project cards use a thumbnail and 15-second preview. Project details display the full video.
- Notifications are in-app and email. Sensitive admin operations are audited.

## Confirmed media behavior

- Upload one MP4 video per project; preserve the original.
- Generate a 15-second preview and a thumbnail.
- Media is associated with the project's single initial submission.
- Process media with FFmpeg in a BullMQ worker, not in the request lifecycle.
- PostgreSQL stores media metadata and object keys, not media bytes.
- The prototype walkthrough limit is 30 MB; this is not yet a confirmed production limit.

## Explicitly deferred

- Backups and WAL archiving are deferred; raise this production risk before production deployment.
- Automated test setup follows project initialization.
- Server OS and exact deployment configuration are undecided.
- Email provider is undecided.
- Final production media size and duration limits, preview extraction point, and thumbnail frame are undecided.
- The database schema is an approved initial design baseline, not a fully production-validated schema. API contracts are not yet designed.

## Open design questions

1. **Email lifecycle:** Define email changes and how to handle a linked Google identity whose verified email differs from the account email.
2. **Project members:** Define duplicate collaborator-email behavior and how an unregistered collaborator can later be linked safely.
3. **Media lifecycle:** Define upload, queued, processing, ready, failed and cleanup states. Video is required before approval/publication; decide how upload and processing failures are retried.
4. **Object storage access:** Define private bucket policy, public delivery for approved media, signed URL behavior and authorization for unpublished media.
5. **Administrator bootstrap:** Define invitation expiry/acceptance and how the first administrator is provisioned securely.
6. **Deletion and retention:** Define account anonymization, project removal, operational retention and media cleanup. Preserve review, submission and audit history unless an explicit policy says otherwise.
7. **Review concurrency:** Prevent simultaneous admin reviews from silently overwriting one another.

## Decision discipline

- Confirmed decisions are binding unless the user changes them.
- `changed-scope.md` and `Updated-agent-skill.md` capture the reduced current scope. This file must remain consistent with them.
- Unresolved items must not be silently converted into requirements.
- Defer decisions that do not block the current implementation slice; ask focused questions before they affect schema, security or user-visible behavior.
