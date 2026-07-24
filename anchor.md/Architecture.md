# Mutex Web Service Architecture

> **Purpose:** This file is the authoritative map of the frontend codebase. Read it completely before changing routes, state, services, authentication, real-time behavior, or shared layout. Confirm claims against code when making a change and update this file in the same task if architecture changes.

## Service Identity

- Repository: `mutex-web-service`.
- Product responsibility: browser client for the Mutex invite-only technical-interview platform.
- Active branch: `main`.
- Application type: single-page React application built by Vite.
- Primary local URL: Vite's default `http://localhost:5173`.
- Standard backend URL: `http://localhost:8080`.
- The frontend runs locally; it does not own Redis, Kafka, ZooKeeper, MongoDB, or Docker infrastructure.

## Technology Baseline

- React `19.2.x` and React DOM `19.2.x`.
- TypeScript `6.0.x`, strict project build through `tsc -b`.
- Vite `8.0.x` with `@vitejs/plugin-react`.
- React Router DOM `7.16.x` using declarative `BrowserRouter`, `Routes`, and `Route` APIs.
- TanStack React Query `5.100.x` for server-state fetch/mutation coordination.
- Zustand `5.0.x` for persistent auth and local editor/timer state.
- Axios `1.16.x` for REST clients.
- Tailwind CSS `3.4.x` plus a large custom `components.css` stylesheet.
- Monaco Editor for source editing.
- xterm.js plus fit/web-links addons for the interactive terminal.
- WebSocket, WebRTC, EventSource/SSE, and Fetch APIs for live experiences.
- Lucide React for UI icons.
- React Hot Toast for transient notifications.
- React Markdown for rendered instructions/chat content.
- JSZip for ZIP creation/download workflows.

## Build and Tooling

| Command | Purpose | Expected use |
|---|---|---|
| `npm run dev` | Start Vite development server | Normal frontend development |
| `npm run build` | Run TypeScript project build, then optimized Vite build | Required for cross-cutting TS/UI/service changes |
| `npm run lint` | Run ESLint across the repository | Use to measure lint status; existing files contain known debt |
| `npm run preview` | Serve the production bundle locally | Production-bundle inspection |
| `node scripts/generate-favicon.mjs` | Regenerate all browser/install icon files from `src/assets/logo.png` | Run only when the canonical logo or generated outputs intentionally change; requires macOS `/usr/bin/sips` |

- `vite.config.ts` currently adds only the React plugin; there is no Vite proxy or route-specific build configuration.
- `tailwind.config.js` scans `index.html` and `src/**/*.{js,ts,jsx,tsx}` and has no theme extension/plugins.
- `eslint.config.js` uses recommended JavaScript/TypeScript, React Hooks, and Vite React Refresh rules; `dist` is ignored.
- There is no committed frontend unit/component/E2E test runner in `package.json`.

## Local Full-Stack Topology

```text
Browser
  └── Vite dev server (localhost:5173)
        ├── REST/JSON ----------------------> Spring Boot localhost:8080
        ├── AI streaming/fetch ------------> Spring Boot localhost:8080
        ├── SSE notifications -------------> Spring Boot localhost:8080
        ├── terminal WebSocket ------------> ws://localhost:8080/ws/terminal/{sessionId}
        ├── screen signaling WebSocket ----> ws://localhost:8080/ws/screen/{projectId}/{email}
        └── preview iframe ----------------> localhost:8080/api/preview/{sessionId}/{port}/

Sibling backend run.sh
  ├── local Spring Boot process (8080)
  ├── MongoDB Atlas
  ├── Aiven Redis/Valkey over TLS
  ├── Aiven Kafka over SASL/TLS
  └── local Docker daemon for on-demand project execution containers
```

### Canonical startup

Terminal 1:

```bash
cd /Users/ronit/Startup/Mutex/mutex-backend-service
./run.sh
```

Terminal 2:

```bash
cd /Users/ronit/Startup/Mutex/mutex-web-service
npm run dev
```

- Start the backend first when validating end-to-end behavior.
- Backend `./run.sh` starts only the local JVM and connects to managed Atlas/Aiven services; it does not start Redis, Kafka, or ZooKeeper containers.
- Aiven credentials and encoded Kafka CA material belong only to the backend's ignored `.env`; the backend launcher alone may create its temporary PEM. The frontend must never copy, expose, or own either form.
- If port `8080` is occupied, identify and stop only a confirmed stale Mutex backend. Do not move the backend port casually.
- Never add infrastructure startup to this repository.

## Application Bootstrap

`src/main.tsx`:

- Imports `src/index.css`.
- Mounts `<App />` into `#root`.
- Wraps the app in React `StrictMode`.

`index.html`:

- Sets the browser/document title to `Mutex — Real-world coding, proven talent` and installed-web-app name to `Mutex`.
- Declares one primary, versioned `/mutex-favicon-32x32.png` favicon, plus `/apple-touch-icon.png` and `/site.webmanifest`.
- Does not declare the generated 16px PNG or ICO as competing browser-tab candidates; those artifacts remain reproducible compatibility outputs, not active `<link rel="icon">` entries.
- Carries the Mutex product description and keeps browser theme color aligned with primary Mutex orange `#f97316`.

`src/App.tsx`:

- Creates one `QueryClient` with `refetchOnWindowFocus: false` and query retry count `1`.
- Wraps routing in `QueryClientProvider` and `BrowserRouter`.
- Mounts `BrowserIdentity` inside `BrowserRouter` so the title and single Mutex favicon are normalized once at application startup using the same exact URL as the static head declaration.
- Applies a global light gray page background/dark text wrapper.
- Mounts one top-center `Toaster`.
- Declares every browser route directly; there is no nested route module or lazy route loading.

## Route Registry and Current Protection

| Route | Page | Intended audience | Current frontend guard |
|---|---|---|---|
| `/` | `LandingPage` | Public | `AccountPublicOnlyRoute` redirects an authenticated recruiter/tenant admin home |
| `/login?role=recruiter` | `Login` | Recruiters | `AccountPublicOnlyRoute` redirects a valid saved account session home |
| `/login?role=tenant-admin` | `Login` | Tenant admins | `AccountPublicOnlyRoute` redirects a valid saved account session home |
| `/candidate/project/:id` | `EditorPage` | Candidate session owner | `AccountProtectedRoute` requires `CANDIDATE`; backend also enforces invitation/session ownership and deadline |
| `/interview/:projectId` | `InterviewEntry` | Invited candidate | Public entry followed by OTP/session auth |
| `/recruiter` | `RecruiterDashboard` | Recruiters | `AccountProtectedRoute` requires `RECRUITER` |
| `/recruiter/skills` | `ResourceLibrary type="skill"` | Recruiters | `AccountProtectedRoute` requires `RECRUITER` |
| `/recruiter/mcp-tools` | `ResourceLibrary type="mcpTool"` | Recruiters | `AccountProtectedRoute` requires `RECRUITER` |
| `/recruiter/projects/:id/settings` | `ProjectSettings` | Recruiters | `AccountProtectedRoute` requires `RECRUITER` |
| `/tenant-admin` | `TenantAdminDashboard` | Tenant admins | `AccountProtectedRoute` requires `TENANT_ADMIN` |
| `/tenant-admin/onboard?token=...` | `TenantAdminOnboarding` | Invited tenant admin | Public token flow |
| `/admin/login` | `AdminLogin` | Platform admins | `AdminPublicOnlyRoute` redirects a valid saved admin session to `/admin` |
| `/admin` | `AdminDashboard` | Platform admins | Wrapped by `AdminProtectedRoute` |
| `*` | Redirect | Any unknown path | Redirects to `/` |

### Routing rules

- `SessionLifecycle` schedules local account/admin cleanup at `expiresAt`; its timeout is chunked safely because 30 days exceeds the browser's maximum single timeout.
- Successful recruiter, tenant-admin, admin, and candidate login navigation uses history replacement. Browser Back therefore cannot reveal the just-completed login form.
- Public landing/login routes redirect valid recruiter/tenant sessions to their role home. Admin login does the same for the isolated admin session.
- Frontend guards remain UX controls; backend authorization is mandatory regardless of client guards.
- Do not add menu links to routes that are not registered and implemented.

## Source Directory Map

```text
src/
├── assets/
│   └── logo.png                 canonical Mutex product mark and favicon source
├── components/
│   ├── AuthRoutes.tsx           account/admin route guards, public redirects, expiry lifecycle
│   ├── BrowserIdentity.tsx      one-time document-title/shared-favicon normalizer
│   ├── BrandLogo.tsx            shared renderer for the canonical product mark
│   ├── Layout/
│   │   └── WorkspaceShell.tsx
│   ├── ui/
│   │   ├── Badge.tsx
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Modal.tsx
│   │   ├── Spinner.tsx
│   │   ├── Tabs.tsx
│   │   └── Tooltip.tsx
│   ├── chat/CandidateChat.tsx
│   ├── AdminProtectedRoute.tsx
│   ├── LlmConfigModal.tsx
│   └── ScreenRecordingModal.tsx
├── hooks/
│   ├── useScreenCapture.ts
│   ├── useTerminal.ts
│   └── useWebSocket.ts
├── pages/
│   ├── admin/
│   ├── auth/
│   ├── candidate/editor/
│   ├── candidate/
│   ├── recruiter/                 dashboard, ResourceLibrary, ProjectSettings, recruiter chat
│   └── tenant-admin/
├── services/
│   ├── api.ts
│   ├── adminAuthService.ts
│   ├── adminService.ts
│   ├── aiService.ts
│   ├── authService.ts
│   ├── chatService.ts
│   ├── projectService.ts
│   ├── recruiterService.ts
│   └── tenantAdminService.ts
├── store/
│   ├── adminAuthStore.ts
│   ├── authStore.ts
│   ├── editorStore.ts
│   ├── recruiterResourcesStore.ts
│   └── timerStore.ts
├── types/index.ts
├── App.tsx
├── components.css
├── index.css
└── main.tsx

public/
├── mutex-favicon-16x16.png   generated browser favicon from canonical logo
├── mutex-favicon-32x32.png   generated browser favicon from canonical logo
├── favicon.ico               generated multi-size ICO (16/32/48/64/128/256)
├── apple-touch-icon.png      generated 180×180 touch icon
├── icon-192x192.png          generated installed-app icon
├── icon-512x512.png          generated installed-app icon
└── site.webmanifest          Mutex installed-web-app metadata

scripts/
└── generate-favicon.mjs      deterministic local generator for the browser icon set
```

## Role Module Architecture

### Public/auth module

- `LandingPage`: marketing/role entry surface.
- `Login`: recruiter credential flow by default and tenant-admin flow through the direct role query; stores returned JWT/user identity in `authStore` and redirects by role.
- Candidates have no public signup or password login; they enter only through the recruiter-provided interview link and project-specific email OTP.
- `TenantAdminOnboarding`: reads onboarding JWT from query string, validates password/confirmation in the browser, calls public onboarding API, then redirects to tenant-admin login.
- `AdminLogin`: separate admin credentials, service client, store, and redirect.

### Candidate module

- `InterviewEntry`: candidate email/OTP access and interview start flow.
- `EditorPage`: coordinator for the invite-scoped project session, file tree/editor, instructions, AI, terminal, preview, server-derived remaining-time display, submission, screen capture, and recruiter chat.
- `FileExplorer`, `CodeEditor`, `ReadmePanel`, `AiChat`, `Terminal`, `Timer`, and `SubmitModal` isolate IDE sub-features.
- Candidate editor files live under `src/pages/candidate`; there is no learner catalog, empty-project creation, or general candidate dashboard.

### Recruiter module

- `RecruiterDashboard`: loads owned projects, shows project statistics/table, navigates to project settings, deletes projects with confirmation, edits profile, signs out.
- Recruiter navigation is ordered `Projects` → `Manage Skills` → `Manage MCP Tools`. The latter routes open recruiter-wide, metadata-only libraries implemented by `ResourceLibrary`.
- `ResourceLibrary` supports add, case-insensitive name/description search, usage counts, duplicate-name prevention, and confirmation-backed removal. Removal deletes the catalog entry and clears only its IDs from every local project assignment.
- `recruiterResourcesStore.ts` partitions libraries by authenticated recruiter ID. Entries become available to every project in that browser but start unselected everywhere; assignments are independently keyed by stable project ID.
- `ProjectSettings` exposes a `Skills & MCP` tab with separate checkboxes, per-type counts, a combined tab count, an unsaved-project guard, and links to both library routes.
- These metadata libraries do not replace AI Settings. Skill ZIP upload, MCP connection JSON/credentials, live tool discovery, allowed executable tools, and runtime enforcement continue using the existing project/backend contracts.
- `ProjectSettings`: multi-section project configuration, code ZIP/file editing, tests, candidate access/invitations, recording review, LLM settings, command notifications, and project persistence. Its AI tab persists provider/model, separate candidate input/output allowances, capabilities, MCP configuration, selected tool names, and an optional uploaded skills key in project `llmOptions`.
- `LlmConfigModal` maintains one independent draft per provider, scoped to the current project. `llmCredentialDrafts.ts` stores those drafts in `sessionStorage`, so provider switching and same-tab refresh restore API key/secret/endpoint, model, capabilities, both token allowances, MCP JSON, selected tools, and existing skills key; model/tool catalogs and unsaved browser `File` objects are not persisted. Automatic model discovery trims the key, debounces for 800 ms, cancels stale responses, and exposes inline failure. `authStore` clears all drafts on logout or rejected/expired rehydration.
- Text Generation is chat-only. Selecting Action Model conditionally reveals MCP configuration, calls authenticated `POST /api/recruiter/llm/tools/discover`, and renders returned tool names/descriptions as explicit checkboxes. The frontend persists selection, while the backend remains authoritative and intersects it with the live MCP catalog.
- Skills ZIP upload uses authenticated `POST /api/recruiter/projects/{projectId}/skills/upload`; the challenge must already exist because the upload is owner-scoped by project ID.
- `RecruiterChatPanel`: polling-based candidate chat history and terminal command approval action.

### Tenant-admin module

- `TenantAdminDashboard`: loads tenant profile and tenant-scoped recruiters in parallel, creates/removes recruiter accounts, edits own display name, signs out.
- Recruiter deletion is a confirmation-backed backend soft delete.
- `TenantAdminOnboarding`: public invite-token password setup.

### Platform-admin module

- `AdminDashboard`: shell-based tabs for platform-admin and tenant-admin accounts only. It preloads both account lists together on initial mount so sidebar badges and both summary counts are correct before either tab is selected; tab changes do not trigger the first tenant-admin fetch.
- Admin tab lists/adds/edits/removes platform admins.
- Tenant-admin tab lists/adds/edits tenant administrators and optional logo changes.
- Recruiter management is intentionally absent from the platform-admin dashboard and service; it lives only in `TenantAdminDashboard`.
- Platform admins do not create or publish coding challenges; projects are recruiter-owned.
- Admin auth is isolated from ordinary auth state.

## Shared Workspace Shell

`WorkspaceShell.tsx` is the only standard authenticated dashboard shell.

Inputs:

- Context: `eyebrow`, `title`.
- Identity: `userName`, `userDetail`, `initials`, `profileLabel`.
- Navigation: sections/items with Lucide icon, active state, badge, click handler.
- Actions: `onBrandClick`, `onLogout`, `onUpdateProfile`, optional notifications and `topbarActions`.
- Content: `children`.

Responsibilities:

- Fixed desktop sidebar and responsive mobile drawer/scrim.
- Sticky contextual top bar.
- Mutex brand and role-provided navigation.
- Role callers bind the brand home action to `/recruiter`, `/tenant-admin`, or `/admin`; it never sends an authenticated dashboard user to the public welcome page.
- Sidebar identity and direct logout icon.
- Top-right account menu with identity, role, Edit profile, and Sign out.
- Outside-click and Escape dismissal.
- Shared profile dialog with trimmed client validation, read-only email, loading/error states, and role callback persistence.

Non-responsibilities:

- It does not fetch role data.
- It does not own routes or auth stores.
- It does not choose role navigation.
- It does not update email/password.
- It must not grow fake account settings or role labels beneath the brand.

## Brand Asset Architecture

- `src/assets/logo.png` is the canonical checked-in Mutex mark. It is a 1024×1024 RGBA PNG supplied by the user.
- `src/components/BrandLogo.tsx` is the single React rendering boundary for that image. It imports the Vite-managed asset, supplies decorative empty alternative text when adjacent to the visible `mutex` wordmark, disables dragging, and applies `.mutex-brand-logo`.
- `.mutex-brand-logo` and every product-mark wrapper provide a white backing. This preserves the PNG's intended white-and-orange appearance on charcoal, purple, IDE-dark, and light surfaces instead of letting an orange parent fill transparent pixels.
- Active product-brand locations use `BrandLogo`: landing header/footer, public login, tenant onboarding/invalid-link state, admin login, shared authenticated workspace shell, and the candidate IDE top bar.
- Feature icons such as Problems, project details, editor tools, and the “VS Code Editor” feature continue using Lucide icons; a feature `Code2` icon is not the product logo.
- `scripts/generate-favicon.mjs` reads the exact canonical PNG, validates its PNG signature, uses macOS `sips` to composite transparency onto white and resize it, then packages PNG payloads into a standards-compatible multi-size ICO. It does not modify `src/assets/logo.png`.
- The generated public set is `mutex-favicon-16x16.png`, `mutex-favicon-32x32.png`, `favicon.ico`, `apple-touch-icon.png`, `icon-192x192.png`, and `icon-512x512.png`; `site.webmanifest` references the 192px and 512px files.
- `index.html` exposes only the versioned 32px PNG as the browser-tab favicon. Removing the 16px and ICO `<link>` declarations prevents route/tab-specific browser selection among multiple cached candidates.
- `src/components/BrowserIdentity.tsx` removes any runtime `icon`/`shortcut icon` links and appends exactly one versioned 32px PNG once at document mount. Static and runtime declarations use the identical `/mutex-favicon-32x32.png?v=mutex-logo-20260724-4` URL; route names are never appended because separate `-admin`/`-recruiter` cache keys previously allowed tabs to diverge.
- Browser metadata uses the title `Mutex — Real-world coding, proven talent` and application name `Mutex`, while the visible wordmark intentionally remains lowercase `mutex` as part of the established identity.
- The optimized build contains the single shared versioned static declaration and the one-time runtime normalizer; the copied `dist/mutex-favicon-32x32.png` is byte-identical to the generated public asset. Target-browser visual confirmation remains a user-side acceptance check.

## State Ownership

### TanStack React Query

- One application-level client.
- Used by candidate session queries/mutations and other server-state surfaces.
- Defaults: no refetch on window focus; one retry.
- New server-state features should prefer query keys and invalidation instead of copying cached server data into global Zustand state without reason.

### `authStore.ts`

- Persistent key: `mutex-auth`.
- Direct token mirror: `mutex_token`.
- State: `user`, `token`, `expiresAt`, `isAuthenticated`.
- Actions: `setAuth`, `updateUser`, `logout`.
- Persists only identity/token/expiry/authenticated fields.
- Recruiter and tenant-admin sessions use the lesser of the JWT expiry and a 30-day client maximum. Candidate sessions use the lesser of JWT expiry and 24 hours; assessment access still expires at its separate server deadline.
- Rehydration migrates legacy persisted state by deriving expiry from the JWT, rejects/removes expired state, and synchronizes the direct token key used by fetch/WebSocket paths.

### `adminAuthStore.ts`

- Persistent key: `mutex-admin-auth`.
- State: `admin`, `token`, `expiresAt`, `isAuthenticated`.
- Actions: `setAdminAuth`, `updateAdminProfile`, `adminLogout`.
- Admin persistence enforces the lesser of JWT expiry and the 30-day client maximum and removes expired legacy/current state during rehydration.
- Kept separate so admin JWT state is not mixed with candidate/recruiter/tenant JWT state.

### `editorStore.ts`

- Non-persistent IDE state: current file, open files, project-file cache, flat file tree, dirty flag.
- Supports opening/closing files and updating current/project file content.

### `timerStore.ts`

- Non-persistent elapsed seconds, running flag, and interval ID.
- Owns start/pause/reset/set/tick behavior.
- Page code is responsible for backend timer synchronization.

### `recruiterResourcesStore.ts`

- Persistent key: `mutex-recruiter-resource-libraries`.
- State is keyed first by recruiter user ID, then stores `skills`, `mcpTools`, and `assignments`.
- Resource shape: generated `id`, trimmed `name`, trimmed `description`, and ISO `createdAt`.
- Assignment shape: `assignments[projectId] = { skillIds, mcpToolIds }`.
- Actions: `addResource`, `removeResource`, and `toggleProjectResource`.
- New resources are catalog-wide but never assigned automatically. Project IDs isolate selection, so toggling Project A cannot mutate Project B.
- Removal filters the deleted resource ID out of every project assignment while preserving unrelated skills, tools, and project records.
- The persisted value contains metadata and IDs only—never API keys, MCP JSON/environment values, discovered schemas, skill ZIPs, browser `File` objects, or backend storage keys.
- No backend resource-library endpoint exists in the preserved contract. The library is browser/device-local, disappears when site data is cleared, and does not synchronize to another browser or device.

### Page-local state

- Forms, modal visibility, active dashboard tabs, loading flags, selected candidates/recordings, and temporary editor settings remain local unless cross-page persistence is genuinely required.

## API Client Architecture

### Main client: `services/api.ts`

- Base URL: `VITE_API_BASE_URL`, fallback `http://localhost:8080`.
- JSON content type and 30-second timeout.
- Reads the hydrated Zustand session, verifies `isAuthenticated`, token presence, and future `expiresAt`, mirrors the valid token to `mutex_token`, and removes the direct key when invalid.
- Adds `Authorization: Bearer <token>` only for an active session.
- On `401`, clears ordinary auth and redirects away from protected pages to `/login` (admin paths redirect to admin login, though admin normally uses its own client).

### Admin client: `services/adminAuthService.ts`

- Base URL is currently hardcoded to `http://localhost:8080`.
- Reads the hydrated isolated admin store and attaches the token only while its expiry is active.
- On `401`, calls the actual admin-store logout action and redirects to `/admin/login`.
- This hardcoded origin is known debt; do not copy it into new services.

### Service boundaries

- `authService`: recruiter/tenant login, candidate invitation OTP auth, and display-name update.
- `projectService`: invite-authorized candidate project-session APIs.
- `recruiterService`: owned projects, ZIP/files/tests, candidate sharing/access, recordings, LLM settings, live provider-model discovery, MCP tool discovery, and skills ZIP upload. Provider keys and MCP discovery are sent only to authenticated backend endpoints.
- `tenantAdminService`: own profile, recruiters, public onboarding.
- `adminService`: tenant-admin and platform-admin administration only.
- `aiService`: AI chat/history/streaming/settings client methods.
- `interviewChatService`: candidate/recruiter chat persistence.

## Frontend API Inventory

### Authentication/profile

- `POST /api/auth/login/recruiter`
- `POST /api/auth/login/tenant-admin`
- `POST /api/auth/send-candidate-otp`
- `POST /api/auth/login/candidate`
- `PUT /api/auth/me`
- `GET/PUT /api/tenant-admin/me`
- `POST /api/tenant-admin/public/onboard`
- `POST /api/admin/auth/login`
- Admin user CRUD under `/api/admin/auth/users`.

### Candidate session

- Session create/list/detail/content/tree/download/submit/timer is under `/api/candidate/projects`.
- Session creation requires a verified active recruiter invitation; there is no public template list or empty-session contract.
- Test execution also exists under backend `/api/execution/projects/{projectId}/run`.

### Recruiter

- Project CRUD and generation under `/api/recruiter/projects`.
- ZIP upload, tree/content, file update/delete, test cases.
- Candidate share/access/revoke.
- Candidate-specific LLM settings.
- Recording metadata/upload/view/completion and candidate recording lists.
- Provider-model fetch for OpenAI, OpenRouter, Anthropic, and Google Gemini. OpenRouter results use the provider's live model IDs and backend-derived token-limit metadata. Provider-key rejection is returned as a settings error rather than local 401, preserving the active recruiter session.
- The reusable skill/MCP metadata libraries add no endpoint and no project request field. They use the frontend persistence contract above so all existing backend routes and DTOs remain unchanged.

### Admin

- Tenant-admin administration and logo upload.
- Admin-user administration.
- No recruiter-administration contract. Tenant admins use `/api/tenant-admin/recruiters`; recruiters own candidate invitation.

### AI/chat/live

- AI chat/history/index under `/api/chat/{projectId}`.
- Interview chat under `/api/interview/chat`.
- Terminal approval/notifications under `/api/terminal`.
- Preview proxy under `/api/preview`.

## Current Frontend/Backend Contract Drift

These are known facts, not approved patterns:

- `authService.signupRecruiter()` targets `/api/auth/signup/recruiter`, but the current backend `AuthController` has no matching mapping.
- `aiService.streamMessage()` performs `GET /api/chat/{projectId}/stream`, while the backend streams from `POST /api/chat/{projectId}/message`.
- `aiService.sendMessage()` types the response as one `ChatMessage`, while the backend message route produces an SSE stream.
- `aiService` uses `/api/projects/{projectId}/llm-settings`; the current backend exposes candidate LLM settings under recruiter project routes instead.
- `recruiterService.uploadProject()` targets `/api/recruiter/projects/upload`; the backend only exposes create and `/{projectId}/upload`.
- `recruiterService.archiveProject()` and `getShareLink()` target routes not currently mapped by the backend.
- Frontend saves candidate LLM settings with `PUT`; the backend route currently uses `POST`.
- `ProjectSettings` opens the recruiter terminal-notification stream with native `EventSource`. Native `EventSource` cannot attach the Bearer `Authorization` header, while the backend stream is recruiter-protected; this flow needs a coordinated cookie, short-lived stream ticket, or Fetch-stream design.
- Do not “fix” one side casually. Contract changes require coordinated frontend/backend implementation and verification.

## Authentication and Identity Flows

### Recruiter/tenant login

1. Recruiter is the default login role; tenant admin is selected by the direct role query.
2. Credentials are sent to the role-specific auth endpoint.
3. `LoginResponse` is converted into frontend user identity.
4. `authStore.setAuth` persists user/JWT/expiry and mirrors `mutex_token`.
5. Browser replaces the login history entry with the role dashboard.
6. Reload, direct revisit, public-root navigation, and browser Back reuse the valid saved session instead of asking for credentials again.

### Candidate interview

1. Candidate opens `/interview/:projectId`.
2. Candidate OTP is sent for that project.
3. Candidate verifies OTP and receives a `CANDIDATE` JWT.
4. The server creates or resumes only the session associated with that invitation start.
5. Candidate enters `/candidate/project/:id`; the remaining-time clock is initialized from the backend response.

### Tenant onboarding

1. Admin-created tenant receives tokenized email link.
2. Onboarding page reads `token` query parameter.
3. User sets and confirms an 8+ character password.
4. Backend activates/verifies tenant; browser redirects to tenant login.

### Profile editing

- Recruiter: `authService.updateProfile` → `PUT /api/auth/me` → `authStore.updateUser`.
- Tenant admin: `tenantAdminService.updateProfile` → `PUT /api/tenant-admin/me` → local profile + auth-store refresh.
- Platform admin: existing admin update endpoint → `adminAuthStore.updateAdminProfile`.
- Compact profile editing changes display name only; email is read-only.

## Real-Time and Browser-Native Integrations

### Terminal

- `Terminal.tsx`/`useWebSocket` connect to `/ws/terminal/{sessionId}` and append `?token=<JWT>`.
- xterm.js renders output and sends keyboard input.
- Reconnect delay in generic hook is 3 seconds.
- Preview iframe uses `/api/preview/{sessionId}/{port}/`.
- The audited backend does not currently parse/authenticate the WebSocket query token or fully enforce terminal/preview ownership. The presence of the query parameter is therefore not a security guarantee.

### Screen capture/recording

- `useScreenCapture` requests browser display media, records/uploads chunks, and opens screen signaling WebSocket.
- Signaling path includes project/candidate identity and sender/receiver role.
- `ScreenRecordingModal` handles recruiter viewing/signaling behavior.

### Recruiter notifications and chat

- `ProjectSettings` uses `EventSource` for terminal command notification stream.
- That EventSource currently has no browser-compatible way to provide the backend's required Bearer header; treat notifications as contract debt until both services adopt an authenticated stream design.
- `RecruiterChatPanel` polls saved interview chat and posts messages.
- Command approval posts to `/api/terminal/{sessionId}/approve-command`.

### AI streaming

- There are both Axios and manual Fetch implementations; current endpoint drift must be resolved before treating AI streaming as stable.

## Type Contract

`src/types/index.ts` contains:

- Role identities: `CandidateUser`, `RecruiterUser`, `TenantAdminUser`, union `User`.
- Recruiter project and candidate-session/file types. Candidate sessions expose `expiresAt` and server-calculated `remainingSeconds`.
- LLM provider/options/settings types, including `openrouter`, capabilities, and configured max-token metadata.
- Project access and execution-result types.
- API/auth/OTP response types.

- Keep client types aligned with actual wrapped/unwrapped backend responses.
- Avoid `any`; existing `any` occurrences are debt, not permission for new untyped payloads.

## Styling Load Architecture

- `main.tsx` imports `index.css`.
- `index.css` imports `components.css`, then Tailwind base/components/utilities.
- `components.css` contains shared `@layer components` primitives and extensive non-layer feature CSS.
- `App.css` exists but the primary style contract is `components.css` plus feature CSS such as `CandidateChat.css`.
- Full visual rules, exact colors, geometry, and responsive constraints are in `anchor.md/Design.md` and must be read before UI work.

## Static Assets

- `src/assets/logo.png` is bundled for React use and is the sole source for the generated favicon/touch/install icon set.
- Browser icon outputs and `site.webmanifest` live under `public/` so Vite copies them unchanged to the production root.
- `public/icons.svg` remains a directly served sprite/resource where current code requires it.
- Audited unused assets `public/favicon.svg`, `public/test-explorer.html`, `src/assets/hero.png`, `src/assets/react.svg`, and `src/assets/vite.svg` were removed. They had no runtime imports, routes, or HTML references; `test-explorer.html` was only a standalone CSS debug artifact.
- Do not restore the deleted Vite favicon or starter assets. Any future cleanup must repeat reference search and build verification before deletion.
- Tenant logos are backend-served assets; do not expose local filesystem paths in UI code.

## Verification Baseline

- `npm run build` passes after recruiter resource management; optimized JavaScript is approximately 920 kB before gzip and retains Vite's chunk-size advisory.
- Focused ESLint for `App.tsx`, `ResourceLibrary.tsx`, and `recruiterResourcesStore.ts` passes with zero errors/warnings.
- Full `npm run lint` was run on 2026-07-24 and reports the existing repository debt: 69 errors and 9 warnings in older large components/hooks, including `Dashboard.tsx` and `ProjectSettings.tsx`.
- `verify-recruiter-ui.mjs` passes against the production preview at 1440×1000 and 390×844. It verifies sidebar order/navigation, both library routes, add behavior, two-project assignment isolation, selected counts, confirmation/cascade removal, mobile sidebar/tab scrolling, one-column mobile resource layouts, and absence of document horizontal overflow.
- The rendered recruiter shell uses Vite's bundled `/assets/logo-*.png` from `src/assets/logo.png` at natural 1024×1024 with a white wrapper. The document independently exposes exactly one `/mutex-favicon-32x32.png?v=mutex-logo-20260724-4` link.
- Source/bundle logo hashes match, and public/bundle 32px favicon hashes match; the in-app logo URL contains no favicon derivative.
- The running Vite server on `5173` returned the current Mutex HTML/title/icon declarations, while the managed-service backend on `8080` returned `200 UP`.
- The active generated 32px favicon matches its optimized-build copy byte-for-byte.
- Optimized output contains one static favicon candidate and the shared-URL `BrowserIdentity` normalizer with no route suffix; target-browser visual confirmation is still required before claiming the visible cache has refreshed.
- Vite currently reports a large JavaScript chunk advisory; latest bundle was approximately 942 kB before gzip.
- Focused ESLint on `WorkspaceShell.tsx` passes.
- Full-repository lint is not green; do not claim otherwise until a dedicated lint-remediation task resolves the measured baseline.
- `git diff --check` must pass before commit.

## Known Architectural Debt

- Admin API base URL is hardcoded.
- Non-admin routes are not consistently wrapped by `ProtectedRoute`.
- Multiple frontend/backend endpoint mismatches are listed above.
- Several page files are large and combine data loading, local state, forms, and rendering.
- Existing inline styles conflict with the preferred reusable-CSS rule.
- No route-level code splitting; bundle advisory remains.
- No automated frontend tests.
- Notification/Premium/Discuss/Contest controls include incomplete or placeholder behavior.
- Some deep-dive files under `docs/` are stale; anchors and actual code take precedence.
- Recruiter resource libraries and project assignments remain browser-local metadata until a future coordinated backend persistence contract exists.

## Change Routing Guide

| Change type | Start with | Also inspect |
|---|---|---|
| Route/guard | `App.tsx` | protected-route components, auth stores, backend security |
| Dashboard layout | `WorkspaceShell.tsx` | `components.css`, all four dashboard callers, `Design.md` |
| Login/session | auth/admin services + stores | login pages, Axios interceptors, backend auth controller/security |
| Candidate IDE | `EditorPage.tsx` | invitation session, editor/timer stores, project/AI services, terminal/screen hooks |
| Recruiter project | `ProjectSettings.tsx` | recruiter service and backend recruiter controller |
| Recruiter resource library | `ResourceLibrary.tsx`, `recruiterResourcesStore.ts` | dashboard navigation, project Resources tab, CSS, local persistence limitation |
| Tenant management | tenant page/service | backend tenant controller and tenant ownership checks |
| Admin management | admin pages/services/store | backend admin controllers/security |
| REST contract | relevant service | backend controller/DTO/envelope and response unwrapping |
| WebSocket/SSE | relevant hook/page | backend handler/controller/CORS/security |
| Theme/style | `Design.md` + `components.css` | source component and responsive states |

## Documentation Maintenance

- After every task, update `Memory.md` current progress/next steps/known issues.
- Update this file when routes, packages, services, state ownership, runtime topology, or contracts change.
- Update `Design.md` when any visual token/layout/component behavior changes.
- Update `PRD.md`, `Phases.md`, and `Rules.md` when product scope, roadmap status, or guardrails change.
- Update every affected deep-dive file under `docs/` in the same task; create a focused deep dive when a durable subsystem has no appropriate document.
- Never write tokens, credentials, `.env` values, personal user data, or private URLs into anchors.

## Last Updated

2026-07-24
