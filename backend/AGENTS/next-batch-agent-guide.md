# Next Batch Agent Guide

## Assignment

Implement the next agreed backend slice: administrator review and public read-only access to published projects. Follow the confirmed feature-first folder layout below. Keep the work limited to this slice. The requesting user expects incremental batches and will review the result before the next batch begins.

## Read first

- `AGENTS/SKILL.md` — engineering and security rules.
- `AGENTS/Updated-agent-skill.md` and `AGENTS/changed-scope.md` — current product scope.
- `AGENTS/architecture-and-open-decisions.md` — decisions and unresolved issues.
- `AGENTS/database-design-guidance.md` — schema intent.
- `PROGRESS.md` — completed work and verification status.
- Existing project code in `src/modules/projects/`, `src/modules/auth/`, `src/database/`, and `src/app.js`.

The application is a JavaScript/Express modular monolith using PostgreSQL, Drizzle, Zod, JWT access tokens and Node's built-in test runner. The local PostgreSQL database is configured and the current migration has been applied. Do not display or copy `.env` values.

## Folder convention

- Shared code belongs in `src/config/`, `src/database/`, or `src/middleware/`.
- Feature-owned code belongs under `src/modules/<feature>/`, grouped into meaningful `models/`, `repositories/`, `routes/`, `controllers/`, `services/`, and `schemas/` folders.
- Do not create empty folders.
- The user has asked the reviewer to stay in review/guidance mode. Do not expect the reviewer to implement this batch.
- Existing auth and project files are currently flat inside their module directories. Keep structural changes behavior-preserving and limited to files directly needed for this batch; do not perform an unrelated wholesale refactor.

## Current product rules

- Students may submit multiple distinct projects.
- Each project has one immutable initial submission; no drafts, resubmission, version chains, categories, tags, or change requests.
- New submissions start as `pending_review`.
- Admin approval publishes. Rejection requires a non-empty reason.
- Admins can unpublish without deleting project or review history.
- Public users may read only published projects.
- Public search, category/technology/tag filters and recent-project sections are out of scope.
- Public GitHub repository URLs must be publicly accessible. Do not fetch arbitrary user-supplied URLs from the server; verify public status safely or leave verification to the authorized review process.
- A video is required before approval/publication. Video upload/processing is a later batch and no media table currently exists.
- Admin creation/invitation and first-admin bootstrap are unresolved. Do not add a public admin signup endpoint, default credentials, or an insecure bootstrap shortcut.

## Scope and implementation guidance

1. Inspect current code and database state before editing. Preserve existing behavior and unrelated user changes.
2. Suitable endpoints may include an admin pending-review queue, an admin review decision endpoint, an admin unpublish endpoint, a public published-project list, and a public published-project detail endpoint. Follow existing route/response patterns.
3. Enforce admin role and active account from trusted authenticated/database state. Never trust role or user IDs from request bodies.
4. Record review decisions and project status changes in a transaction. Require a rejection reason; reject invalid transitions and handle concurrent decisions without silently overwriting one another.
5. Public reads must not reveal pending, rejected, or unpublished projects. Return a consistent not-found response where appropriate.
6. Do not add public search or filters. Bounded pagination is acceptable.
7. Collaborator identities must not be linked based on email matching.
8. **Video approval blocker:** the current schema has no media asset/state. Do not create an approval path that can publish projects without the required video being ready. If a safe, testable approval implementation depends on the later media batch, implement only the non-blocked work and report the blocker rather than inventing a temporary rule or unrelated media schema.
9. **Admin bootstrap blocker:** test admin authorization using an isolated integration-test fixture only. Do not add an unauthenticated production route to create the first admin.
10. Do not change dependencies or run broad automated dependency upgrades. Avoid changing migrations already applied to the configured database; use a new migration if a justified schema change is necessary.

## Acceptance criteria

- Only active administrators can access administrative review endpoints.
- Review decisions are persisted alongside the matching project state, and rejection reasons are required.
- Invalid/repeated state transitions fail explicitly and safely.
- Public list/detail responses include published projects only.
- Pagination is validated and bounded; no unbounded collection response.
- Tests cover authorization, rejection validation, state transitions/concurrency where implemented, published-only visibility, and ownership/privacy boundaries.
- Run the smallest relevant test set, `npm test`, syntax checks, and Drizzle migration checks if the schema changes.
- Update `PROGRESS.md` with completed work, exact verification results, and remaining blockers.
- Stop after this batch and report the outcome for user review; do not begin media, notifications, or deployment work.

## Handoff report

Before handing back, summarize changed files, implemented behavior, checks run, migration status, and any blocked/deferred behavior. Do not claim Google/SMTP, database, or admin flows were verified unless the relevant tests actually exercised them.
