# Frontend Memory and Session Handoff

> **Critical startup directive:** At the beginning of every frontend task, read every file in this `anchor.md/` directory completely, then inspect `git status`. These files work together: Memory is the handoff, Architecture is the code/runtime map, Design is the immutable visual contract, PRD is product scope, Phases is delivery status, and Rules is the operating policy. Never rely on Memory alone for a UI or architecture change.

## Repository Snapshot

- Repository: `/Users/ronit/Startup/Mutex/mutex-web-service`.
- Branch: `main`.
- Product: Mutex browser application for practice users, candidates, recruiters, tenant admins, and platform admins.
- Stack: React 19, TypeScript 6, Vite 8, React Router 7, TanStack React Query 5, Zustand 5, Axios, Tailwind 3, custom CSS, Monaco, xterm, WebSocket/WebRTC/SSE.
- Sibling backend: `../mutex-backend-service`.
- Standard local backend origin: `http://localhost:8080`.
- Standard local frontend origin: `http://localhost:5173`.

## Mandatory First Actions for Future Work

1. Read all six frontend anchor files.
2. If work crosses the API/runtime boundary, also read all six backend anchor files.
3. Run `git status --short` and preserve unrelated/user-owned changes.
4. Identify whether the request is arrangement-only, visual redesign, functional UI, service/API, or full-stack; do not broaden it silently.
5. For UI work, inspect `Design.md`, the affected CSS selectors, and the component before editing.
6. For API work, inspect both the frontend service call and exact backend controller/DTO/security mapping.
7. After implementation, update every affected anchor file—not only Memory.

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
- Practice signup with email OTP verification/resend.
- Practice, recruiter, and tenant-admin role-selected login.
- Candidate project-specific OTP login.
- Tenant-admin tokenized onboarding/password setup.
- Separate admin login/store/client.

### Practice/candidate

- Template catalog with search/category/language/difficulty filters.
- Start template attempt or create empty project session.
- VS Code-like editor with file explorer, Monaco, terminal, preview, readme, AI panel, timer, submission, and chat/capture integrations.
- Candidate invitation entry and timed session behavior is backend-supported.

### Recruiter

- Owned-project dashboard and delete confirmation.
- Project configuration, ZIP/file management, test cases, invitations/access, LLM restrictions, recordings, candidate chat, and command approval surfaces.

### Tenant admin

- Tenant profile loading and display-name editing.
- Tenant-scoped recruiter list/create/remove.
- Onboarding invite password setup.

### Platform admin

- Protected admin console.
- Public challenge list/status/delete/edit.
- Admin account list/create/edit/remove.
- Tenant-admin list/create/edit with company logo.
- Template editor for metadata, files, and tests.

### Shared dashboard shell

- Practice, recruiter, tenant-admin, and platform-admin dashboards use `WorkspaceShell`.
- Responsive sidebar/drawer, sticky top bar, role navigation, top-bar actions, identity footer, account menu, edit-profile dialog, and role-correct logout.
- Redundant role/workspace card below the logo was intentionally removed.

## Recent Completed Work

- Reworked sibling backend local startup: Spring Boot local with managed Atlas/Aiven Redis/Aiven Kafka; legacy local infrastructure containers and Compose definitions removed.
- Refreshed both services' anchor documentation for runtime and architecture continuity.
- Added a Centralis-informed arrangement while retaining the Mutex theme.
- Added `WorkspaceShell` and migrated all four standard dashboards.
- Removed the redundant sidebar workspace card for all roles.
- Added accessible top-right account menu and persisted display-name editing.
- Added learner/recruiter and tenant-admin backend profile endpoints; admin uses its existing update endpoint.
- Expanded frontend `Design.md` into a detailed visual system manual.
- Expanded all anchor files into detailed operating documentation based on direct code audit.
- Replaced product-brand `Code2` placeholders with the user-supplied `logo.png` across landing, login/signup, onboarding, admin, authenticated shell, shared navbar, and IDE locations while retaining Lucide code icons for feature semantics.
- Changed the browser title from the placeholder `frontend` to `Mutex`, then to the final Centralis-style descriptive title `Mutex — Real-world coding, proven talent`; installed/application metadata remains `Mutex`.
- Centralized React logo output in `BrandLogo.tsx` so future pages do not drift to other marks.
- Corrected login/signup/admin/sidebar/IDE logo backgrounds from orange gradients to white so transparent PNG regions retain the same white-and-orange appearance as the landing page.
- Replaced the earlier direct/versioned-logo favicon attempt with dedicated public icon files generated from the exact canonical logo: 16×16/32×32 PNG favicons, multi-size ICO, 180×180 touch icon, and 192×192/512×512 manifest icons.
- Added `scripts/generate-favicon.mjs` and `public/site.webmanifest`; the generator leaves the source logo untouched and composites transparent regions on white before resizing/package generation.
- Put new Mutex-specific PNG filenames first in `index.html`, with ICO retained as shortcut icon, plus product description/application metadata matching the landing product.
- Verified `npm run build`, verified generated public and `dist` icon hashes match, and verified the running Vite server returned the same 32×32 PNG bytes.
- User still saw the old favicon in the target browser even though the current title and served icon paths were confirmed. Favicon cache diagnosis was explicitly deferred; do not swap in any other logo or claim the browser-visible issue is resolved without target-browser confirmation.
- Removed five audited unused legacy assets: the obsolete Vite favicon, a standalone explorer CSS-debug page, and unused hero/React/Vite starter assets. No source import, route, or HTML reference depended on them.

## Current Verification Baseline

- `npm run build`: passes.
- Latest optimized JavaScript bundle: approximately 942 kB before gzip; Vite emits a chunk-size advisory.
- Focused ESLint for `WorkspaceShell.tsx`: passes.
- Full `npm run lint`: currently 116 errors and 17 warnings from pre-existing explicit `any`, hook/effect, unused-variable, and related issues in older source files; the asset cleanup adds no lintable source.
- No automated frontend test script is configured.
- `git diff --check`: required before commit.
- Live Vite `http://localhost:5173/` returns current Mutex metadata and bootstrap HTML; live backend `http://localhost:8080/health` returns `200 UP` on the Atlas/Aiven runtime.
- Backend compile and managed-service startup pass; backend test-environment limitations remain documented in backend Memory.

## Known Issues and Contract Debt

### Routing/auth

- Only admin routes use a route wrapper in `App.tsx`.
- `ProtectedRoute.tsx` exists but is not applied to practice/recruiter routes.
- Recruiter and tenant-admin pages rely on backend 401/403 behavior rather than a consistent client route guard.
- `/admin/projects/new` is referenced by dashboard navigation but not registered.

### API origin/auth clients

- `adminAuthService.ts` hardcodes `http://localhost:8080` and does not use `VITE_API_BASE_URL`.
- Ordinary and admin auth are intentionally isolated, but redirect handling should be reviewed when consolidating origins/guards.

### Frontend/backend contract drift

- Recruiter signup service method has no current backend controller mapping.
- AI stream methods disagree with the backend HTTP method/path/response shape.
- AI LLM-settings paths do not match current backend recruiter settings routes.
- Recruiter upload/archive/share-link methods target missing backend routes.
- Candidate LLM settings use PUT in frontend and POST in backend.
- Recruiter terminal notifications use native `EventSource`, which cannot add the backend's required Bearer header.
- Terminal and screen WebSockets append identity/token information, but the current backend handlers do not authenticate that query token or fully enforce project/session ownership.
- Preview URLs are built for active terminal sessions, but current backend preview ownership enforcement is incomplete.
- Coordinate both repositories before changing these contracts.

### UX placeholders/incomplete behavior

- Practice `Discuss` and `Contest` tabs do not have complete page content.
- Premium control has no purchasing flow.
- Dashboard notification bell has no implemented notification panel/destination.
- Do not add more visible controls without functional behavior.

### Browser identity cache observation

- Current HTML declares `/mutex-favicon-32x32.png`, `/mutex-favicon-16x16.png`, `/favicon.ico`, `/apple-touch-icon.png`, and `/site.webmanifest`.
- The generated icons visibly contain the exact white-and-orange Mutex mark, public/dist hashes match, and the live Vite response matches the public 32×32 file.
- The user's browser continued showing its prior favicon. If this is revisited, inspect the target browser's Network/Application/Storage favicon behavior and browser profile/site cache before changing assets again.
- The user chose to leave the visual cache issue for now. Do not continue favicon experiments unless asked.

### Maintainability/testing

- Several pages are very large and mix fetching, mutations, state, forms, and rendering.
- Existing inline styles and `any` types remain.
- No route-level code splitting.
- No automated component/E2E test suite.
- Files under `docs/` include stale/inaccurate deep-dive content; actual code and anchors take precedence.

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
- Auth/session request → auth page/service/store, API interceptors, route guards, backend security/auth controller.
- Practice/editor request → EditorPage, editor/timer stores, project/AI services, terminal/screen hooks, backend session/terminal controllers.
- Recruiter request → dashboard/settings/chat, recruiter service, backend recruiter/project services.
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

2026-07-19
