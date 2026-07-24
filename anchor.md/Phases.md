# Frontend Delivery Phases and Roadmap

> **Status rule:** A phase is `COMPLETED` only when its current implemented scope exists and has a usable path. `IN PROGRESS` means meaningful code exists but acceptance is incomplete. `PLANNED` is context, not authorization to begin work. Known defects remain listed even inside completed foundation phases.

## Status Legend

- `COMPLETED`: implemented baseline exists.
- `IN PROGRESS`: partially implemented and actively incomplete.
- `PLANNED`: not implemented as a complete product feature.
- `BLOCKED/DEBT`: known issue requiring a dedicated fix.
- `EXPLICIT PRODUCT TASK REQUIRED`: must not be implemented opportunistically.

## Product Phases

### Phase 1 — Foundation and public/auth experience — COMPLETED baseline

Delivered:

- React/Vite/TypeScript application.
- Tailwind plus custom design system.
- Global router/query/toast bootstrap.
- Landing page.
- Recruiter login plus direct-role tenant-admin login.
- Candidate invitation OTP entry.
- Separate admin login.
- Zustand auth persistence with explicit expiry, legacy-session migration, and Axios interceptors.
- Thirty-day recruiter/tenant/admin browser sessions aligned to backend JWT expiry; candidate auth remains 24-hour/deadline constrained.
- Role-aware guards for recruiter, tenant-admin, candidate workspace, and admin routes.
- Valid-session redirects away from public/login pages, history-replacing post-login navigation, and role-home Mutex logo behavior.

Debt:

- Refresh-token rotation and server-side logout revocation are not implemented.
- Forgot-password UI has no complete flow.

### Phase 2 — Invite-only candidate sessions — COMPLETED baseline

Delivered:

- Candidate entry through recruiter-shared project link.
- Project-specific OTP verification.
- Candidate-only project-session creation/resume.
- `/candidate/project/:id` editor route and `/api/candidate/projects` service contract.
- Public learner signup/login/catalog/empty-session flows removed.

### Phase 3 — IDE and terminal workspace — COMPLETED baseline

Delivered:

- File explorer and Monaco editor.
- Multiple open files/dirty state.
- Readme panel.
- xterm terminal and WebSocket connection.
- Preview iframe proxy.
- Timer and submit flow.
- Server-derived time-remaining display and expiry reload.

Debt:

- Automated coverage is absent.
- Terminal/session authorization and reconnect/error UX require hardening.
- Some large components need decomposition.

### Phase 4 — AI integration — IN PROGRESS

Delivered/partial:

- AI chat UI/history/service methods.
- Provider/model settings surfaces for OpenAI, OpenRouter, Anthropic, Google Gemini, and Custom.
- OpenRouter live model discovery and real connection testing through the authenticated recruiter endpoint.
- Provider-specific Test Connection errors are displayed safely, and an OpenRouter credential rejection is isolated from Mutex-session authentication.
- Fetched provider catalogs use a searchable, bounded-height model picker with selected and no-match feedback.
- Project-scoped provider drafts retain separate credentials/settings across provider switches and same-tab refresh; secret fields have explicit show/hide controls and drafts are cleared on logout/session expiry.
- Automatic model discovery now matches Test Connection key normalization, cancels stale responses, and reports final failure/empty-catalog state inline.
- Project create/update now carries `llmOptions`, so selected OpenRouter/provider configurations persist instead of disappearing after save.
- Separate numeric input/output candidate allowances are saved per option and bounded by provider model metadata.
- Action Model conditionally exposes MCP JSON, authenticated tool discovery, and explicit tool selection; text-only sends no tools.
- Owned-project skills ZIP upload is connected and the returned key is persisted on the option.
- Streaming and indexing concepts.
- Backend multi-provider/MCP support exists, including an OpenRouter runtime adapter.

Incomplete:

- Frontend streaming HTTP method/path/response does not match backend.
- Frontend LLM-settings endpoints drift from backend.
- Live end-to-end verification with a real MCP server and provider account remains environment-dependent; frontend build and focused lint pass, and backend compile/focused tests pass.

### Phase 5 — Recruiter platform — IN PROGRESS

Delivered/partial:

- Recruiter project dashboard.
- Project settings surface.
- Recruiter sidebar order `Projects` → `Manage Skills` → `Manage MCP Tools`.
- Protected `/recruiter/skills` and `/recruiter/mcp-tools` metadata libraries with add, search, project usage, and confirmation-backed cascade removal.
- Browser-persisted recruiter partitioning under `mutex-recruiter-resource-libraries`.
- Independent `assignments[projectId]` skill/tool selections, per-type/combined counts, management links, and unsaved-project guard in the project `Skills & MCP` tab.
- Scrollable short-screen sidebar and horizontally scrollable mobile project tab strip; rendered verification passes at 1440×1000 and 390×844.
- Resource management adds no backend endpoint or dependency and preserves project AI Settings as the only ZIP/MCP credential/runtime configuration path.
- File/test/candidate/LLM/recording/chat/approval UI.
- Project delete confirmation.

Incomplete/debt:

- Several service methods target missing/different backend endpoints.
- Resource libraries remain browser/device-local until a coordinated backend persistence contract exists.
- End-to-end recording/command approval needs hardening.

### Phase 6 — Platform admin and tenant admin — COMPLETED baseline

Delivered:

- Admin login/guard/account-management dashboard.
- Platform-admin and tenant-admin account administration in the platform console.
- Parallel initial loading of both account lists so summary cards and sidebar count badges are correct after direct entry/refresh.
- Tenant onboarding and tenant-scoped recruiter management in the tenant console.
- Removed recruiter administration from the platform-admin page and client service to enforce platform admin → tenant admin → recruiter ownership.
- Profile editing/account menu.

Debt:

- Admin API origin is hardcoded.
- Tenant route guard is not applied.

### Phase 7 — Shared authenticated dashboard arrangement — COMPLETED

Delivered:

- `WorkspaceShell` for recruiter, tenant-admin, and platform-admin dashboards.
- Fixed sidebar, sticky topbar, centered content, responsive drawer.
- Centralis-inspired arrangement only; Mutex theme preserved.
- Duplicate workspace card removed.
- Functional account menu, edit-profile dialog, and role logout.
- Canonical user-supplied Mutex PNG rendered through one shared component across dashboard/public/admin/onboarding/IDE brand locations.
- Browser title set to `Mutex — Real-world coding, proven talent`; application/installed name remains `Mutex`.
- Logo backing normalized to white on every surface; a reproducible generator now derives dedicated favicon PNGs, a multi-size ICO, Apple touch icon, manifest icons, and `site.webmanifest` from the canonical PNG.
- Browser-tab declarations now expose one versioned 32px Mutex PNG, while `BrowserIdentity` normalizes the same exact shared URL once at document startup; competing 16px/ICO head declarations and route-specific cache suffixes were removed.
- Production build, focused lint, optimized-output inspection, diff validation, and public/dist favicon hash verification pass. Target-browser visual confirmation remains pending.
- Comprehensive visual handoff in Design.md.

### Phase 7.1 — Practice product removal and fixed interview lifetime — COMPLETED

Delivered:

- Removed the practice learner identity, routes, pages, services, types, catalog, and signup/login flows.
- Removed platform-admin public challenge management and its template editor.
- Retained only platform admin, tenant admin, recruiter, and invite-only candidate roles.
- Candidate session navigation moved from `/practice/project/:id` to `/candidate/project/:id`.
- Candidate timer now displays backend-calculated time remaining for the fixed invitation deadline.
- Frontend production build passes after the role and route migration.

### Phase 8 — Screen proctoring and monitoring — IN PROGRESS

Available:

- Browser display capture.
- MediaRecorder chunk upload.
- WebRTC signaling paths.
- Recruiter recording list/view surfaces.

Required to complete:

- Strong authorization/ownership checks for signaling and recording access.
- Robust permission-denied/reconnect/failure UX.
- End-to-end multi-browser verification.
- Retention/privacy product policy.

### Phase 9 — Real-time collaboration — PLANNED

- Live code synchronization between candidate and recruiter.
- Presence/connection state.
- Conflict model and reconnect recovery.
- Audit trail decisions.

### Phase 10 — Analytics and evaluation — PLANNED

- Candidate performance summary.
- Test-result analytics.
- Session replay/recording navigation.
- Recruiter/admin reporting.
- Scoring/evaluation workflow.

### Phase 11 — Dark mode and tenant theming — PLANNED; EXPLICIT PRODUCT TASK REQUIRED

- Current theme must not be altered during unrelated work.
- Future phase requires a complete token system, contrast/accessibility review, editor/dashboard distinction, tenant override policy, and migration plan.

### Phase 12 — Production hardening — PLANNED/ONGOING DEBT

- Route-level code splitting.
- Frontend test pyramid.
- Contract tests/generated clients consideration.
- Error monitoring/telemetry.
- Secure deployment origins and WSS/HTTPS.
- Accessibility audit.
- Browser compatibility and performance budgets.

## Developer Workflow Milestones

- `COMPLETED`: backend local-JVM plus managed Atlas/Aiven runtime documented and live-health verified.
- `COMPLETED`: two-terminal full-stack startup contract.
- `COMPLETED`: anchor documentation expanded for future sessions.
- `COMPLETED`: shared workspace shell/account controls.
- `COMPLETED`: canonical logo and `Mutex` browser identity adoption across application surfaces and metadata.
- `COMPLETED`: reproducible white-backed PNG/ICO/touch/manifest icon generation and live/build asset verification.
- `COMPLETED`: single shared versioned browser-tab favicon URL across admin and non-admin routes; route-specific cache suffixes removed after they caused recruiter/admin tab divergence.
- `COMPLETED`: audited removal of unused Vite favicon, starter graphics, hero image, and standalone explorer debug artifact; production build remains green.
- `ACCEPTANCE PENDING`: user confirmation that the target browser now displays the same favicon on every route.
- `BLOCKED/DEBT`: consolidate all API origins.
- `BLOCKED/DEBT`: reconcile frontend/backend endpoint drift.
- `COMPLETED`: apply role-aware recruiter, tenant-admin, candidate-workspace, and admin route guards with valid-session public/login redirects.
- `COMPLETED`: recruiter-wide metadata libraries plus independent project assignment UI, safe cascade removal, and desktop/mobile rendered verification.
- `BLOCKED/DEBT`: add automated frontend tests.

## Priority Order for Next Dedicated Work

1. Contract reconciliation for AI/recruiter services.
2. Add automated routing/session tests and evaluate refresh/server-revocation requirements.
3. Admin and real-time origin consolidation.
4. High-value frontend tests.
5. Screen-proctoring security/reliability completion.
6. Bundle/code-splitting improvements.
7. Analytics and collaboration product work.

## Phase Verification Gates

For any phase increment:

- Route exists and resolves.
- Backend contract is verified.
- Role/ownership rules are verified.
- Loading, empty, error, success, and disabled states exist.
- Desktop/mobile behavior is checked.
- Design.md contract is preserved.
- `npm run build` passes.
- Relevant lint/tests pass or limitations are recorded.
- Anchors reflect current status accurately.

## Last Updated

2026-07-24
