# Project Showcase

A React website for a Practice School project showcase. Students can create a demo account, submit a project, and see its review status. Administrators can review submissions and manage published projects. The public pages show the published projects.

The interface is built with React, Vite, React Router, and Tailwind CSS. **The app currently runs on browser-local demo data; it is not connected to a backend.**

## Run the project

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Other useful commands:

```bash
npm run build  # Create the production build in dist/
npm run lint   # Run ESLint
npm test       # Run project data-service tests
npm run preview
```

If Vite reports that another process already owns the project's port, use the existing server or stop that specific process before starting another one. Do not start a second server with a lock bypass unless you intend to run two instances.

## Pages and routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/projects` | Public | Project showcase and preview carousel |
| `/project-detail?project=<slug>` | Public | Details for a published project |
| `/signup` | Public | Student registration and login |
| `/uploads` | Student | Submit a project and attach media |
| `/profile` | Student | View account details and submission statuses |
| `/admin/login` | Public | Demo administrator login |
| `/admin/dashboard` | Administrator | View, edit, or remove published projects |
| `/admin/approve` | Administrator | Review pending submissions; approve or reject |
| `/logout` | Student | Clear the demo student session |

`src/navigation/AppRoutes.jsx` defines the routes, page titles, and route guards. Internal links are also routed through React Router there. `RequireStudent` and `RequireAdmin` currently check demo sessions from the auth services.

## How project data flows

```text
Student Uploads
      |
      v
submitProject() -> projectService.js -> projectServiceAdmin.js
                                      |
                                      v
                       ps_admin_project_state
                       pending / published / rejected
                         |          |          |
                   Admin queue   Dashboard   Profile history
                         |
                    Approve / Reject
                         |
             published / rejected status
                         |
             Public listing and details
```

There is **one canonical demo project state**, stored under `ps_admin_project_state` in browser `localStorage`:

- **Pending** submissions appear in the Admin Approval queue and the submitting student's profile.
- **Approve** moves the same project record from pending to published. It then appears on the Admin Dashboard and public showcase.
- **Reject** removes it from pending, keeps it in the rejected collection, and saves the admin's feedback for the student's profile.
- Project IDs remain stable across these state changes. Duplicate approvals are rejected.
- `ps_admin_hosted` and `ps_admin_pending` are old storage keys. They are read only for a one-time migration when the canonical state does not yet exist; current app code does not use them as separate stores.

The student/public service, `src/services/projectService.js`, is a façade over the shared project service. Pages should use these services rather than reading or writing project lists directly.

## Where demo data and browser storage live

Demo fixtures are kept under `src/demo/`:

- `projects.js` — published showcase projects and their display details.
- `submissions.js` — initial pending submissions.
- `accounts.js` — the demo student account.
- `media.js` — fallback image used when no working thumbnail is available.

The canonical project state and status transitions are in `src/services/projectServiceAdmin.js`. Student/public project calls and uploaded media helpers are in `src/services/projectService.js`.

Uploaded files are stored in browser **IndexedDB**, in the `practice-school-media` database. Project records store keys that point to those local files. This is local to the browser and device; it is not a permanent or shared media service.

Student account and session data are also browser-local:

- `ps_accounts` stores demo accounts, including their passwords. This is **not secure enough for production**.
- `ps_auth_user` stores the current demo student session.
- `ps_admin_authed` is a demo administrator flag. The current admin login accepts any non-empty email and password; it does not verify administrator credentials.

For local testing, the seeded student account is:

```text
Email:    student@practiceschool.edu
Password: Student@2026
```

## API readiness: current state and next steps

`.env.example` sets `VITE_DATA_MODE=demo` and leaves `VITE_API_BASE_URL` blank. Keep demo mode until the backend contract is available.

`src/services/apiClient.js` is a generic HTTP helper. It handles relative API paths, JSON requests/responses, `FormData`, and server errors, but **no feature currently uses it**. Endpoint paths and payloads have deliberately not been guessed. If `VITE_DATA_MODE` is changed from `demo` now, the data/auth services throw an explicit error instead of silently pretending that demo data came from an API.

Once backend details are agreed, the integration work still includes:

1. Define endpoint paths, request/response shapes, authentication roles, and error formats.
2. Implement project and authentication API adapters behind the existing service boundaries.
3. Implement access/refresh token storage, refresh on expiry, and logout/revocation according to the backend contract.
4. Upload media to the backend and retrieve server media URLs; currently media is stored only in IndexedDB.
5. Connect upload progress and video processing status to backend responses.
6. Add integration tests for the real API and keep demo mode as an explicit development option if desired.

The current services do not implement email verification, Google sign-in, password recovery, or refresh tokens. The generic API client alone does not provide those features.

Some demo project images use remote URLs that may be unavailable. The UI displays a neutral fallback image in that case; use local assets or backend-hosted media URLs for reliable imagery.

## Source file guide

### App startup and styles

| File | What it does |
| --- | --- |
| `index.html` | Vite HTML shell; provides `#root` and loads `src/index.jsx`. |
| `src/index.jsx` | Actual React entry point; mounts `<App />` in `StrictMode` and imports global CSS. |
| `src/main.jsx` | Empty and not referenced by `index.html`; it is not the app entry point. |
| `src/App.jsx` | Wraps the route tree in `BrowserRouter`. |
| `src/navigation/AppRoutes.jsx` | Route definitions, auth guards, page titles, and internal-link navigation. |
| `src/index.css` | Imports `App.css`. |
| `src/App.css` | Tailwind v4 theme colors/fonts, global focus styles, and the `--app-type-scale` font-size control. |
| `src/components/CustomCursor.css` | Styles for the optional custom pointer cursor. |

The shared palette and fonts are defined in `src/App.css`: dark charcoal surfaces, warm off-white text, orange accent, Bricolage Grotesque display type, and IBM Plex Mono labels. Change `--app-type-scale` in that file to scale rem-based text across the app.

### Pages

| File | What it does |
| --- | --- |
| `src/general/Home.jsx` | Public project carousel, project previews, and public navigation. It reads published projects from the shared service. |
| `src/general/ProjectDetail.jsx` | Displays a selected published project's details, team, links, and available local thumbnail. |
| `src/general/Uploads.jsx` | Student submission form; validates fields/files, saves selected media locally, and creates a pending record through the service. |
| `src/general/Profile.jsx` | Shows the signed-in student's profile and their pending, published, and rejected submissions. |
| `src/auth/Signup.jsx` | Student registration/login interface; calls the demo auth service. |
| `src/auth/AdminLogin.jsx` | Administrator sign-in interface; calls the demo admin auth service. |
| `src/admin/AdminDashboard.jsx` | Published-project management, dashboard counts, editing, and removal. |
| `src/admin/AdminApprove.jsx` | Pending project review, media preview, approval, and rejection with a reason. |

The public and student pages retain parts of their original scripted DOM interactions inside React components. Their `runScript` helper records event listeners so cleanup works when React re-renders or unmounts a page. Admin pages use React state for their main interactions.

### Components

| File | What it does |
| --- | --- |
| `src/components/Button.jsx` | Thin wrapper around a native button. |
| `src/components/CustomCursor.jsx` | Optional animated pointer cursor, disabled for touch/reduced-motion contexts. |
| `src/components/Footer.jsx` | Simple layout wrapper used by panels and signup. |
| `src/components/Header.jsx` | Shared Practice School header/logo. |
| `src/components/Modal.jsx` | Dialog container; its visibility is controlled by the `hidden` attribute. |
| `src/components/SidebarAdmin.jsx` | Active React Router sidebar for Admin Dashboard and Approval. |
| `src/components/Sidebar.jsx` | Contains the public `CurtainSidebar` used by showcase/student pages. Its default admin sidebar is legacy and is not used by current admin routes. |
| `src/components/ProjectCard.jsx` | Hosted-project tile component; currently not imported by the active pages. The dashboard defines its card locally. |

### Services, demo fixtures, and tests

| File | What it does |
| --- | --- |
| `src/services/projectServiceAdmin.js` | Canonical demo project store; validates data, migrates old keys, and implements submission, approval, rejection, edit, and removal operations. |
| `src/services/projectService.js` | Student/public façade over the canonical project store, plus IndexedDB media save/retrieval helpers. |
| `src/services/authService.js` | Demo student registration, sign-in, session, and sign-out using `localStorage`. |
| `src/services/authServiceAdmin.js` | Demo admin sign-in flag and sign-out. |
| `src/services/dataMode.js` | Reads `VITE_DATA_MODE`; defaults to demo and blocks unsupported API mode explicitly. |
| `src/services/apiClient.js` | Generic fetch helper for future API adapters; not currently wired to app features. |
| `src/hooks/useAuth.js` | Empty and currently unused. |
| `src/hooks/useProjects.js` | Empty and currently unused. |
| `tests/projectService.test.js` | Tests submission/approval, rejection retention, unique IDs/slugs, legacy migration, and missing API configuration. |

### Project configuration and static assets

| File/folder | What it is |
| --- | --- |
| `package.json` / `package-lock.json` | Scripts and exact npm dependency lock. |
| `vite.config.js` | Vite React and Tailwind CSS plugins. |
| `eslint.config.js` | ESLint configuration. |
| `.env.example` | Safe template for data mode and API base URL; copy to `.env` for local settings. |
| `.gitignore` | Excludes dependencies, build output, local environments, and local agent/skill files. |
| `public/` | Static `favicon.svg` and `icons.svg`. |
| `src/assets/` | Bundled images/icons, including the original Vite/React assets and `hero.png`. |
| `node_modules/` | Installed dependencies; generated locally and should not be edited or committed. |
| `dist/` | Production build output; generated by `npm run build`. |

`node_modules/`, `dist/`, and local `.agents/` skills are development/generated resources, not application source files. `src/hooks/useAuth.js`, `src/hooks/useProjects.js`, `src/main.jsx`, the default export from `src/components/Sidebar.jsx`, and `src/components/ProjectCard.jsx` are currently empty, inactive, or legacy; they are documented here rather than removed.
