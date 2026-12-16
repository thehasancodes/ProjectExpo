# Database Design Guidance

This reference is a design guide, not a finalized schema. Keep it aligned with `architecture-and-open-decisions.md` and the current reduced scope.

## Current conceptual entities

### Identity and authentication

- `users`: common account identity, name, normalized unique email, role, account status and timestamps.
- `auth_identities`: password and Google provider identity records. Explicit account linking is supported; provider identities are unique per user/provider and provider subject.
- `email_verification_tokens`: hashed, expiring, single-use verification tokens.
- `refresh_sessions` and `refresh_tokens`: per-device sessions and hashed rotating tokens; reuse revokes the session.
- `auth_flows` and `auth_exchange_codes`: short-lived OIDC state/nonce/PKCE flow records and one-time frontend exchange codes.

### Projects and collaboration

- `projects`: stable project identity and lifecycle/publication state.
- `project_members`: one registered primary submitter per project plus collaborators, who may have an optional user link and email.
- Student-entered technology stack: a PostgreSQL text array initially; do not add technology-filtering infrastructure.

### Submission and review

- `project_submissions`: one initial submission per project, containing title, description, technology stack, required GitHub URL and optional hosted URL. Submission content is retained as the review context. No drafts, resubmissions or version chains.
- `submission_media`: media assets associated with the initial submission.
- `review_history`: administrator decisions, required rejection reason, timestamps and reviewed submission.

The project lifecycle (`pending_review`, `published`, `rejected`, `unpublished`) is separate from the review decision history. Rejection reasons are required; approval decisions do not carry a reason.

### Platform operations

- `notifications`: in-app notification history and read state; email delivery may be asynchronous.
- `audit_logs`: sensitive administrative and security-relevant events.

The approved initial schema is defined in `src/database/schema.js`. Its generated migration has not yet been applied to a live PostgreSQL instance. Do not create category, tag, change-request, or submission-version models in the current release.

## Schema design checklist

For each table, decide:

1. What real-world concept does it represent?
2. What is its primary key?
3. Which fields are required and which are nullable?
4. Which values must be unique, and at what scope?
5. What are the foreign-key relationships and cardinalities?
6. What happens when a referenced record is deactivated or deleted?
7. Which state transitions are allowed?
8. Which queries must be fast, and what indexes support them?
9. Does the record need an immutable review/audit snapshot?
10. Should multi-row changes be transactional?

## Important modeling guidance

### Users and authentication identities

Do not assume `users.email` and a provider's email claim are interchangeable. `users.email` is the canonical normalized unique account email; provider email claims are metadata on the identity. Never link accounts solely on a matching email string. When a signed-in user links Google, require successful authentication with that Google identity.

### Projects and submissions

There are no project drafts. Create the project, one initial submission, and its primary submitter membership together in a transaction. The submission row holds the submitted fields and is treated as immutable by application services.

### Team members

Support registered users and unregistered collaborators without creating fake user accounts. The submission API stores collaborator names and optional emails without automatically attaching a user account. The schema allows one primary submitter and prevents duplicate registered users or duplicate non-null collaborator emails within one project. Later account linking must verify control of the collaborator identity and avoid taking over an existing account.

### Media

Store object keys, content metadata and processing status, not video bytes. Model processing lifecycle and idempotent retries. Keep original, 15-second preview and thumbnail associated with the project's initial submission. The 30 MB size is only a prototype limit until confirmed for production.

### Referential integrity and transactions

Use foreign keys, unique constraints, checks and transactions. Avoid cascade deletion for submission, review and audit history unless an explicit retention policy approves it.

## Suggested design order

1. Users, auth identities, email verification tokens and refresh sessions.
2. Projects, project members and the one-time submission lifecycle.
3. Review history and administrator actions.
4. Media assets and processing state.
5. Notifications and audit logs.

Review an ERD before writing migrations. Implement one coherent schema slice at a time.
