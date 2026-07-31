# Mutex Web Service Architecture

> **Purpose:** This file is the authoritative map of the frontend codebase. Read it completely before changing routes, state, services, authentication, real-time behavior, or shared layout. Confirm claims against code when making a change and update this file in the same task if architecture changes.

## Service Identity

- Repository: `mutex-web-service`.
- Product responsibility: browser client for the Mutex invite-only technical-interview platform.
- Active branch: `main`.
- Application type: single-page React application built by Vite.
- Primary local URL: Vite's default `http://localhost:5173`.
- Standard backend URL: `http://localhost:8080`.
- The frontend runs locally; it does not own Redis, MongoDB, object storage, or
  Docker infrastructure.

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
| `npm run lint` | Run ESLint across the repository | Required for repository-wide TypeScript/React hygiene; current baseline is clean |
| `npm run preview` | Serve the production bundle locally | Production-bundle inspection |
| `node scripts/generate-favicon.mjs` | Regenerate browser/install icons from `src/assets/logo.png` | Run when the canonical logo changes |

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
  ├── Cloudflare R2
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
- Backend `./run.sh` starts only the local JVM and connects to managed
  Atlas/Aiven/R2 services; it does not start dependency-service containers.
- Backend managed-service credentials belong only to the backend's ignored
  `.env`. The frontend must never copy, expose, or own them.
- If port `8080` is occupied, identify and stop only a confirmed stale Mutex backend. Do not move the backend port casually.
- Never add infrastructure startup to this repository.

## Application Bootstrap

`src/main.tsx`:

- Imports `src/index.css`.
- Mounts `<App />` into `#root`.
- Wraps the app in React `StrictMode`.

`index.html`:

- Sets the browser/document title to `Mutex — Real-world coding, proven talent` and installed-web-app name to `Mutex`.
- Declares one primary `/src/assets/mutex-favicon-32x32.png` favicon source, plus `/apple-touch-icon.png` and `/site.webmanifest`. Vite rewrites the tab icon to a content-fingerprinted path in production.
- Does not expose the public 16px/32px or ICO compatibility files as competing head candidates.
- Carries the Mutex product description and keeps browser theme color aligned with primary Mutex orange `#f97316`.

`src/App.tsx`:

- Creates one `QueryClient` with `refetchOnWindowFocus: false` and query retry count `1`.
- Wraps routing in `QueryClientProvider` and `BrowserRouter`.
- Mounts `BrowserIdentity` inside `BrowserRouter`; it keeps one generated favicon candidate, reapplies identity after route changes, and revision-refreshes only `/login`.
- Applies a global light gray page background/dark text wrapper.
- Mounts one top-center `Toaster`.
- Declares every browser route directly; there is no nested route module or lazy route loading.

## Route Registry and Current Protection

| Route | Page | Intended audience | Current frontend guard |
|---|---|---|---|
| `/` on apex | `LandingPage` | Public | Marketing/demo/contact only; there is no sign-in action |
| `/` on tenant subdomain | redirect | Tenant accounts | Redirects to `/login` or the valid session's role home |
| `/login?role=recruiter` on tenant subdomain | `Login` | Recruiters | Loads public tenant branding and redirects a valid saved account session home |
| `/login?role=tenant-admin` on tenant subdomain | `Login` | Tenant admins | Loads public tenant branding and redirects a valid saved account session home |
| `/candidate/project/:id` | `EditorPage` | Candidate session owner | `AccountProtectedRoute` requires `CANDIDATE`; backend also enforces invitation/session ownership and deadline |
| `/interview/:invitationToken` | `InterviewEntry` | Invited candidate | Public opaque-token entry followed by OTP/session auth; no candidate email input |
| `/interview/completed` | `CandidateCompletion` | Candidate who explicitly finished | Public tenant-branded thank-you state; no candidate token is required or retained |
| `/recruiter` | `RecruiterDashboard` | Recruiters | `AccountProtectedRoute` requires `RECRUITER` |
| `/recruiter/skills` | `ResourceLibrary type="skill"` | Recruiters | `AccountProtectedRoute` requires `RECRUITER` |
| `/recruiter/mcp-tools` | `ResourceLibrary type="mcpTool"` | Recruiters | `AccountProtectedRoute` requires `RECRUITER` |
| `/recruiter/projects/:id/settings` | `ProjectSettings` | Recruiters | `AccountProtectedRoute` requires `RECRUITER` |
| `/tenant-admin` | `TenantAdminDashboard` | Tenant admins | `AccountProtectedRoute` requires `TENANT_ADMIN` |
| `/tenant-admin/onboard?token=...` | `TenantAdminOnboarding` | Invited tenant admin | Public token flow |
| `/access-unavailable` | `TenantAccessUnavailable` | Deactivated tenant identity | Safe terminal state after authoritative tenant revocation; ordinary auth is already cleared |
| `/admin/login` | `AdminLogin` | Platform admins | `AdminPublicOnlyRoute` redirects a valid saved admin session to `/admin` |
| `/admin` | `AdminDashboard` | Platform admins | Wrapped by `AdminProtectedRoute` |
| `*` | Redirect | Any unknown path | Redirects to `/` |

### Routing rules

- `SessionLifecycle` schedules local account/admin cleanup at `expiresAt`; its timeout is chunked safely because 30 days exceeds the browser's maximum single timeout. For ordinary authenticated roles it also validates `GET /api/auth/session` initially, every 20 seconds, and on focus.
- Successful recruiter, tenant-admin, admin, and candidate login navigation uses history replacement. Browser Back therefore cannot reveal the just-completed login form.
- The apex root is public marketing and apex `/login` returns there. Tenant
  login exists only on a recognized root-domain subdomain. `tenantHost.ts`
  performs presentation routing only; the backend independently resolves
  Origin/Host and enforces the tenant boundary.
- Frontend guards remain UX controls; backend authorization is mandatory regardless of client guards.
- Do not add menu links to routes that are not registered and implemented.

## Source Directory Map

```text
src/
├── assets/
│   └── logo.png                 canonical Mutex product mark and favicon source
├── components/
│   ├── AuthRoutes.tsx           account/admin route guards, public redirects, expiry lifecycle
│   ├── BrowserIdentity.tsx      title/favicon normalizer with login-only cache refresh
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
│   ├── candidate/editor/         IDE plus Submit and Finish Test dialogs
│   ├── candidate/                InterviewEntry and CandidateCompletion
│   ├── recruiter/                 dashboard, ResourceLibrary, ProjectSettings, recruiter chat
│   │   ├── McpToolEditor.tsx      stdio registration, encrypted backend connection, multi-tool selection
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
├── utils/
│   ├── llmCredentialDrafts.ts
│   ├── candidateCompletion.ts   sanitized same-tab completion branding
│   ├── session.ts
│   └── skillArchive.ts           validates/parses recruiter skill ZIPs in-browser
├── types/index.ts
├── App.tsx
├── components.css
├── index.css
└── main.tsx

public/
├── mutex-favicon-16x16.png   generated browser compatibility favicon
├── mutex-favicon-32x32.png   generated browser compatibility favicon
├── favicon.ico               generated multi-size compatibility icon
├── apple-touch-icon.png      generated 180×180 touch icon
├── icon-192x192.png          generated installed-app icon
├── icon-512x512.png          generated installed-app icon
└── site.webmanifest          Mutex installed-web-app metadata

scripts/
└── generate-favicon.mjs      deterministic browser/install icon generator
```

## Role Module Architecture

### Public/auth module

- `LandingPage`: apex marketing/demo/contact surface with no login entry.
- `Login`: tenant-host-only recruiter credential flow by default and
  tenant-admin flow through the direct role query. It loads company/logo/theme
  from `GET /api/public/tenant-context`, stores returned JWT/user identity in
  `authStore`, and redirects by role. At 768px and below the desktop story
  panel is hidden, so the form column renders the same resolved organization
  logo/name through `.login-mobile-brand`. Recruiter/tenant-admin and isolated
  admin password visibility buttons remain labelled, keyboard focusable, and
  touch safe.
- Candidates have no public signup or password login; they enter only through the recruiter-provided opaque invitation link and token-mapped email OTP.
- `TenantAdminOnboarding`: reads onboarding JWT from query string, validates password/confirmation in the browser, calls public onboarding API, then redirects to tenant-admin login.
- `AdminLogin`: separate admin credentials, service client, store, and redirect.

### Candidate module

- `InterviewEntry`: Start test, token-scoped OTP verification, tenant-branded
  invitation presentation, and interview start flow; it never accepts
  candidate email or tenant identity from the browser.
- `EditorPage`: coordinator for the invite-scoped project session, file tree/editor, instructions, AI, terminal, preview, server-derived remaining-time display, repeatable test submission, explicit test completion, screen capture, and recruiter chat.
- `FileExplorer`, `CodeEditor`, `AiChat`, `Terminal`, `Timer`, `SubmitModal`, and `FinishTestModal` isolate IDE sub-features; `EditorPage` renders the README tab directly.
- `CandidateCompletion` is the public, non-login destination after an explicit
  Finish Test. It restores only sanitized tenant company/logo/theme data from
  same-tab session storage so refresh preserves the thank-you presentation
  after candidate authentication has been cleared.
- Candidate editor files live under `src/pages/candidate`; there is no learner catalog, empty-project creation, or general candidate dashboard.

### Recruiter module

- `RecruiterDashboard`: loads owned projects, shows project statistics/table, navigates to project settings, deletes projects with confirmation, edits profile, signs out.
- `ProjectSettings` reads `Project.indexingStatus`, `Project.indexedChunkCount`, and runtime mapping state. Archive upload and file update/deletion each start a full MongoDB project-embedding replacement. One sticky tenant-themed setup bar names the challenge and persists across source-required, background embedding/indexing, final-Save-required, Docker-building, and failed states; it disappears only when the index is usable and an archived challenge has READY plus `currentImageId`. A 1.5-second `GET /api/recruiter/projects/{projectId}` polling loop merges only preparation fields, enables activation on usable `COMPLETED` without removing the setup bar while runtime is stale, stops on `FAILED`, and never replaces unsaved form fields. Only final-Save runtime `BUILDING` uses the inert page blocker. Candidate Enter/`+` never starts preparation; the input and submit control remain disabled until the complete setup is ready.
- The Candidates tab has no browser-only queue and no bulk Invite All action. Submitting the email field with Enter or `+` sends exactly one normalized email to `POST /api/recruiter/projects/{projectId}/share`, upserts the returned persistent access row immediately, and reloads the owner-scoped access list on page load and tab entry. While open, it polls every ten seconds. The server response owns `SENDING`, `INVITED`, `JOINED`, `COMPLETED`, `EXPIRED`, `DELIVERY_FAILED`, and `REVOKED` status plus `completedAt`. Explicit Finish Test and the timer-zero completion path render `Completed`; ordinary test submissions keep the session active, and abandoned/offline elapsed sessions render `Expired`. A list-load failure is rendered as an error with Retry rather than a false empty state.
- Recruiter navigation is ordered `Projects` → `Manage Skills` → `Manage MCP Tools`. The latter routes open recruiter-wide libraries implemented by `ResourceLibrary`.
- `ResourceLibrary` supports add, edit, case-insensitive search, skill usage counts, duplicate skill-name/slug prevention, and confirmation-backed removal. MCP cards are hydrated from the recruiter-owned backend registry, grouped by stable server ID, and may contain identical tool names on different servers.
- `McpToolEditor` replaces the old free-form MCP name/description form. It models the server connection separately from the tools returned by that server: a recruiter configures the current backend-supported stdio process, tests it through authenticated discovery, selects one or more exact returned tools, and registers the complete connection once. Every selected server-supplied tool is returned as safe metadata tied to the same stable backend server ID; there is no secondary metadata-review step.
- The editor fixes transport to `stdio` without rendering a redundant read-only field because the preserved backend `McpService` accepts only `transport: "stdio"` and allowlists `node`, `npx`, `python`, and `python3`. It sends command arguments as an exact JSON array rather than accepting shell syntax. Streamable HTTP is an MCP-standard transport but is not exposed until the backend has a compatible connection/authentication contract.
- Environment values live in React state only while initially entered or replaced. They are masked by default, revealable by explicit eye control, sent to authenticated discovery/registration, encrypted by the backend, and never returned or browser-persisted. Safe registry responses retain environment-variable names only. Edit mode renders blank password inputs, but unchanged server configuration can be rediscovered and saved through the server ID without re-entering values.
- Adding a skill starts with a ZIP upload. `skillArchive.ts` uses the existing JSZip dependency, requires a readable archive of at most 10 MB/250 files with `SKILL.md`, ignores macOS metadata, parses simple YAML `name`/`description` frontmatter and the Markdown body, derives a normalized lowercase slug, makes the initial display name equal to that slug, and lists all package paths relative to the skill root.
- The populated slug, display name, description, `SKILL.md` instructions, and file paths remain editable before save. Editing an existing skill can replace its ZIP or update populated fields while keeping the stable resource ID, so project assignments are not disturbed.
- `recruiterResourcesStore.ts` partitions libraries by authenticated recruiter ID. Entries become available to every project in that browser but start unselected everywhere; assignments are independently keyed by stable project ID.
- Project Settings has no separate `Skills & MCP` tab. Recruiter-wide Skills
  and MCP catalogs live in the left sidebar; challenge-level AI Settings owns
  the saved skills archive and registered MCP server/tool allowlist used by
  candidate AI.
- The browser library retains the parsed skill package descriptor, not raw ZIP bytes or a browser `File`. MCP registry data is backend-owned. AI Settings selects a registered `mcpServerId` and exact `allowedTools`; candidate runtime resolves the encrypted server connection and enforces the executable intersection.
- Dashboard New Challenge first calls `POST /api/recruiter/projects/draft`
  and opens the returned `/recruiter/projects/{id}/settings` route. A
  persisted draft therefore exists before the wizard renders and remains
  reopenable after refresh, navigation, or later request failure.
- `ProjectSettings`: multi-section project configuration, code ZIP/file editing, tests, candidate access/invitations, recording review, submission results, LLM settings, command notifications, and project persistence. Its Results tab maps each candidate email to the latest test-cases-passed/total result and elapsed time from invitation start to that latest submission. While the persisted project remains `DRAFT`, it debounces edits for 900 ms, serializes server updates, reports saving/saved/retry state, and retains the scoped browser reload draft as a fallback for edits newer than the last acknowledged server write. Its AI tab persists provider/model, separate candidate input/output allowances, exactly one capability mode, an optional recruiter system prompt, `mcpServerId`, selected tool names, and an optional uploaded skills key in project `llmOptions`.
- `LlmConfigModal` maintains one independent draft per provider, scoped to the current project. `llmCredentialDrafts.ts` stores safe fields in `sessionStorage`, so provider switching and same-tab refresh restore API key/secret/endpoint, model, the exclusive mode, both token allowances, system prompt, registered MCP server ID, selected tool names, and existing skills key; raw MCP connection JSON/environment values, model/tool catalogs, and unsaved browser `File` objects are not persisted. `llmCapabilities.ts` converts absent/unknown legacy mode state to `["text"]` and any legacy state containing `action` to `["action"]`. Automatic model discovery trims the key, debounces for 800 ms, cancels stale responses, and exposes inline failure. `authStore` clears all drafts on logout or rejected/expired rehydration.
- Text Generation is chat-only. Selecting Action Model immediately opens `McpToolSelectionModal`, which fetches and groups the current recruiter's backend-registered servers by stable ID and label. Clicking a server shows its exact registered tools; the recruiter explicitly allowlists one or more tools without entering environment values again. The project option stores `mcpServerId` plus `allowedTools`, while the AI form exposes a compact server/tool summary and Change tools action. The backend remains authoritative over encrypted connection data and the executable allowlist.
- Skills ZIP upload uses authenticated `POST /api/recruiter/projects/{projectId}/skills/upload`; the challenge must already exist because the upload is owner-scoped by project ID.
- `RecruiterChatPanel`: polling-based candidate chat history and terminal command approval action.

### Tenant-admin module

- `TenantAdminDashboard`: loads tenant profile and tenant-scoped recruiters in
  parallel, passes `companyName`, the validated
  `/api/public/logos/{filename}` URL, and allowlisted `themeColor` semantic
  tokens into the shared shell, creates/removes recruiter accounts, edits own
  display name, and signs out.
- Recruiter deletion is a confirmation-backed backend soft delete.
- `TenantAdminOnboarding`: public invite-token password setup.

### Platform-admin module

- `AdminDashboard`: shell-based tabs for platform admins, tenants, and
  tenant-admin accounts. It preloads all three lists together on initial mount
  so sidebar badges and summary counts are correct before any tab is selected.
- Admin tab lists/adds/edits/removes platform admins.
- Tenants tab lists/searches/filters `tenant_settings` records, creates
  organizations, edits the unique DNS-label subdomain plus shared
  company/logo/theme, and owns whole-tenant
  activation/deactivation. Edit mode displays the stored logo and offers
  replacement.
- Tenant-admin tab lists/adds/edits tenant administrators. Individual admin
  name, email, and phone are required; create mode uses a searchable existing
  tenant selector. Edit mode keeps the tenant assignment read-only and directs
  organization changes to the Tenants tab.
- Each tenant-admin row renders tenant activation state but not the shared
  `numberOfAdmins` value. That backend count is retained only for the
  only-admin removal label/confirmation. Tenant-row actions edit the
  organization or activate/deactivate it through
  `/api/admin/tenants/{tenantId}/status`; administrator-row actions edit or
  soft-remove the account through `/api/admin/tenant-admins/{id}`. The last-admin
  confirmation explains that removal deactivates the tenant. A newly created
  tenant stays pending through password onboarding and activates on its first
  successful tenant-admin login.
- Recruiter management is intentionally absent from the platform-admin dashboard and service; it lives only in `TenantAdminDashboard`.
- Platform admins do not create or publish coding challenges; projects are recruiter-owned.
- Admin auth is isolated from ordinary auth state.

## Shared Workspace Shell

`WorkspaceShell.tsx` is the only standard authenticated dashboard shell.

Inputs:

- Context: `eyebrow`, `title`.
- Identity: `userName`, `userDetail`, `initials`, `profileLabel`.
- Optional organization branding: `brandName`, `brandLogoUrl`, `themeColor`; absent values retain the canonical Mutex shell.
- Navigation: sections/items with Lucide icon, active state, badge, click handler.
- Actions: `onBrandClick`, `onLogout`, `onUpdateProfile`, optional
  `organizationSettings`, notifications, and `topbarActions`.
- Content: `children`.

Responsibilities:

- Fixed desktop sidebar and responsive mobile drawer/scrim.
- Sticky contextual top bar.
- Default Mutex brand/accent, shared recruiter/tenant-admin organization
  brand/accent override, and role-provided navigation.
- Role callers bind the brand home action to `/recruiter`, `/tenant-admin`, or `/admin`; it never sends an authenticated dashboard user to the public welcome page.
- Sidebar identity and direct logout icon.
- Top-right account menu with identity, role, Edit profile, recruiter
  Organization settings when configured, and Sign out.
- Outside-click and Escape dismissal.
- Shared profile dialog with trimmed client validation, read-only email, loading/error states, and role callback persistence.
- Shared organization dialog with fixed tenant-admin name/email/phone and
  editable tenant company name, logo, and allowlisted theme only.

Non-responsibilities:

- It does not fetch role data.
- It does not own routes or auth stores.
- It does not choose role navigation.
- It does not update email/password.
- It must not grow fake account settings or role labels beneath the brand.

`useRecruiterBranding` loads `GET /api/recruiter/branding`, resolves a safe
public tenant-logo URL, supplies the shared tenant theme to every recruiter
shell, and mirrors the sanitized result into auth state. The client exposes no
recruiter branding write method or Organization settings navigation. The shared
tenant-settings record remains the source of truth and is edited only through
authorized tenant-admin or platform-admin surfaces.

Tenant-admin profile responses compose the individual account with the shared
tenant settings selected by `tenantId`. `PUT /api/tenant-admin/me` updates only
the current account's display name; `PUT /api/tenant-admin/branding` updates
the shared organization record rendered by every admin and recruiter in that
tenant.

## Brand Asset Architecture

- `src/assets/logo.png` is the canonical checked-in Mutex mark. It is a 1024×1024 RGBA PNG supplied by the user.
- `src/components/BrandLogo.tsx` is the single React rendering boundary for that image. It imports the Vite-managed asset, supplies decorative empty alternative text when adjacent to the visible `mutex` wordmark, disables dragging, and applies `.mutex-brand-logo`.
- `.mutex-brand-logo` and every product-mark wrapper provide a white backing. This preserves the PNG's intended white-and-orange appearance on charcoal, purple, IDE-dark, and light surfaces instead of letting an orange parent fill transparent pixels.
- Active product-brand locations use `BrandLogo`: landing header/footer, public login, tenant onboarding/invalid-link state, admin login, shared authenticated workspace shell, and the candidate IDE top bar.
- Feature icons such as Problems, project details, editor tools, and the “VS Code Editor” feature continue using Lucide icons; a feature `Code2` icon is not the product logo.
- `scripts/generate-favicon.mjs` derives all browser/install icons from `src/assets/logo.png`; `src/assets/mutex-favicon-32x32.png` is the active Vite-managed tab source.
- `index.html` exposes only that generated 32px source as the static tab candidate.
- `BrowserIdentity` imports the same asset with `?no-inline`, removes competing runtime links, and reapplies it when `pathname` changes.
- `/login` appends `revision=2026-07-28-login` to the same correct asset to invalidate only the stale login-route browser cache. `/admin/login` and all other routes keep the plain fingerprinted URL.
- Browser metadata uses the title `Mutex — Real-world coding, proven talent` and application name `Mutex`, while the visible wordmark intentionally remains lowercase `mutex` as part of the established identity.
- The optimized build contains one fingerprinted static declaration and the runtime route normalizer. Target-browser visual confirmation remains a user-side acceptance check.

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
- Candidate state additionally carries `candidateProjectId` plus the
  server-resolved tenant ID/company/logo/theme returned by successful
  invitation-token verification. This lets the workspace retain tenant
  presentation across refresh while the project and tenant hints remain
  non-authoritative. `EditorPage` refreshes the authenticated candidate profile
  on mount/window focus and writes current server branding back to persisted
  auth, repairing sessions created before branding fields existed. The opaque
  route token is not persisted in auth state.
- Candidate JWTs are server-scoped to tenant/project/access. Unscoped legacy
  candidate tokens are intentionally rejected and return through the secure
  invitation OTP flow.
- Actions: `setAuth`, `updateUser`, `logout`.
- Persists only identity/token/expiry/authenticated fields.
- Recruiter and tenant-admin sessions use the lesser of the JWT expiry and a 30-day client maximum. Candidate sessions use the lesser of JWT expiry and 24 hours; assessment access still expires at its separate server deadline.
- Rehydration migrates legacy persisted state by deriving expiry from the JWT, rejects/removes expired state, and synchronizes the direct token key used by fetch/WebSocket paths.

`src/utils/tenantAccess.ts` owns the one tenant-revocation client path. Axios
`403` responses with code `TENANT_INACTIVE` and terminal/screen WebSocket close
code `4008` both clear ordinary auth and AI drafts, suppress reconnect, and
hard-redirect to `TenantAccessUnavailable`. The page preserves only sanitized
contact-administrator copy in tab storage.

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

- Persistent key: `mutex-recruiter-resource-libraries`; current persisted schema version: `1`.
- State is keyed first by recruiter user ID, then stores `skills`, cached safe
  MCP metadata, and legacy `assignments`.
- Common resource shape: generated `id`, trimmed `name`, trimmed `description`, ISO `createdAt`, and optional `updatedAt`.
- Skill-only package shape: `skillPackage = { slug, instructions, files, sourceZipName }`. `files` is the editable relative manifest and `instructions` is the editable `SKILL.md` body; raw ZIP/binary contents are not persisted.
- MCP-only safe response shape: `mcpTool = { serverId, serverLabel, transport: "stdio", command, args, environmentVariables, toolName, verifiedAt }`. `serverId` references the encrypted backend registry, `command` is one of the four backend-allowlisted executables, `args` preserves process argument boundaries, `environmentVariables` contains names only, `toolName` is the exact `tools/list` result, and `verifiedAt` records the latest successful discovery.
- Legacy assignment shape: `assignments[projectId] = { skillIds, mcpToolIds }`;
  current Project Settings does not expose or mutate this as execution policy.
- Actions: `addResource`, `updateResource`, `removeResource`, and `toggleProjectResource`.
- New resources are catalog-wide but never attached to a challenge
  automatically. Challenge AI execution is persisted through AI Settings.
- Removal filters the deleted resource ID out of legacy assignments while
  preserving unrelated skills, tools, and project records.
- Version-0 migration retains legacy name/description-only MCP entries so recruiters can edit and verify them, but removes those unverified IDs from all project assignments. Store toggles reject selecting an MCP entry without `mcpTool` metadata while still allowing any stale selected ID to be deselected.
- Browser persistence contains skill descriptors and stable selection IDs only—never API keys, raw MCP connection JSON/environment values, complete discovered catalogs/input schemas, raw skill ZIP bytes, browser `File` objects, supporting-file contents, or backend storage keys. MCP safe metadata is reloaded from the authenticated registry.
- Recruiter project and AI-setting payloads use `projectArchiveKey` and `skillArchiveKey` for Cloudflare R2 references. The frontend has no AWS configuration or provider-specific S3 aliases.
- The skill library remains browser/device-local and disappears when site data
  is cleared. MCP servers use the authenticated recruiter registry and
  synchronize safe metadata without returning encrypted configuration values.

### Page-local state

- Forms, modal visibility, active dashboard tabs, loading flags, selected candidates/recordings, and temporary editor settings remain local unless cross-page persistence is genuinely required.

## API Client Architecture

### Main client: `services/api.ts`

- Base URL: derived as `https://api.<VITE_ROOT_DOMAIN>` for the standard
  production layout, optional `VITE_API_BASE_URL` override, and
  `http://localhost:8080` local fallback.
- JSON content type and 30-second timeout.
- Reads the hydrated Zustand session, verifies `isAuthenticated`, token presence, and future `expiresAt`, mirrors the valid token to `mutex_token`, and removes the direct key when invalid.
- Adds `Authorization: Bearer <token>` only for an active session.
- On `401`, clears ordinary auth and redirects away from protected pages to
  `/login` (admin paths redirect to admin login, though admin normally uses its
  own client). `/interview/completed` is an intentional public exception: an
  in-flight request rejected after Finish Test must not replace the thank-you
  page with an employee login.

### Admin client: `services/adminAuthService.ts`

- Base URL is currently hardcoded to `http://localhost:8080`.
- Reads the hydrated isolated admin store and attaches the token only while its expiry is active.
- On `401`, calls the actual admin-store logout action and redirects to `/admin/login`.
- This hardcoded origin is known debt; do not copy it into new services.

### Service boundaries

- `authService`: recruiter/tenant login, candidate invitation OTP auth, and display-name update.
- `projectService`: invite-authorized candidate project-session APIs.
- `recruiterService`: owned projects, owner-scoped project preparation, ZIP/files/tests, candidate sharing/access, recordings, LLM settings, live provider-model discovery, MCP discovery/registry CRUD, and skills ZIP upload. `discoverMcpTools(mcpConfig)` performs the initial authenticated test; `/api/recruiter/mcp-servers` lists and saves recruiter-owned encrypted registrations, and `/{serverId}/discover` reuses the stored configuration. Provider keys and MCP connection secrets are sent only to authenticated backend endpoints.
- `utils/mcpServers.ts` converts safe backend registry responses into server/tool views, groups by stable server ID, supports legacy connection matching only for migration, and resolves an existing option by `mcpServerId` first. It never invents tools or persists environment values.
- `tenantAdminService`: own profile, recruiters, public onboarding.
- `adminService`: tenant-admin and platform-admin administration only.
- `aiService`: AI chat/history/streaming/settings client methods. Candidate messages use authenticated Fetch `POST /api/chat/{sessionId}/message`, consume the response body as SSE, decode each JSON `{ content }` event without trimming meaningful whitespace, and reject an empty stream instead of treating it as a `ChatMessage`.
- `interviewChatService`: candidate/recruiter chat persistence.

## Frontend API Inventory

### Authentication/profile

- `POST /api/auth/login/recruiter`
- `POST /api/auth/login/tenant-admin`
- `POST /api/auth/candidate-invitations/{invitationToken}/otp`
- `POST /api/auth/candidate-invitations/{invitationToken}/verify?otp=...`
- `PUT /api/auth/me`
- `GET/PUT /api/tenant-admin/me`
- `POST /api/tenant-admin/public/onboard`
- `POST /api/admin/auth/login`
- Admin user CRUD under `/api/admin/auth/users`.

### Candidate session

- Session create/list/detail/content/tree/download/repeatable-submit/finish/timeout/timer is under `/api/candidate/projects`. `submit` records the latest test result without ending the attempt; `finish` is the explicit candidate completion mutation.
- Session creation requires a verified active recruiter invitation; there is no public template list or empty-session contract.
- Test execution also exists under backend `/api/execution/projects/{projectId}/run`.

### Recruiter

- Project CRUD and generation under `/api/recruiter/projects`.
- ZIP upload, tree/content, file update/delete, test cases.
- Candidate share/access/revoke. Share accepts an email array for contract compatibility, while this UI sends one normalized email per action and receives the processed `ProjectAccess[]`.
- Candidate-specific LLM settings.
- Recording metadata/upload/view/completion endpoints. Project Settings uses latest-recording metadata plus authenticated part downloads for its single completed player; legacy candidate-recording list endpoints are not a UI navigation surface.
- Provider-model fetch for OpenAI, OpenRouter, Anthropic, and Google Gemini. OpenRouter results use the provider's live model IDs and backend-derived token-limit metadata. Provider-key rejection is returned as a settings error rather than local 401, preserving the active recruiter session.
- The reusable skill library remains browser-local. MCP adds the authenticated recruiter registry endpoints and the `mcpServerId` project-option field; legacy write-only per-project `mcpConfig` remains readable for migration but is not used by new UI selections.

### Admin

- Tenant-admin administration and logo upload.
- Admin-user administration.
- No recruiter-administration contract. Tenant admins use `/api/tenant-admin/recruiters`; recruiters own candidate invitation.

### AI/chat/live

- AI message POST streaming plus history under `/api/chat/{projectId}`.
- Interview chat under `/api/interview/chat`.
- Terminal approval/notifications under `/api/terminal`.
- Preview proxy under `/api/preview`.

## Current Frontend/Backend Contract Drift

These are known facts, not approved patterns:

- `authService.signupRecruiter()` targets `/api/auth/signup/recruiter`, but the current backend `AuthController` has no matching mapping.
- `aiService` uses `/api/projects/{projectId}/llm-settings`; the current backend exposes candidate LLM settings under recruiter project routes instead.
- `recruiterService.uploadProject()` targets `/api/recruiter/projects/upload`; the backend only exposes create and `/{projectId}/upload`.
- `recruiterService.archiveProject()` and `getShareLink()` target routes not currently mapped by the backend.
- Frontend saves candidate LLM settings with `PUT`; the backend route currently uses `POST`.
- Terminal command approvals are now coordinated through authenticated REST polling and no longer depend on native `EventSource`.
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

1. Candidate opens `/interview/:invitationToken`; the URL contains neither project ID nor email.
2. Candidate clicks `Start test`. The browser sends only the opaque token. The backend hashes it, resolves the active `ProjectAccess` mapping, validates project/deadline state, and sends an OTP to the stored normalized email. HTTP `410 Gone` renders the terminal invalid/revoked/expired-link state before any OTP is generated.
3. Candidate submits only the OTP against the same token. The backend repeats validation before consuming the code, returns a `CANDIDATE` JWT plus the mapped project ID, and never trusts browser-supplied email/project identity.
4. `InterviewEntry` calls `POST /api/candidate/projects` as the single authoritative create/resume operation. If workspace setup fails after the JWT is issued, the page retains authenticated candidate state and retries without reusing the consumed OTP. `CANDIDATE_VERIFICATION_REQUIRED` clears that stale login and returns to `Start test`.
5. Candidate enters `/candidate/project/:id`; the remaining-time clock is initialized from the backend response.
6. Candidate may press Submit repeatedly before the deadline. Each request runs
   the tests and replaces the displayed/latest persisted result without
   closing the editor, terminal, AI, recruiter chat, or screen share.
7. Finish Test opens a confirmation that shows remaining time and requires an
   acknowledgement. Confirmation ends the attempt, clears candidate auth, and
   routes with history replacement to `/interview/completed`, never to a
   recruiter or tenant login.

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
- `Terminal.tsx` owns one guarded WebSocket for the mounted session. `onReady` and preview callbacks are ref-backed, so editor renders do not restart the lifecycle; only `projectId` remounts it. A real close schedules one five-second retry, and unmount clears that timer/socket/subscription.
- xterm.js renders output and sends keyboard input.
- Reconnect delay in generic hook is 3 seconds.
- Preview iframe uses `/api/preview/{sessionId}/{port}/`.
- The backend terminal handler parses and validates the query JWT, requires the `CANDIDATE` role/email to match the active OTP-verified project session, and rejects expired/revoked/mismatched access before container setup. Preview authorization remains separate debt.

### Screen capture/recording

- `useScreenCapture` requests browser display media only from the candidate's explicit Share/Resume action; mounting or refreshing the editor must never automatically open the browser permission chooser. After permission it records/uploads unique capture-scoped chunks every five seconds and opens the screen signaling WebSocket. Recording persistence begins from the candidate workspace and never depends on a recruiter opening the receiver.
- The editor stores a successful-share marker keyed by candidate session only to distinguish initial `Share` from `Resume` wording. A historical marker never substitutes for a live `MediaStream`: full refresh and browser-level capture stop destroy the browser-owned stream, so the IDE is covered by a Resume gate until the candidate explicitly grants the entire screen again. During an uninterrupted page/capture lifecycle the chooser is requested only once.
- Chunk uploads are serialized. Ordinary Submit does not stop or finalize the
  recorder because the candidate may continue working and submit again.
  Explicit Finish Test and timer expiry flush/finalize capture before calling
  their terminal completion endpoints.
- Signaling path includes project/candidate identity and sender/receiver role.
- Both sender and receiver append the current tab's in-memory authenticated JWT rather than reading the shared `mutex_token` local-storage mirror. This prevents concurrent recruiter/candidate tabs on the same origin from authorizing a WebSocket with the other tab's role. The backend permits a sender only for the same-email active verified candidate session and a receiver only for the recruiter who owns the project.
- `ProjectAccess.sessionStatus` carries the backend's effective project-session state, while `screenLive` reports actual connected candidate screen-sender presence. `ProjectSettings` polls access rows and refreshes them synchronously when the eye is clicked. `screenLive` or `ACTIVE` returns live before any recording request; only when both are unavailable does completed non-empty metadata select playback. `useScreenCapture` reconnects its signalling WebSocket every two seconds while the granted display track remains live, so a backend restart/transient close does not leave recording uploads running without live availability.
- `Timer` invokes `EditorPage.handleDeadlineExpired` exactly once at zero. The page immediately disables the workspace, pauses its local elapsed clock, awaits `stopCapture()` to flush/finalize recording, and calls authenticated `POST /api/candidate/projects/{sessionId}/timeout`. Success reports deadline completion; backend scheduled expiry is only the offline fallback.
- `ScreenRecordingModal` handles optional recruiter viewing/signaling behavior and does not control capture. Live mode mounts the WebRTC receiver, serializes offer/answer/ICE processing, queues ICE until the remote description exists, requests a fresh offer after peer disconnection, and reconnects a transiently closed signaling socket every two seconds. Completed mode loads the latest completed recording metadata, downloads its ordered protected chunks through authenticated Axios requests, assembles them into one browser Blob URL, and renders one video player without exposing chunk navigation.
- Live mode exposes a clearly labelled Full screen control. It requests browser fullscreen on the entire monitor dialog—keeping WebRTC video, chat composer/history, and pending command approvals together—and falls back to the viewport-filling application layout when the API is unavailable. Escape exits fullscreen before closing the monitor. On narrow screens the same content stacks vertically.

### Recruiter notifications and chat

- `ProjectSettings` polls the owner-scoped `GET /api/terminal/approvals/{projectId}` endpoint every two seconds through shared authenticated Axios.
- New requests raise a toast and render through the reusable `CommandApprovalPanel` in a page tray, `RecruiterChatPanel`, and the live monitor's chat column.
- Approve/Reject posts to `/api/terminal/{sessionId}/approve-command?approved=...`; accepted decisions remove the pending card immediately and the next poll reconciles authoritative state.
- `RecruiterChatPanel` polls saved interview chat and posts messages.

### AI streaming

- There are both Axios and manual Fetch implementations; current endpoint drift must be resolved before treating AI streaming as stable.

## Type Contract

`src/types/index.ts` contains:

- Role identities: `CandidateUser`, `RecruiterUser`, `TenantAdminUser`, union
  `User`. Persisted admin/tenant-admin/recruiter contracts carry both
  `emailVerified` and `phoneVerified`; candidate identity is not a reusable
  user document.
- Recruiter project and candidate-session/file types. Candidate sessions expose `expiresAt` and server-calculated `remainingSeconds`.
- LLM provider/options/settings types, including `openrouter`, capabilities, and configured max-token metadata.
- Project access and execution-result types. `ProjectAccess` exposes the
  server-derived product status, invited/joined/completed timestamps, and
  latest submission passed/total/elapsed metrics instead of duplicating raw
  persistence flags or deriving lifecycle/results in the browser.
- API/auth/OTP response types.

- Keep client types aligned with actual wrapped/unwrapped backend responses.
- Avoid `any`; existing `any` occurrences are debt, not permission for new untyped payloads.

## Styling Load Architecture

- `main.tsx` imports `index.css`.
- `index.css` imports `components.css`, then Tailwind base/components/utilities.
- `components.css` contains shared `@layer components` primitives and extensive non-layer feature CSS.
- `App.css` exists but the primary style contract is `components.css` plus feature CSS such as `CandidateChat.css`.
- The landing Platform bento is a three-track grid on laptop/desktop: cards one
  and four span two tracks so the rows resolve as `2+1`, `1+2`, and `1+1+1`.
  At 1100px it becomes two tracks with only the first card full-width; at
  560px it becomes one track with every span reset. This is the durable rule
  preventing `Tenant-aware controls` from becoming a final-row orphan.
- Shared cross-device rules keep direct controls at a 44px interaction floor,
  login inputs at 48px, and candidate loading/error states inside a padded
  `100dvh` `.candidate-project-state` surface with wrapped copy.
- Full visual rules, exact colors, geometry, and responsive constraints are in `anchor.md/Design.md` and must be read before UI work.

## Static Assets

- `src/assets/logo.png` is bundled for React use and is the sole source for generated browser/install icons.
- Browser compatibility, touch/install outputs, and `site.webmanifest` live under `public/`; only the Vite-managed source favicon is linked as a tab candidate.
- Audited unused assets `public/favicon.svg`, `public/test-explorer.html`, `src/assets/hero.png`, `src/assets/react.svg`, and `src/assets/vite.svg` were removed.
- Generated Mutex favicon assets and their runtime normalizer remain active browser-identity infrastructure.
- Tenant logos are backend-served assets; do not expose local filesystem paths in UI code.

## Verification Baseline

- `npm run build` passes without Vite's former chunk-size advisory. Every page
  route is loaded through `React.lazy`/`Suspense`; the shared initial JavaScript
  is approximately 283 kB before gzip, Project Settings is approximately 87 kB,
  and the candidate editor is approximately 347 kB.
- Full `npm run lint` passes with zero errors and zero warnings as of 2026-07-31. The remediation covered typed API/recording contracts, recruiter/project forms, admin dashboards, candidate chat/editor components, WebSocket/screen-capture/terminal hooks, stale effects, and direct mutation.
- The legacy `verify-recruiter-ui.mjs` harness is currently stale at its removed
  `.rr-skill-zip-input` selector and is not the acceptance source for this
  responsive pass. Update that harness before claiming it passes again.
- Dedicated browser device audits pass public/auth routes at 320, 375, 768,
  and 1440 CSS pixels and authenticated recruiter, skills, MCP, tenant-admin,
  and candidate fallback routes at 320, 768, and 1440. Visible controls remain
  at least 40px in the automated geometry audit (with direct CSS targets set
  to 44px), navigation switches correctly, and no route has document-level
  horizontal overflow.
- The Platform bento was measured at 1024 and 1366 CSS pixels: 1024 pairs the
  remaining cards after one full-width lead card, while 1366 renders the
  intended `2+1`, `1+2`, `1+1+1` layout with Tenant-aware controls in the
  equal final row.
- The rendered recruiter shell uses `/assets/logo-*.png`; the document favicon uses the generated `/assets/mutex-favicon-32x32-*.png`.
- Direct `/recruiter` and `/admin/login` loads expose the same plain favicon. `/login` uses the same asset bytes with its stable revision query.
- Source/public/bundle favicon hashes match.
- The running Vite server on `5173` returned the current Mutex HTML/title/icon declarations, while the managed-service backend on `8080` returned `200 UP`.
- Optimized output contains one fingerprinted favicon candidate and the login-only revision token; there is no alternate login artwork.
- Route transitions use the shared orange `route-loader` status while their
  page chunk loads.
- Focused ESLint on `WorkspaceShell.tsx` passes.
- Candidate-invitation verification covers removal of Invite All, one-email request bodies, immediate Invited state, persistence after navigation/refresh, a later single invite that preserves the earlier row, and server-driven Joined status/timestamp.
- Legacy access rows without secure token hashes render `LINK_UPDATE_REQUIRED`; the recruiter’s row-level resend invokes the same one-email share mutation to rotate in the new link. No list GET performs delivery.
- `git diff --check` must pass before commit.

## Known Architectural Debt

- Admin API base URL is hardcoded.
- Non-admin routes are not consistently wrapped by `ProtectedRoute`.
- Multiple frontend/backend endpoint mismatches are listed above.
- Several page files are large and combine data loading, local state, forms, and rendering.
- Existing inline styles conflict with the preferred reusable-CSS rule.
- No unit/component test suite; the production-preview recruiter browser
  regression is currently a standalone verification script.
- Notification/Premium/Discuss/Contest controls include incomplete or placeholder behavior.
- Some deep-dive files under `docs/` are stale; anchors and actual code take precedence.
- The skill library remains browser-local metadata. MCP servers are
  backend-registered and reusable; the challenge persists only its selected
  server ID and exact allowed tools through AI Settings.

## Change Routing Guide

| Change type | Start with | Also inspect |
|---|---|---|
| Route/guard | `App.tsx` | protected-route components, auth stores, backend security |
| Dashboard layout | `WorkspaceShell.tsx` | `components.css`, all four dashboard callers, `Design.md` |
| Login/session | auth/admin services + stores | login pages, Axios interceptors, backend auth controller/security |
| Candidate IDE | `EditorPage.tsx` | invitation session, editor/timer stores, project/AI services, terminal/screen hooks |
| Recruiter project | `ProjectSettings.tsx` | recruiter service and backend recruiter controller |
| Recruiter preparation state | `ProjectIndexingBlocker.tsx`, `ProjectSettings.tsx` | `Project.indexingStatus` plus `imageStatus/currentImageId`, owned-project GET polling, backend share/runtime preconditions |
| Recruiter resource library | `ResourceLibrary.tsx`, `recruiterResourcesStore.ts` | dashboard navigation, project Resources tab, CSS, local persistence limitation |
| Tenant management | tenant page/service | backend tenant controller and tenant ownership checks |
| Admin management | admin pages/services/store | backend admin controllers/security |
| REST contract | relevant service | backend controller/DTO/envelope and response unwrapping |
| WebSocket/SSE | relevant hook/page | backend handler/controller/CORS/security |
| Data table/list | `components/ui/DataTable.tsx` | consuming page column definitions, `components.css`, desktop/mobile browser regression |
| Theme/style | `Design.md` + `components.css` | source component and responsive states |

## Documentation Maintenance

- After every task, update `Memory.md` current progress/next steps/known issues.
- Update this file when routes, packages, services, state ownership, runtime topology, or contracts change.
- Update `Design.md` when any visual token/layout/component behavior changes.
- Update `PRD.md`, `Phases.md`, and `Rules.md` when product scope, roadmap status, or guardrails change.
- Update every affected deep-dive file under `docs/` in the same task; create a focused deep dive when a durable subsystem has no appropriate document.
- Never write tokens, credentials, `.env` values, personal user data, or private URLs into anchors.

## Last Updated

2026-07-31

- Recruiter pages expose exactly one `RecruiterNotificationBell`. The shared
  component polls authenticated recruiter-wide command-approval and
  candidate-message feeds, stores a bounded notification history in
  `recruiterNotificationStore`, and preserves unread/resolved state across
  browser refreshes. Pending commands can be approved or rejected from the
  notification panel.
- Candidate recruiter chat polls Mongo-backed history in addition to the live
  screen-signalling callback. Server message IDs and short-lived WebSocket
  observations deduplicate delivery; a per-project/email read cursor preserves
  the launcher unread badge across refreshes.
- `notificationSound.ts` owns the shared Web Audio cue used for incoming
  recruiter/candidate messages and new command approvals after browser audio
  has been unlocked by user interaction.
- Candidate file-tree results are filtered server-side, and
  `projectService.getFileTree` repeats the filter as defense in depth. Runtime
  Dockerfiles and dotenv-style files never enter the candidate explorer.
- Archived projects now expose backend-owned `imageStatus` (`NONE`, `BUILDING`, `READY`, `FAILED`) and `currentImageId`. Project Settings blocks/polls while either indexing or the Docker image is preparing and invites only after both required states are ready.
- Wizard Next, activation selection, upload, ordinary update, and starter-file mutations do not invoke Docker. Only the last-tab `Save`/`Save Draft` calls the finalization endpoint and waits for backend image publication; candidate code never selects or builds an image from the frontend.
- The Starter Files tab owns a masked container-environment draft. `ProjectSettings` keeps pasted dotenv values in component memory, sends write-only `environmentFile` only when changed, clears the draft after successful persistence, and receives only `environmentConfigured` on later project reads.
- Candidate deadline rendering is server-corrected: `EditorPage` refreshes candidate project state every 30 seconds in the background/on focus, while `Timer` derives ticks from an absolute deadline instead of counting callbacks. HTTP `410` and terminal close `4001` converge on one terminal `Time's Up` state even when project data is cached. HTTP `403` renders candidate access unavailable rather than falsely claiming expiry.
- Candidate terminal reconnect is status-aware. Private backend close codes `4001` expired, `4003` forbidden, and `4004` not found plus standard policy close `1008` stop reconnecting; only transient transport/infrastructure closes schedule the single five-second retry.
- Recruiter candidate/access and recording contracts are duplicate-tolerant server-side. The frontend continues to render one candidate row and one eye review surface; it must not expose persistence duplicates or add a duplicate selector.
- `components/ui/DataTable.tsx` is the only raw `<table>` owner. Recruiter
  projects/candidates, tenant recruiters, platform admins/tenants, and candidate
  submission results provide typed column definitions to it. It owns
  combined text search and typed select filters, reset/result counts,
  sort/pagination/state rendering, semantic desktop rows, and responsive cards
  with separate action footers at 900px and below. Sanitized Markdown tables
  remain content-renderer markup rather than application datasets.
- Shared responsive CSS keeps page shells at `min-width: 0`, stacks dense form
  grids, converts candidate IDE side panels to mobile overlays, and prevents
  document-level horizontal overflow. Horizontal scrolling remains intentional
  only for editor and project tab strips.
- Candidate AI bubbles use the lazy `components/chat/MarkdownMessage.tsx`
  boundary with `react-markdown` and `remark-gfm`. Raw HTML is not enabled,
  external links are isolated, remote images are explicit links, and table/code
  overflow is contained inside the message rather than the page.
- `AiChat` consumes authenticated candidate-thread list/create/detail endpoints
  and passes the selected `chatSessionId` with every SSE message request.
  Closing the right panel uses `hidden` without unmounting the component, while
  Mongo-backed thread history remains authoritative across page reloads.
- The AI history drawer and New chat action live inside the right panel; the
  multi-model selector lives in the composer. Candidate-to-recruiter chat is a
  separate left-anchored floating surface.

## Server pagination (2026-07-28)

- `PageRequest`/`PageResponse` define the shared backend contract and
  `useServerTable` owns zero-based page, size, debounced search, allowlisted
  sort, and server-filter state.
- `DataTable.serverPagination` renders backend totals and sends page/search/
  filter/sort changes upstream. It never filters or slices the current page as
  if it were the full dataset.
- Platform admins/tenants/tenant admins, tenant recruiters, recruiter projects,
  project candidates, and candidate project-session directories use the
  contract. Mutation refreshes retain or clamp the current page.
- Interview/recruiter/live chat, AI thread directories, AI thread messages,
  recording history, and terminal approvals load bounded pages. Older chat
  pages prepend in chronological display order without duplicating optimistic
  or WebSocket messages.
- Recruiter and candidate file explorers load 100 paths at a time through
  explicit `Load more files` controls. Candidate hidden env/runtime files stay
  excluded. Recruiter notifications remain a bounded cursor feed.

## Public landing and shared origin architecture (2026-07-28)

- `pages/auth/LandingPage.tsx` is the semantic public product/contact page. It
  owns explanation, configured external demo/social links, and contact form
  state; authentication remains in the existing recruiter, tenant-admin,
  platform-admin, and opaque candidate invitation routes.
- Landing-page styles are scoped under `.landing-next*` in
  `components.css`. The implementation reuses `BrandLogo`, the established
  orange/charcoal/white palette, semantic regions, and responsive breakpoints
  without adding a design-system dependency.
- `services/apiConfig.ts` is the sole browser origin resolver. Axios, native
  Fetch/SSE, and WebSocket clients consume `API_BASE_URL` or `WS_BASE_URL`
  from it, preventing the former platform-admin localhost drift.
- `services/publicConfig.ts` validates demo/social URLs by HTTPS host and
  `services/publicService.ts` uses a dedicated no-token Axios client for exact
  `POST /api/public/contact`.
- The public page contains no public signup, fake statistic, fabricated
  certification, invented official social identity, or dead legal route.
- The audited frontend dependency floor includes Axios 1.18.1, form-data
  4.0.6, Monaco 0.56.0 with DOMPurify 3.4.12, React Router DOM 7.18.1, Vite
  8.1.5, PostCSS 8.5.24, and brace-expansion 5.0.8 overrides where a direct
  parent range otherwise resolved a vulnerable transitive version.
