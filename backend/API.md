# Backend API Reference

This file documents routes currently mounted by the backend. Update it when routes or local setup change. Routes marked as setup-dependent exist in code but need the listed provider settings before they can complete successfully.

## Local development

- API base URL: `http://localhost:3000`
- Versioned API base URL: `http://localhost:3000/api/v1`
- Health check: `GET http://localhost:3000/health`
- Readiness check: `GET http://localhost:3000/ready` (checks PostgreSQL, Redis, and Silo; returns `503` if any dependency is unavailable).
- The default allowed frontend origin is `http://localhost:5173`. Set `CORS_ORIGINS` in the backend `.env` if the frontend uses another origin.
- Email verification messages are captured by Mailpit at `http://localhost:8025` during local development.

Unless otherwise stated, request bodies use JSON and responses use this envelope:

```json
{
  "success": true,
  "message": "Request completed",
  "data": {}
}
```

Errors use `success: false`, a `message`, and an `errors` array containing an error `code` when available.

## Authentication

Routes that set or use cookies require the request `Origin` to match a configured `CORS_ORIGINS` entry where noted. For local frontend use, send `Origin: http://localhost:5173`.

Protected project routes require:

```http
Authorization: Bearer <accessToken>
```

Login and refresh responses return an access token in JSON and set the rotating refresh token as an HttpOnly cookie named `refresh_token`. The cookie path is `/api/v1/auth`; browser requests using it must include credentials.

### Auth routes

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public; trusted Origin required | Register a student and send an email verification message. |
| `POST` | `/api/v1/auth/email/verify` | Public; trusted Origin required | Verify an email with the one-time token. |
| `POST` | `/api/v1/auth/email/resend` | Public; trusted Origin required | Request another verification email. |
| `POST` | `/api/v1/auth/login` | Public; trusted Origin required | Sign in with email and password. |
| `POST` | `/api/v1/auth/refresh` | Refresh cookie; trusted Origin required | Rotate the refresh token and return a new access token. |
| `POST` | `/api/v1/auth/logout` | Refresh cookie optional; trusted Origin required | Revoke the refresh session and clear its cookie. |
| `GET` | `/api/v1/auth/google/login` | Public; Google OAuth setup required | Start Google sign-in and redirect to Google. |
| `GET` | `/api/v1/auth/google/callback` | Provider callback; Google OAuth setup required | Complete the provider callback and redirect to the frontend. |
| `POST` | `/api/v1/auth/google/exchange` | Public; trusted Origin required; Google OAuth setup required | Exchange the one-time callback code for an application session. |
| `POST` | `/api/v1/auth/google/link` | Bearer access token; trusted Origin required; Google OAuth setup required | Start linking a Google identity to the signed-in account. |

#### Register

`POST /api/v1/auth/register`

```json
{
  "name": "A Student",
  "email": "student@example.com",
  "password": "at-least-12-characters"
}
```

Name must be 1–150 characters and password 12–128 characters. Email is trimmed and lowercased. Returns `202 Accepted` with a generic response; check Mailpit locally for the verification message.

#### Verify email

`POST /api/v1/auth/email/verify`

```json
{ "token": "<token-from-verification-email>" }
```

Returns `200 OK` when the one-time token is valid and not expired.

#### Resend verification

`POST /api/v1/auth/email/resend`

```json
{ "email": "student@example.com" }
```

Returns `202 Accepted` with a generic response.

#### Login

`POST /api/v1/auth/login`

```json
{
  "email": "student@example.com",
  "password": "at-least-12-characters"
}
```

Returns `200 OK` with `{ "accessToken": "...", "user": { ... } }` in `data` and sets the refresh cookie. Email must be verified before the account can sign in.

#### Refresh and logout

`POST /api/v1/auth/refresh` and `POST /api/v1/auth/logout` have no JSON body. Send the refresh cookie and trusted `Origin`; in browser `fetch`, use `credentials: 'include'`.

#### Google sign-in and linking

Google routes require all of `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` in `.env`. `GOOGLE_REDIRECT_URI` is the backend callback registered with Google. After successful authentication, the backend redirects to `FRONTEND_AUTH_CALLBACK_URL` (default `http://localhost:5173/auth/callback`); set it to the frontend route that handles completed sign-in. The success code is returned in the URL fragment so it is not sent in the callback HTTP request. Exchange its one-time `code` with:

```json
{ "code": "<one-time-code-from-callback>" }
```

Account linking uses `POST /api/v1/auth/google/link` with a bearer access token; it returns an `authorizationUrl` to continue the provider flow.

The Google button can serve both returning users and first-time users: after Google verifies the identity, the backend signs in an existing Google identity or creates an active student account on first sign-in. It does not link an existing account just because its email matches; the user must authenticate to the existing account and explicitly link Google. If the same email already belongs to a password-only account, sign-in returns `ACCOUNT_LINK_REQUIRED`.

For local end-to-end testing, `npm run dev:auth-client` serves a development-only browser client at `http://localhost:5173`. It follows the callback fragment, exchanges the one-time code, then lets you exercise refresh and logout. It keeps the access token in memory and must not be used as the production frontend.

## Project video media

Video routes use a private Silo/S3-compatible bucket and require an active student bearer token for upload and status actions. Uploads are allowed only for the authenticated student's own project while it is `pending_review`.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/projects/:projectId/media/upload` | Active student bearer token | Request a short-lived S3 form for one MP4 upload. |
| `POST` | `/api/v1/projects/:projectId/media/complete` | Active student bearer token | Verify the stored object and enqueue processing. |
| `GET` | `/api/v1/projects/:projectId/media/status` | Active student bearer token | Read the owner's upload/processing status. |
| `GET` | `/api/v1/projects/:projectId/media` | Public, published project only | Receive short-lived read URLs for the original, preview and thumbnail once ready. |

Upload authorization body:

```json
{ "contentLength": 123456 }
```

The response contains `uploadUrl` and `uploadFields`. Submit a browser `FormData` POST to `uploadUrl`, append every returned field, then append the video file using the field name `file`. After the object store returns success, call the `complete` route. Processing status moves through `uploading`, `queued`, `processing`, and `ready` or `failed`. The worker verifies MP4 content, preserves the original, makes a 15-second preview and a thumbnail from the first frame, and stores only object keys/metadata in PostgreSQL. The default 30 MB limit is configurable and provisional. Private or unapproved media is never returned by the public route.

## Projects

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/projects` | Public | List published projects only. |
| `GET` | `/api/v1/projects/:projectId` | Public | Read one published project only. |
| `POST` | `/api/v1/projects` | Active student bearer token | Submit a project for review. |
| `GET` | `/api/v1/projects/mine` | Active student bearer token | List the signed-in student's projects, including current `media.status` for upload and review progress. |

List routes accept optional query parameters `limit` (default 20, range 1–50) and `offset` (default 0, minimum 0). No search or filters are implemented.

#### Submit a project

`POST /api/v1/projects`

```json
{
  "title": "Project title",
  "description": "Project description",
  "technologyStack": ["Node.js", "PostgreSQL"],
  "githubUrl": "https://github.com/example/project",
  "hostedUrl": "https://example.com",
  "collaborators": [
    { "name": "A Collaborator", "email": "collaborator@example.com" }
  ]
}
```

`hostedUrl` and `collaborators` are optional; collaborators default to an empty array, and collaborator email is optional. The GitHub URL must be HTTPS and use a `github.com/owner/repository` path. Technology stack accepts 1–30 entries. The authenticated user is the primary submitter; do not send a user ID or role. New projects enter `pending_review`.

#### Public visibility

Public list/detail responses include only projects whose status is `published`. A pending, rejected, unpublished, or nonexistent project detail returns the same `404 PROJECT_NOT_FOUND` response. Public team responses include member names and roles, not collaborator emails.

## Administrator review

Administrator routes require a bearer access token for an active account whose role is `administrator`. The role is checked against PostgreSQL on each request; client-supplied roles are ignored.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/admin/projects` | Active administrator | List projects with submitter, team, and media readiness. Accepts `status` (`pending_review`, `published`, or `unpublished`; defaults to `pending_review`), `limit` (default 20, range 1–50), and `offset` (default 0). |
| `GET` | `/api/v1/admin/projects/:projectId/media` | Active administrator | Receive short-lived signed video and thumbnail URLs for ready media on a pending submission. |
| `POST` | `/api/v1/admin/projects/:projectId/review` | Active administrator | Approve or reject a pending submission. Approval requires ready media; rejection requires a reason. |
| `POST` | `/api/v1/admin/projects/:projectId/unpublish` | Active administrator | Remove a published project from public reads. |
| `POST` | `/api/v1/admin/projects/:projectId/republish` | Active administrator | Republish an unpublished project if its video is still ready. |
| `DELETE` | `/api/v1/admin/projects/:projectId` | Active administrator | Permanently delete an unpublished project, its review history, associated notifications and stored media; retain a minimal deletion audit record. |
| `POST` | `/api/v1/admin/projects/:projectId/transfer-ownership` | Active administrator | Transfer primary submitter role to an active registered student collaborator. |
| `PATCH` | `/api/v1/admin/users/:userId/status` | Active administrator | Deactivate or reactivate an account, revoke refresh sessions on deactivation, and create an audit event and user notification. |

Review request bodies:

```json
{ "decision": "approved" }
```

```json
{ "decision": "rejected", "reason": "The video does not demonstrate the submitted project." }
```

Ownership transfer body:

```json
{ "targetUserId": "<registered-collaborator-user-uuid>" }
```

Account status body:

```json
{ "status": "deactivated" }
```

Use `"active"` to reactivate. The last active administrator cannot be deactivated. Account deactivation revokes refresh sessions immediately; existing access tokens remain valid until their short expiry.

Each successful decision is recorded in `review_history` and `audit_logs`. Concurrent decisions are serialized. A project that is no longer pending returns `409 PROJECT_REVIEW_CONFLICT`; approval before media processing completes returns `409 VIDEO_NOT_READY`.

Unpublishing retains the project and its media, so an administrator can republish it later. Republish requires the associated media to remain ready. Permanent deletion is allowed only after unpublishing; it removes Silo objects before deleting the project records, and keeps audit logs with a minimal `project.permanently_deleted` event. If Silo deletion fails, the database records are retained so an administrator can retry.

There is no public admin signup or promotion route. To provision the first administrator, have that person sign in with Google once, then run `npm run admin:promote -- --email <verified-google-email> --confirm-email <same-google-email>` on a trusted machine with database access. The command promotes only an active account with a matching verified Google identity.

## Notifications

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/notifications` | Active account bearer token | List the signed-in user's notifications. Accepts `limit` (default 20, range 1–50) and `offset` (default 0). |
| `PATCH` | `/api/v1/notifications/:notificationId/read` | Signed-in user's bearer token | Mark one of the user's notifications as read. |
| `DELETE` | `/api/v1/notifications/:notificationId` | Signed-in user's bearer token | Remove one of the user's notifications from the inbox. |
| `DELETE` | `/api/v1/notifications` | Signed-in user's bearer token | Clear all notifications from the signed-in user's inbox. |

Inbox deletion is a soft delete scoped to the signed-in account. It hides notifications from the inbox while retaining their records so queued email delivery can finish normally.

Project submission creates an in-app notice for its owner and active administrators. Approval/rejection, ownership transfer, and account status changes also notify affected users; email is queued for direct recipients. Run `npm run notifications:worker` to deliver queued emails; failures retry with exponential delay and stop after eight attempts. Email delivery runs separately, so SMTP failure does not roll back a business operation. Configure SMTP using the existing `SMTP_*` settings.

## Not available yet

- Student listing and audit-log query routes.
- Search, category filters, technology filters, and tag filters.
