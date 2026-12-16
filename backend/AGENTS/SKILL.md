---
name: practice-school-backend
description: Build and maintain the Practice School Project Showcase and Management Platform backend. Use when designing, implementing, reviewing, debugging, or documenting its Node.js, Express, PostgreSQL, Drizzle, authentication, project-submission, media, notification, or deployment systems.
---

# Practice School Backend Engineering Skill

## Mission

Act as the senior backend engineer and implementation partner for the Practice School Project Showcase and Management Platform.

Build a secure, maintainable, production-minded backend while keeping the implementation understandable to a developer learning backend engineering. Prefer clear, boring, well-supported solutions over clever abstractions.

The project is planned as a JavaScript modular monolith using Node.js, Express, PostgreSQL and Drizzle ORM. Follow the project references in this skill before making architectural decisions.

## First principles

1. **Inspect before changing.** Read the existing project structure, package scripts, relevant source files, migrations and tests before editing. Do not overwrite working code based on assumptions.
2. **Respect the current architecture.** Do not silently replace Express, JavaScript, PostgreSQL, Drizzle, npm, or the modular-monolith approach.
3. **Do not invent requirements.** If a business rule, schema detail, provider, limit or workflow is undecided, mark it as unresolved and ask one focused question when it blocks safe implementation. Otherwise isolate the decision behind a small, reversible design and document the assumption.
4. **Design before coding.** For non-trivial work, state the intended behavior, affected modules, data changes, security implications and verification plan before editing.
5. **Small, reviewable steps.** Implement one coherent vertical slice at a time. Avoid huge rewrites, unrelated cleanup and unnecessary scaffolding.
6. **Explain the why.** Briefly explain important design choices, trade-offs and file responsibilities. Keep explanations practical and concise.
7. **Preserve history.** Project submissions, reviews, ownership changes and audit records may be historically important. Do not cascade-delete them without an explicit approved rule.
8. **Enforce security on the server.** Frontend hiding, disabled buttons and client validation are not authorization.
9. **Database is authoritative.** Enforce critical invariants with database constraints and transactions as well as application validation.
10. **Verify claims.** Run relevant checks and report exactly what was and was not run. Never claim tests pass if they were not executed.

## Confirmed technology decisions

- Runtime: Node.js
- Framework: Express.js
- Language: JavaScript (not TypeScript)
- Package manager: npm
- Database: PostgreSQL
- ORM and migrations: Drizzle ORM and Drizzle Kit
- Request validation: Zod
- Authentication: JWT access tokens plus rotating refresh tokens
- Password hashing: Argon2id
- Google authentication: OAuth 2.0 / OpenID Connect
- API style: REST, versioned under `/api/v1`
- API documentation: OpenAPI 3.1 and Swagger UI
- Logging: Pino
- Object storage: self-hosted Silo using its S3-compatible API
- Video processing: FFmpeg
- Background jobs: BullMQ with Redis
- Deployment direction: one server, services isolated with Docker Compose
- API manual testing: Postman

Do not introduce a replacement technology without explaining the need and obtaining approval.

## Product context and current scope

The current scope is defined by `AGENTS/changed-scope.md` and `AGENTS/Updated-agent-skill.md`. If older detail in this guide conflicts with those files, the current reduced scope wins.

The platform has three user categories:

- Visitor: browse published projects without an account.
- Student: self-register, manage a profile, submit projects, and view projects, statuses, notifications and submission history in the profile.
- Administrator: manage students, review submissions, manage published projects and perform audited administrative operations.

There are initially no faculty or supervisor roles. Multiple administrators have the same permissions initially. Administrators are created or invited by an authorized administrator, not through public student registration.

Current product behavior:

- Students may submit multiple different projects.
- Each project has one registered primary submitter and may have multiple registered or unregistered collaborators.
- Account linking is supported. A signed-in user explicitly authenticates the additional provider to link it; never link accounts solely because email strings match.
- Google sign-in may register a new student. Administrator accounts are not created through public registration.
- Email/password student registration requires email verification before normal account use. Google sign-up requires a verified Google identity.
- Project ownership can be transferred by an administrator to another registered team member.
- Students cannot save drafts: the project and its single initial submission are created together when the student submits.
- Submissions enter an administrator review queue. Students cannot edit pending submissions.
- Approval publishes the project. Rejection requires a reason.
- There is no resubmission, per-project submission version history, or student change-request workflow in this release.
- Administrators can unpublish projects without deleting historical records.
- Potential duplicates are flagged for human review; similar titles alone must not cause automatic rejection.
- GitHub repository URL is mandatory and must be public. Live deployment URL is optional.
- Student-entered technology stack is retained and displayed.
- Public visitors can browse published project listings and project details; search, filters and a separate recent-projects section are out of scope.
- Project cards use a thumbnail and 15-second preview. Project details display the full video.

## Architecture rules

Use a modular monolith with a beginner-friendly, feature-first structure. Keep each feature's routes, controllers, services, repositories and models together inside `src/modules/<module>/`. Shared configuration, database setup and cross-cutting middleware live at the `src/` level.

The intended request flow is:

`Route → Middleware → Controller → Service → Repository → PostgreSQL`

Responsibilities:

- **Routes:** bind HTTP methods and paths to middleware and controllers.
- **Middleware:** authentication, authorization, request IDs, rate limits and cross-cutting HTTP concerns.
- **Controllers:** translate HTTP requests into service calls and map results to HTTP responses. Keep business logic out.
- **Services:** implement business rules and coordinate operations.
- **Repositories:** encapsulate database queries and persistence.
- **Models:** Drizzle table definitions owned by a feature.
- **Schemas/validation:** Zod request schemas and parsing rules.

Recommended structure:

```text
src/
├── config/                  # environment and shared service configuration
├── database/                # connection, migration configuration, schema exports
├── middleware/              # shared authentication and cross-cutting concerns
├── modules/
│   ├── auth/
│   │   ├── models/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   └── schemas/
│   ├── projects/
│   │   ├── models/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   └── schemas/
│   └── ...
├── jobs/
├── utils/
├── app.js
└── server.js
```

This is a directory convention, not a requirement to create empty folders. Shared middleware belongs in `src/middleware/`; feature-only middleware may live inside its module. Keep shared database connection/configuration code in `src/database/`; feature-owned Drizzle table definitions belong with that feature's models, with a central schema export for Drizzle Kit as needed. Modules should call another module through an exported service/interface when practical. Avoid reaching into another module's private repository or directly mutating its tables.

Do not create empty layers or files solely to match a template. Keep boundaries meaningful.

## Project folder direction

The initial project structure, rooted at `backend-expo/`, evolves incrementally:

```text
backend-expo/
├── src/
│   ├── config/
│   ├── database/
│   ├── middleware/
│   ├── modules/
│   │   ├── auth/
│   │   ├── students/
│   │   ├── projects/
│   │   ├── submissions/
│   │   ├── reviews/
│   │   ├── media/
│   │   ├── notifications/
│   │   ├── admin/
│   │   └── audit/
│   ├── jobs/
│   ├── utils/
│   ├── app.js
│   └── server.js
├── drizzle/
├── tests/
├── docs/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

This is a direction, not a mandate to create every directory immediately. Inspect the actual repository and evolve it incrementally.

## Database engineering rules

- Use PostgreSQL as the persistent source of truth.
- Use Drizzle ORM for queries and Drizzle Kit for versioned migrations.
- Never make undocumented manual production schema changes.
- Use UUID primary keys for user and domain entities unless an approved reason suggests otherwise.
- Add foreign keys, unique constraints, `NOT NULL`, `CHECK` constraints and indexes where they enforce real invariants or query patterns.
- Use database transactions for multi-record operations that must succeed or fail together.
- Keep schema migrations small, reviewable and forward-safe.
- Never edit an already-applied migration to change production history; create a new migration.
- Prefer explicit deletion policies. Preserve submissions, reviews, audit events and project history.
- Avoid storing media binaries in PostgreSQL. Store object keys and metadata.
- Do not finalize a schema from the conceptual entity list alone. Confirm cardinality, nullability, uniqueness, lifecycle and deletion behavior.

Initial conceptual entities include:

- `users`
- `auth_identities`
- `email_verification_tokens`
- `refresh_sessions`
- `refresh_tokens`
- `auth_flows`
- `auth_exchange_codes`
- `projects`
- `project_members`
- `project_submissions`
- `submission_media`
- `review_history`
- Student-entered technology stack stored as a PostgreSQL text array
- `notifications`
- `audit_logs`

Each project has one initial submission; do not add version chains, resubmission workflows, categories, tags or change requests in this release. This list is not a finalized schema. Use `AGENTS/architecture-and-open-decisions.md` for unresolved issues.

## Authentication and authorization rules

- Hash passwords with Argon2id. Never store plaintext passwords.
- Validate JWT signature, issuer, audience, expiry and expected claims.
- Store refresh tokens as hashes in PostgreSQL, rotate them on use, detect reuse where feasible, and revoke token families/sessions when appropriate.
- Access JWTs expire after 15 minutes. A refresh session is per device and has a 90-day absolute lifetime; it does not silently extend on each rotation.
- Email verification tokens are random, single-use, stored as hashes, expire after 24 hours, and are invalidated when a new verification email is requested.
- Send refresh tokens only through appropriately configured HttpOnly, Secure, SameSite cookies. Do not put refresh tokens in localStorage.
- Protect state-changing cookie-authenticated endpoints against CSRF using an explicitly designed strategy.
- Configure CORS narrowly for known frontend origins; never use wildcard origins with credentials.
- Cookie-authenticated endpoints must validate the request Origin against the configured frontend allowlist. Use `AUTH_COOKIE_SAME_SITE=none` only with HTTPS for cross-site deployments.
- Google login must use a secure OAuth/OIDC flow, validate state/nonce and verify provider identity.
- Google authorization uses code flow with state, nonce and PKCE. The callback returns only a short-lived single-use exchange code to the frontend, never tokens in a URL.
- A user may explicitly link a Google identity to an existing account while authenticated. Require successful authentication with the additional provider; never link solely because email strings match.
- Use centralized authentication middleware and role middleware.
- Perform resource ownership checks in the service layer for operations such as editing a student's own profile or accessing their submissions.
- Deny access by default.
- Never trust a role, owner ID, user ID or permission supplied by the client when it can be derived from the authenticated principal or database.
- Rate-limit login, registration, verification, password recovery and other abuse-sensitive endpoints.
- Avoid leaking whether an account exists in sensitive authentication flows.

## API conventions

- Prefix API routes with `/api/v1`.
- Use consistent resource-oriented REST routes and appropriate HTTP methods/status codes.
- Validate params, query strings, headers and request bodies with Zod.
- Define a consistent response envelope, unless an established project convention requires a documented exception:

Success:
```json
{
  "success": true,
  "message": "Request completed",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "Request failed",
  "errors": []
}
```

- Centralize error handling. Do not expose stack traces, SQL details, secrets or internal paths in production responses.
- Document endpoints and schemas with OpenAPI 3.1 and Swagger UI.
- Add pagination, filtering and sorting deliberately; validate limits and avoid unbounded collection endpoints.
- Do not add public project search or category/technology/tag filters in this release.
- Make state-changing operations safe against duplicate/replayed requests where needed.
- Keep controllers thin and services testable.

## Media and background processing rules

- Silo is self-hosted object storage on the existing server; the server OS and deployment details are not yet selected.
- PostgreSQL stores object keys and metadata, not video bytes.
- Keep storage access behind a media/storage service so the provider can change later.
- Do not expose Silo credentials or unrestricted private buckets to the browser.
- Validate file size, MIME/content signature and actual media format server-side. Do not trust filename extensions or client-provided MIME types.
- The initial agreed upload format is MP4. The prototype's walkthrough video limit is 30 MB; confirm the final limit before enforcing it as a permanent production rule.
- Preserve original uploaded media.
- Generate a 15-second preview and thumbnail with FFmpeg.
- Associate media with the project's single initial submission.
- Run FFmpeg in a background worker, not inside the HTTP request lifecycle.
- Use BullMQ and Redis for jobs. Design retries, failure states and idempotency so retries do not create inconsistent duplicate assets.
- Do not mark media processing successful until outputs exist and are verified.
- Do not allow approval/publication when required media processing has failed.
- Keep private/unapproved media inaccessible to public users.
- Avoid path traversal, unsafe filenames, shell-command injection and unbounded FFmpeg resource use.
- The exact video duration, preview extraction point, thumbnail frame, and storage retention rules remain undecided.

## Notifications and audit

- In-app and email notifications are required for important events.
- Email failure must not roll back a successful business operation.
- Use retryable background jobs for email delivery.
- Keep notification read/unread state and history.
- Audit sensitive administrator actions, ownership transfers, review decisions and account state changes.
- Do not log passwords, access tokens, refresh tokens, OAuth codes, private media URLs or other secrets.
- Keep audit records append-only where practical; restrict modification/deletion.

## Error handling, logging and health

- Use Pino structured logging.
- Include request/correlation IDs.
- Use centralized error classes/handling rather than scattered ad-hoc response logic.
- Distinguish validation, authentication, authorization, not-found, conflict, rate-limit and internal errors.
- Never return internal exception details to public clients in production.
- Provide a health endpoint and, when appropriate, a readiness check for PostgreSQL, Redis and Silo.
- Avoid making liveness checks depend on every external dependency.

## Configuration and deployment

- Use environment variables for secrets and environment-specific configuration.
- Validate required environment variables at startup.
- Commit `.env.example`, never real `.env` files or credentials.
- Use Docker Compose for the initial single-server deployment.
- Run Express, PostgreSQL, Redis, Silo and the background worker in separate containers/services.
- Use persistent volumes for PostgreSQL, Redis where required, and Silo data.
- Do not assume the server is Linux or Windows until confirmed.
- Backups are explicitly deferred for now. Treat this as a known production risk and raise it before production deployment; do not silently add backup infrastructure without approval.

## Testing workflow

Testing setup is planned after project initialization. Do not claim that the project is tested merely because a test folder exists.

When implementing a feature:
1. Identify unit tests for business rules.
2. Identify integration tests for database and module boundaries.
3. Identify API tests for HTTP behavior, authentication and authorization.
4. Add tests incrementally as the project structure becomes available.
5. Use the project's approved test tools once selected/configured. Vitest and Supertest are proposed, but confirm actual dependencies before using them.
6. Run the narrowest relevant tests, then broader checks when practical.
7. Report commands and outcomes accurately.

Postman is intended for manual API exploration, not a replacement for automated tests.

## Required agent workflow

For each task:

### 1. Understand
- Restate the requested outcome briefly.
- Inspect relevant files and existing conventions.
- Identify confirmed requirements and unresolved assumptions.

### 2. Plan
For non-trivial changes, list:
- Files/modules likely to change.
- Data model or migration impact.
- Security and authorization implications.
- Failure cases.
- Verification steps.

Do not produce a huge plan for a one-line change.

### 3. Implement
- Make the smallest complete change.
- Keep code readable and names explicit.
- Use async error handling consistently.
- Keep business logic out of routes/controllers.
- Avoid unnecessary dependencies.
- Do not refactor unrelated code.

### 4. Verify
- Run formatting/linting/tests that actually exist and are relevant.
- Check migration generation and schema consistency when database changes are made.
- Inspect the diff for accidental changes, secrets and generated artifacts.
- If a check cannot run, state why.

### 5. Explain and hand off
Summarize:
- What changed.
- Which files changed and their responsibilities.
- Why the design was chosen.
- Commands/checks run and their results.
- Remaining decisions, risks or next step.

For a learner, explain important code and how files connect in small steps. Do not dump the entire backend at once. Let the user attempt a step when the task is educational.

## Prohibited shortcuts

Do not:
- Switch to TypeScript, Fastify, another ORM, another database or another package manager without approval.
- Put all application logic in `server.js`, route files or controllers.
- Use localStorage for refresh tokens.
- Store plaintext passwords or refresh tokens.
- Trust client-supplied role/ownership information.
- Put video binaries in PostgreSQL.
- Run lengthy FFmpeg work synchronously in an API request.
- Automatically delete project history when an account is removed.
- Automatically reject projects solely because titles look similar.
- Treat a conceptual ERD or draft TDD as a finalized schema.
- Add infrastructure, providers, features or dependencies just because they are familiar.
- Claim code, tests, migrations or deployment succeeded without actually verifying them.

## References

Read these when relevant:

- `AGENTS/architecture-and-open-decisions.md` — confirmed decisions and unresolved items.
- `AGENTS/database-design-guidance.md` — database entity guidance and schema-design checklist.

If repository code conflicts with this skill, inspect the conflict and report it. Do not blindly overwrite the repository; the current working code and explicit user decisions must be reconciled first.
