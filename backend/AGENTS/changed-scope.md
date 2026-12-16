
# Practice School Scope Changes

The detailed `SKILL.md` is the parent engineering guide. This file records current product-scope changes and overrides conflicting older requirements.

## Removed from current release

- Public showcase search bar.
- Public category filter.
- Public technology filter.
- Public tag filter.
- Separate recent-projects section.
- Project categories and tags.
- Category management.
- Separate student dashboard.
- Submission resubmission.
- Per-project submission version history.
- Student change requests.
- Administrator change-request review.

## Restructured

The student profile is now the central student workspace.

It contains:
- Profile information.
- My Projects.
- Project statuses.
- Notifications.
- Submission History.

Submission History lists separate submitted projects and their statuses/review outcomes. It is not version history.

## Retained

- Student-entered technology stack.
- Public project listing and project details.
- Project-card thumbnail and 15-second preview.
- Full video on project details.
- Team members and collaborators.
- GitHub repository URL.
- Optional live URL.
- Project submission and administrator review.
- Approval, rejection, and rejection reason.
- Publication and unpublishing.
- Ownership transfer.
- Notifications and audit logs.

## Confirmed clarifications

- Students may register with Google; administrators may not use public registration.
- Account linking is supported only through an explicit flow while signed into the existing account and authenticating the additional provider. Matching email addresses alone are not sufficient.
- Students cannot save drafts. Create the project and its single initial submission together on final submission.
- One initial submission per project; rejected submissions cannot be resubmitted in this release.

## Backend implications

- Remove category/tag tables, relationships, validation, routes, services, and filters.
- Remove change-request tables/models, routes, services, notifications, and review workflows.
- Remove submission version chains and resubmission routes/services.
- Retain one initial submission record per project.
- Retain review decision and rejection reason.
- Retain media processing and thumbnail generation because project cards still use thumbnails.
