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
- Practice signup and OTP verification.
- Practice/recruiter/tenant login surface.
- Separate admin login.
- Zustand auth persistence and Axios interceptors.

Debt:

- Non-admin route guards are inconsistent.
- Recruiter signup client method has no backend mapping.
- Forgot-password UI has no complete flow.

### Phase 2 — Practice catalog and sessions — COMPLETED baseline

Delivered:

- Template catalog.
- Filtering/search.
- Template-based and empty session creation.
- Practice dashboard shell/account controls.

Debt:

- Discuss, Contest, Premium, and notifications are incomplete/placeholder experiences.

### Phase 3 — IDE and terminal workspace — COMPLETED baseline

Delivered:

- File explorer and Monaco editor.
- Multiple open files/dirty state.
- Readme panel.
- xterm terminal and WebSocket connection.
- Preview iframe proxy.
- Timer and submit flow.

Debt:

- Automated coverage is absent.
- Terminal/session authorization and reconnect/error UX require hardening.
- Some large components need decomposition.

### Phase 4 — AI integration — IN PROGRESS

Delivered/partial:

- AI chat UI/history/service methods.
- Provider/model settings surfaces.
- Streaming and indexing concepts.
- Backend multi-provider/MCP support exists.

Incomplete:

- Frontend streaming HTTP method/path/response does not match backend.
- Frontend LLM-settings endpoints drift from backend.
- End-to-end provider/skill/MCP verification is incomplete.

### Phase 5 — Recruiter platform — IN PROGRESS

Delivered/partial:

- Recruiter project dashboard.
- Project settings surface.
- File/test/candidate/LLM/recording/chat/approval UI.
- Project delete confirmation.

Incomplete/debt:

- Several service methods target missing/different backend endpoints.
- Route guard not applied.
- End-to-end recording/command approval needs hardening.

### Phase 6 — Platform admin and tenant admin — COMPLETED baseline

Delivered:

- Admin login/guard/dashboard/template editor.
- Public challenge/admin/tenant administration.
- Tenant onboarding and recruiter management.
- Profile editing/account menu.

Debt:

- `/admin/projects/new` route is missing.
- Admin API origin is hardcoded.
- Tenant route guard is not applied.

### Phase 7 — Shared authenticated dashboard arrangement — COMPLETED

Delivered:

- `WorkspaceShell` for four standard dashboard roles.
- Fixed sidebar, sticky topbar, centered content, responsive drawer.
- Centralis-inspired arrangement only; Mutex theme preserved.
- Duplicate workspace card removed.
- Functional account menu, edit-profile dialog, and role logout.
- Canonical user-supplied Mutex PNG rendered through one shared component across dashboard/public/admin/onboarding/IDE brand locations.
- Browser title set to `Mutex — Real-world coding, proven talent`; application/installed name remains `Mutex`.
- Logo backing normalized to white on every surface; a reproducible generator now derives dedicated favicon PNGs, a multi-size ICO, Apple touch icon, manifest icons, and `site.webmanifest` from the canonical PNG.
- Browser declarations use new Mutex-specific PNG paths first and retain the ICO shortcut path. The generated/live files are verified, but the user's browser continued showing a stale icon, so browser-visible favicon refresh remains an unresolved cache observation.
- Comprehensive visual handoff in Design.md.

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
- `COMPLETED`: audited removal of unused Vite favicon, starter graphics, hero image, and standalone explorer debug artifact; production build remains green.
- `BLOCKED/DEBT`: target-browser favicon remained stale despite correct new asset paths and byte-verified server output; browser-specific cache verification is deferred at the user's request.
- `BLOCKED/DEBT`: consolidate all API origins.
- `BLOCKED/DEBT`: reconcile frontend/backend endpoint drift.
- `BLOCKED/DEBT`: apply non-admin route guards.
- `BLOCKED/DEBT`: add automated frontend tests.

## Priority Order for Next Dedicated Work

1. Contract reconciliation for AI/recruiter services.
2. Role-aware routing/auth hardening.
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

2026-07-19
