# Frontend Memory and Session Handoff

> **Critical startup directive:** At the beginning of every frontend task, read every file in this `anchor.md/` directory completely, then inspect `git status`. These files work together: Memory is the handoff, Architecture is the code/runtime map, Design is the immutable visual contract, PRD is product scope, Phases is delivery status, and Rules is the operating policy. Never rely on Memory alone for a UI or architecture change.

## Repository Snapshot

- Repository: `/Users/ronit/Startup/Mutex/mutex-web-service`.
- Branch: `main`.
- Product: Mutex browser application for invite-only candidates, recruiters, tenant admins, and platform admins.
- Stack: React 19, TypeScript 6, Vite 8, React Router 7, TanStack React Query 5, Zustand 5, Axios, Tailwind 3, custom CSS, Monaco, xterm, WebSocket/WebRTC/SSE.
- Sibling backend: `../mutex-backend-service`.
- Standard local backend origin: `http://localhost:8080`.
- Standard local frontend origin: `http://localhost:5173`.

## Mandatory First Actions for Future Work

1. Read all six frontend anchor files.
2. If work crosses the API/runtime boundary, also read all six backend anchor files.
3. Run `git status --short` and preserve unrelated/user-owned changes.
4. Before any recruiter-screen change, confirm the target is this Mutex repository and resolve the running frontend process/CWD. The recruiter application is `/Users/ronit/Startup/Mutex/mutex-web-service` at the canonical `http://localhost:5173`; `/Users/ronit/Startup/Centralis/centralis-web-service` is a different product and must never receive Mutex recruiter UI.
5. Identify whether the request is arrangement-only, visual redesign, functional UI, service/API, or full-stack; do not broaden it silently.
6. For UI work, inspect `Design.md`, the affected CSS selectors, and the component before editing.
7. For API work, inspect both the frontend service call and exact backend controller/DTO/security mapping.
8. After implementation, update every affected anchor file—not only Memory—and every affected deep-dive document under `docs/`.

## Mandatory Visual Memory

- `anchor.md/Design.md` is the canonical visual manual and must be read completely before any layout/style task.
- Mutex dashboard identity: orange primary/brand (`#f97316`, `#ea580c`), charcoal sidebar (`#111827`), light gray canvas (`#f7f8fa`), white surfaces, gray borders, dark neutral text.
- Canonical product mark is `src/assets/logo.png`; render it through `components/BrandLogo.tsx` on a white backing. Browser title is `Mutex — Real-world coding, proven talent`, application name is `Mutex`, and every favicon/touch/manifest derivative is generated only from this PNG.
- Primary actions stay orange for every role. Red is destructive/error only; green is success/status only; amber is warning/status only; existing admin purple and IDE blue remain local semantic exceptions.
- The dashboard is light with a dark sidebar. The IDE is a separate VS Code-like dark workspace and must not be used as the dashboard theme.
- Referencing another product authorizes only the requested structural inspiration. Do not copy its color scheme, fonts, assets, theme behavior, or component identity.
- Shared dashboard geometry: 260px fixed desktop sidebar, 70px sticky desktop top bar, 1500px content maximum, drawer at 980px, compact mobile behavior at 640px.
- Sidebar order: Mutex brand → role navigation → signed-in profile. Never restore a duplicate role/workspace card beneath the logo.
- Top-right initials must remain a functional account menu with real Edit profile and Sign out actions for all dashboard roles.
- Arrangement-only requests must preserve theme, page content, wording, and behavior unless the user explicitly expands scope.

## Canonical Local Startup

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

- Backend `run.sh` runs Spring Boot locally and connects to MongoDB Atlas, Aiven Redis/Valkey over TLS, and Aiven Kafka over SASL/TLS. It starts no local Redis/Kafka/ZooKeeper containers.
- This frontend owns no infrastructure containers.
- Backend Aiven credentials and `KAFKA_CA_CERT_BASE64` remain only in the ignored backend `.env`; the backend launcher creates and removes its temporary PEM. Never copy either form into this repository, browser code, frontend environment variables, documentation, or build output.
- If `8080` is busy, identify the listener and stop only a confirmed stale Mutex backend. Never change frontend/backend ports merely to avoid diagnosis.
- Do not read or expose `.env` secret values in docs or output.

## Current Implemented Product Areas

### Public and authentication

- Landing page and role entry.
- Recruiter login and direct-role tenant-admin login.
- Candidate project-specific OTP login.
- Tenant-admin tokenized onboarding/password setup.
- Separate admin login/store/client.

### Candidate

- Candidate access exists only through a recruiter-shared `/interview/:projectId` link and project-specific OTP.
- VS Code-like editor with file explorer, Monaco, terminal, preview, readme, AI panel, server-derived remaining-time clock, submission, and chat/capture integrations.
- Candidate routes and page files live under `/candidate`; the learner catalog, open signup/login, empty sessions, and public challenges were removed.

### Recruiter

- Owned-project dashboard and delete confirmation.
- The dashboard sidebar places `Manage Skills` and `Manage MCP Tools` immediately below `Projects`. Their protected routes are `/recruiter/skills` and `/recruiter/mcp-tools`.
- Recruiters can create/search/remove reusable, metadata-only skill and MCP-tool catalog entries. Catalogs are partitioned by recruiter identity, persisted in browser local storage, and made visible to every project in that browser.
- Project settings has a `Skills & MCP` tab. A recruiter independently selects catalog entries for each saved project; changing one project's selection does not change another project's selection. Removing a catalog entry removes its stale project assignments.
- This catalog deliberately stores only names/descriptions and selection IDs. Skill ZIPs, MCP JSON, environment values, credentials, discovered executable tools, and runtime enforcement remain in the existing project AI Settings/backend workflow.
- Project configuration, ZIP/file management, test cases, invitations/access, LLM restrictions, recordings, candidate chat, and command approval surfaces.
- AI Settings includes an OpenRouter provider alongside OpenAI, Anthropic, Google Gemini, and Custom. The browser sends credentials only to authenticated backend model-discovery/project-save routes; OpenRouter model IDs are fetched live and the chosen `llmOptions` now survive project save/update.

### Tenant admin

- Tenant profile loading and display-name editing.
- Tenant-scoped recruiter list/create/remove.
- Onboarding invite password setup.

### Platform admin

- Protected admin console.
- Admin account list/create/edit/remove.
- Tenant-admin list/create/edit with company logo.
- Platform-admin and tenant-admin lists load in parallel on `/admin` mount, so both stat values and sidebar badges are accurate immediately after refresh rather than waiting for a tab click.
- No recruiter tab, recruiter count, recruiter modal, or `/api/admin/recruiters` client contract.
- Account delegation is platform admin → tenant admin → recruiter → invite-only candidate.
- Platform admins do not own or publish challenges; recruiter-owned project tooling remains in the recruiter product.

### Shared dashboard shell

- Recruiter, tenant-admin, and platform-admin dashboards use `WorkspaceShell`; the candidate IDE remains a specialized full-screen workspace.
- Responsive sidebar/drawer, sticky top bar, role navigation, top-bar actions, identity footer, account menu, edit-profile dialog, and role-correct logout.
- Redundant role/workspace card below the logo was intentionally removed.

## Recent Completed Work

- Corrected the recruiter-resource feature on 2026-07-24 after it had been placed in the unrelated Centralis frontend: the actual Mutex recruiter dashboard now shows `Projects`, `Manage Skills`, and `Manage MCP Tools` in that order; protected catalog routes and a project-level `Skills & MCP` selection tab are implemented in the Mutex repository.
- Added `ResourceLibrary.tsx` plus recruiter-scoped `recruiterResourcesStore.ts`. The catalog supports add, case-insensitive search, duplicate-name protection, usage counts, themed confirmation, cascade cleanup, per-project checkboxes/counts, unsaved-project disabling, explicit empty states, and responsive Mutex-native styling without storing MCP/skill secrets.
- Made `.mw-nav` the scroll owner so the brand/account footer remain stable while all recruiter items stay reachable on short/mobile screens. Project-settings tabs now scroll horizontally and resource groups stack without document overflow.
- Verified the rendered flow at 1440×1000 and 390×844: exact sidebar order, both management routes, skill/tool creation, Project A selections, independent empty Project B selections, Project A restoration, removal confirmation/cascade cleanup, retained unrelated MCP assignment, mobile navigation/settings reachability, and no horizontal page overflow.
- Preserved the canonical favicon PNG byte-for-byte and rotated only the shared static/runtime cache token to `/mutex-favicon-32x32.png?v=mutex-logo-20260724-4` after a reported stale/incorrect recruiter-tab icon. The served file SHA-1 matched the canonical `public` file and the document exposed exactly one favicon candidate.
- Fixed the `/admin` refresh count bug by preloading both platform-admin and tenant-admin lists on initial mount with independent failure handling.
- Added end-to-end OpenRouter selection to recruiter AI Settings: live model discovery, real connection testing, provider/model persistence, runtime provider selection, and token-limit metadata supplied by the backend.
- Hardened OpenRouter Test Connection on 2026-07-24: explicit tests now show the backend's safe provider-specific error message. The backend keeps an upstream provider 401 separate from local Mutex authentication, so a rejected OpenRouter key no longer causes recruiter logout. Frontend lint and production build pass after this change.
- Replaced the LLM model native select with a searchable dropdown on 2026-07-24. It filters fetched model IDs case-insensitively, focuses search on open, shows selected/no-match states, accepts the only remaining result with Enter, closes on selection/outside click, and preserves max-token clamping. Focused ESLint and the production build pass.
- Added project-scoped, per-provider LLM form drafts on 2026-07-24. OpenAI, OpenRouter, Anthropic, Gemini, and Custom now retain separate credentials and settings when switching providers, and `sessionStorage` restores them after a same-tab page refresh. Model catalogs are refetched, not stored. API-key/secret fields have accessible show/hide controls, reset to masked on modal close/provider switch, and all LLM drafts are cleared by logout or expired/rejected auth rehydration. Focused ESLint and the production build pass; the large pre-existing `ProjectSettings.tsx` lint debt remains unrelated.
- Fixed the automatic model-load path on 2026-07-24 after Test Connection succeeded while key-entry discovery failed: automatic discovery now trims pasted keys exactly like Test Connection, cancels stale in-flight provider/key results, and displays sanitized inline failure/empty-catalog status rather than silently wiping the dropdown. The backend additionally retries one transient catalog transport failure. Focused frontend ESLint and production build pass.
- Replaced display-only maximum tokens with separate candidate input/output allowances on 2026-07-24. AI Settings takes numeric cumulative limits bounded by the selected model's backend-supplied input/context and output/completion metadata; project cards display both. Saved options carry `inputTokenLimit` and `outputTokenLimit`, with `maxTokens` retained only as a legacy output alias.
- Added MCP and skills configuration on 2026-07-24. Checking Text Generation alone shows/sends no tools. Checking Action Model reveals MCP JSON, authenticated Discover Tools, and explicit per-tool checkboxes; save requires valid configuration and at least one selected tool. Skills accepts an owned-project ZIP and stores the returned key on the LLM option. Provider drafts retain MCP text, selected tools, limits, and an existing skills key; browsers intentionally cannot restore an unsaved `File`.
- The sibling backend enforces these values from the candidate-session database snapshot with Redis counters and passes the remaining output allowance into OpenAI/OpenRouter, Claude, or Gemini at runtime. Do not reintroduce frontend-only limits or infer tool permission from stored MCP JSON.
- Reworked sibling backend local startup: Spring Boot local with managed Atlas/Aiven Redis/Aiven Kafka; legacy local infrastructure containers and Compose definitions removed.
- Refreshed both services' anchor documentation for runtime and architecture continuity.
- Added a Centralis-informed arrangement while retaining the Mutex theme.
- Added `WorkspaceShell` and migrated all four standard dashboards.
- Removed the redundant sidebar workspace card for all roles.
- Added accessible top-right account menu and persisted display-name editing.
- Added recruiter and tenant-admin backend profile endpoints; admin uses its existing update endpoint.
- Expanded frontend `Design.md` into a detailed visual system manual.
- Expanded all anchor files into detailed operating documentation based on direct code audit.
- Replaced product-brand `Code2` placeholders with the user-supplied `logo.png` across landing, login, onboarding, admin, authenticated shell, and IDE locations while retaining Lucide code icons for feature semantics.
- Removed the practice learner role, signup/login/dashboard/catalog, public-template APIs, admin public-challenge tooling, and all related frontend routes/services/types.
- Candidate workspace routing is now `/candidate/project/:id`; session APIs use `/api/candidate/projects`.
- Candidate editor displays backend-calculated time remaining and reloads at zero so the server presents the expired state.
- Changed the browser title from the placeholder `frontend` to `Mutex`, then to the final Centralis-style descriptive title `Mutex — Real-world coding, proven talent`; installed/application metadata remains `Mutex`.
- Centralized React logo output in `BrandLogo.tsx` so future pages do not drift to other marks.
- Corrected login/signup/admin/sidebar/IDE logo backgrounds from orange gradients to white so transparent PNG regions retain the same white-and-orange appearance as the landing page.
- Replaced the earlier direct/versioned-logo favicon attempt with dedicated public icon files generated from the exact canonical logo: 16×16/32×32 PNG favicons, multi-size ICO, 180×180 touch icon, and 192×192/512×512 manifest icons.
- Added `scripts/generate-favicon.mjs` and `public/site.webmanifest`; the generator leaves the source logo untouched and composites transparent regions on white before resizing/package generation.
- An earlier favicon iteration put the Mutex PNG filenames first in `index.html` and retained ICO as a shortcut candidate; the product description/application metadata was also aligned with the landing product.
- Verified `npm run build`, verified generated public and `dist` icon hashes match, and verified the running Vite server returned the same 32×32 PNG bytes.
- That earlier multi-candidate iteration still appeared stale in the target browser even though its served icon paths were confirmed; this history explains why the current implementation deliberately uses one versioned browser-tab candidate.
- After the user reported that `/admin` showed the correct favicon while other routes did not, replaced the three competing browser-tab candidates with one versioned 32px Mutex PNG.
- An earlier `BrowserIdentity` revision appended safe route-group suffixes to the favicon URL. That approach was superseded after `/admin` and `/recruiter` retained different browser cache entries for the same image.
- `BrowserIdentity.tsx` now normalizes title/favicon once at document mount and uses the exact static URL `/mutex-favicon-32x32.png?v=mutex-logo-20260724-4` for every route and tab. The token was advanced on 2026-07-24 as a deliberate cache refresh without changing the canonical logo bytes.
- Changed authenticated sidebar brand actions to role home: recruiter `/recruiter`, tenant admin `/tenant-admin`, and platform admin `/admin`.
- Added role-aware account route guards, public/login redirects, history-replacing post-login navigation, and a session-expiry lifecycle so refresh and browser Back reuse a valid session.
- Ordinary/admin stores now persist `expiresAt`, migrate valid legacy sessions from JWT `exp`, clear expired state, and enforce 30-day recruiter/tenant/admin client TTL. Candidate client auth remains limited to 24 hours and the shorter assessment deadline still controls workspace access.
- The sibling backend now issues 30-day recruiter/tenant/admin JWTs and keeps candidate/onboarding tokens at 24 hours.
- Removed five audited unused legacy assets: the obsolete Vite favicon, a standalone explorer CSS-debug page, and unused hero/React/Vite starter assets. No source import, route, or HTML reference depended on them.

## Recruiter resource-management implementation record

- Routes added: `/recruiter/skills` and `/recruiter/mcp-tools`, both guarded by `AccountProtectedRoute` for `RECRUITER`.
- Sidebar order: `Projects`, `Manage Skills`, `Manage MCP Tools`.
- Persistent state key: `mutex-recruiter-resource-libraries`.
- State partition: `libraries[recruiterId]`.
- Catalog arrays: `skills` and `mcpTools`.
- Project assignment record: `assignments[projectId] = { skillIds, mcpToolIds }`.
- Store actions: `addResource`, `removeResource`, `toggleProjectResource`.
- Backend endpoints added or modified: none.
- Dependencies added or modified: none.
- Existing API retained: `GET /api/recruiter/projects` supplies the optional Projects badge on library pages; saved project Settings continues using its pre-existing recruiter project/file/access routes.
- Feature files: `src/App.tsx`, `src/pages/recruiter/Dashboard.tsx`, `src/pages/recruiter/ResourceLibrary.tsx`, `src/pages/recruiter/ProjectSettings.tsx`, `src/store/recruiterResourcesStore.ts`, `src/components.css`, and `verify-recruiter-ui.mjs`.
- Documentation files: all six `anchor.md/*.md` files and `docs/frontend_level_recruiter_deepdive.md`.
- Logo/favicon files were not regenerated or replaced. `BrandLogo` still imports `src/assets/logo.png`; `index.html`/`BrowserIdentity` still own the single versioned favicon metadata URL.
- Limitation: resource catalogs/assignments are browser/device-local metadata. They are not synchronized to the backend or another browser and do not enable runtime skills/MCP tools; AI Settings remains authoritative for ZIP upload, MCP credentials/configuration, discovery, allowed tools, and backend execution.

## Current Verification Baseline

- `npm run build`: passes.
- Latest recruiter-resource build on 2026-07-24: passes; optimized JavaScript is approximately 920 kB before gzip and Vite emits a chunk-size advisory.
- Focused ESLint for the new `ResourceLibrary.tsx`, `recruiterResourcesStore.ts`, and changed route registry passes with zero errors/warnings. `Dashboard.tsx`/`ProjectSettings.tsx` still contain documented pre-existing lint debt.
- `verify-recruiter-ui.mjs` passes its desktop and 390×844 assertions, including two-project isolation and safe removal.
- Focused ESLint across the changed router, auth, admin, candidate entry/editor timer, services, and shared types passes with zero errors/warnings.
- Focused ESLint for `WorkspaceShell.tsx`: passes.
- Full `npm run lint` was run and reports 69 errors and 9 warnings from pre-existing explicit `any`, hook/effect, unused-variable, and related issues in older source files.
- No automated frontend test script is configured.
- `git diff --check`: required before commit.
- Live Vite `http://localhost:5173/` returns current Mutex metadata and bootstrap HTML; live backend `http://localhost:8080/health` returns `200 UP` on the Atlas/Aiven runtime.
- Backend was not changed for the frontend-only recruiter resource feature.

## Known Issues and Contract Debt

### Routing/auth

- Recruiter, tenant-admin, candidate-workspace, and admin routes now have role-aware frontend guards; backend role/ownership checks remain authoritative.
- There is no refresh-token or server-side logout denylist. Valid employee tokens last 30 days; explicit logout clears the local session, while expiry or a backend `401` also clears invalid state.

### API origin/auth clients

- `adminAuthService.ts` hardcodes `http://localhost:8080` and does not use `VITE_API_BASE_URL`.
- Ordinary and admin auth are intentionally isolated, but redirect handling should be reviewed when consolidating origins/guards.

### Frontend/backend contract drift

- AI stream methods disagree with the backend HTTP method/path/response shape.
- AI LLM-settings paths do not match current backend recruiter settings routes.
- Recruiter upload/archive/share-link methods target missing backend routes.
- Candidate LLM settings use PUT in frontend and POST in backend.
- Recruiter terminal notifications use native `EventSource`, which cannot add the backend's required Bearer header.
- Terminal and screen WebSockets append identity/token information, but the current backend handlers do not authenticate that query token or fully enforce project/session ownership.
- Preview URLs are built for active terminal sessions, but current backend preview ownership enforcement is incomplete.
- Coordinate both repositories before changing these contracts.

### Browser identity cache observation

- Current HTML declares only the versioned `/mutex-favicon-32x32.png` as the browser-tab icon, alongside `/apple-touch-icon.png` and `/site.webmanifest`.
- The generated icons visibly contain the exact white-and-orange Mutex mark, public/dist hashes match, and the live Vite response matches the public 32×32 file.
- `BrowserIdentity.tsx` removes competing runtime icon links and appends the shared `/mutex-favicon-32x32.png?v=mutex-logo-20260724-4` URL with no route suffix. Admin, recruiter, tenant-admin, candidate, and public tabs therefore reference the same browser cache identity.
- Rendered `/recruiter` verification showed one favicon link and the served PNG SHA-1 `5e7c8dc585b2a60eecb8aa760d0ddad5ba612720`, identical to the canonical public file. The user still owns final visual confirmation in their existing browser profile.

### Recruiter catalog persistence

- Reusable skills/MCP-tool names, descriptions, and per-project selection IDs currently persist in the browser under `mutex-recruiter-resource-libraries`, partitioned by recruiter user ID.
- This is deliberately metadata-only and is not yet a backend/account-synchronized resource registry. Clearing site data or using another browser/device does not carry the catalog over.
- Project runtime still depends on existing AI Settings configuration. Never imply that selecting a metadata entry alone uploads a skill ZIP, saves MCP connection JSON, grants executable tools, or changes backend enforcement.

### Maintainability/testing

- Several pages are very large and mix fetching, mutations, state, forms, and rendering.
- Existing inline styles and `any` types remain.
- No route-level code splitting.
- No automated component/E2E test suite.
- Keep affected files under `docs/` synchronized with code and anchors in every task. Actual code remains authoritative if drift is discovered, and the drift must be corrected before handoff.

## Next Priorities (Not Automatic Authorization)

- Resolve frontend/backend service contract drift with coordinated tests.
- Apply consistent role-aware frontend route protection.
- Consolidate API origin configuration, beginning with admin client and all real-time URLs.
- Add route-level code splitting to reduce bundle size.
- Establish frontend tests for auth, dashboard shell/account menu, and high-risk editor/recruiter flows.
- Continue screen-proctoring integration and security hardening.
- Implement real-time code synchronization.
- Build analytics/evaluation experiences.
- Dark mode remains a planned explicit product phase only; do not modify the current theme opportunistically.

## Future Task Routing

- Visual/layout request → read Design, WorkspaceShell/page, relevant CSS, all role callers if shared.
- Auth/session request → auth page/service/store, `AuthRoutes`, API interceptors, route guards, backend `JwtService`/security/auth controller and role-specific expiry properties.
- Candidate/editor request → InterviewEntry, EditorPage, editor/timer stores, project/AI services, terminal/screen hooks, backend access/session/terminal services.
- Recruiter request → first confirm the running app CWD is `/Users/ronit/Startup/Mutex/mutex-web-service`, then inspect dashboard/settings/resource catalog/chat, recruiter service, and backend recruiter/project services as applicable.
- Tenant request → tenant page/service, auth store, backend tenant controller/repository ownership.
- Admin request → admin pages/services/store/guard, backend admin controllers/security.
- API mismatch → change and verify both repositories together.
- Startup issue → backend run script/Compose/config; do not edit frontend UI to mask it.
- Browser title/favicon issue → `index.html`, `public/site.webmanifest`, `scripts/generate-favicon.mjs`, generated public assets, and target-browser cache/network inspection; never substitute a different product mark.

## Completion Handoff Checklist

Before ending any task:

- Requested behavior is implemented, not mocked.
- Theme/layout constraints were preserved unless explicitly changed.
- All role variants and mobile behavior were considered for shared UI.
- Service calls match backend method/path/payload/envelope.
- Auth, ownership, and secret-handling boundaries are preserved.
- Relevant build/lint/tests were run and exact limitations reported.
- `git diff --check` passes.
- `Memory.md` Current Progress, Next Priorities, Known Issues, and date are updated.
- Architecture/Design/PRD/Phases/Rules are updated when affected.
- No credentials, tokens, user data, or `.env` values appear in docs/logs.

## Last Updated

2026-07-24
