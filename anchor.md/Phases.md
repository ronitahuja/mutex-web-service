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
- Responsive tenant login identity on phones, 48px form fields, and labelled
  keyboard/touch-safe password visibility controls on tenant and admin login.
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
- Opaque per-candidate invitation links: the page contains no email input; `Start test` sends the OTP to the database-mapped address, and verification returns the mapped project.
- Expired-link handling before OTP delivery and verification, with terminal `410 Gone` UI instead of wasting another code.
- Candidate-only project-session creation/resume.
- Recoverable post-OTP workspace setup: persisted candidate auth supports retry without consuming or requesting another code.
- Invitation-specific stale-session recovery: a candidate token from another interview can no longer bypass this link's OTP; the stable verification-required response returns the entry page to `Start test`, while the idempotent create call resumes a genuinely verified current invitation.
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
- AI mode is now mutually exclusive: Text Generation or Action Model. Action includes text responses plus an immediate registered-MCP-server modal and explicit tool allowlisting; authenticated discovery remains in Manage MCP Tools, and text-only sends no tools. Legacy dual selections normalize to Action Model in browser drafts/project display and at the backend write boundary.
- Owned-project skills ZIP upload is connected and the returned key is persisted on the option.
- Streaming and indexing concepts.
- Candidate AI message transport now uses the backend's authenticated POST SSE contract, decodes structured whitespace-safe chunk payloads, and surfaces real content or a sanitized error instead of treating the entire stream as one JSON response.
- Backend multi-provider/MCP support exists, including an OpenRouter runtime adapter.

Incomplete:

- Frontend LLM-settings endpoints drift from backend.
- Live end-to-end verification with a real MCP server and provider account remains environment-dependent; frontend build and focused lint pass, and backend compile/focused tests pass.

### Phase 5 — Recruiter platform — IN PROGRESS

Delivered/partial:

- Recruiter project dashboard.
- Project settings surface.
- Recruiter sidebar order `Projects` → `Manage Skills` → `Manage MCP Tools`.
- Protected `/recruiter/skills` and `/recruiter/mcp-tools` libraries with add, edit, search, project usage, and confirmation-backed cascade removal.
- Manage Skills ZIP ingestion with a 10 MB/250-file safety boundary, required `SKILL.md`, frontmatter/body parsing, normalized slug and slug-based initial name, editable description/instructions/file manifest, ZIP replacement, and duplicate name/slug prevention.
- Manage MCP Tools upgraded from free-form metadata to a tested stdio workflow: backend-hosted command/arguments, ephemeral masked environment values, authenticated live discovery, exact protocol-tool selection, and persisted verified metadata without secret values. Redundant transport and editable metadata-review controls were removed.
- Persisted recruiter-resource schema advanced to version 1; legacy free-form MCP entries remain editable but are safely deassigned and blocked from new project selection until verified.
- Browser-persisted recruiter partitioning under `mutex-recruiter-resource-libraries`.
- Skills and MCP management routes in the recruiter sidebar, with
  challenge-specific skills and MCP server/tool selection owned by AI Settings
  rather than a separate project resource tab.
- Scrollable short-screen sidebar and horizontally scrollable mobile project tab strip; rendered verification passes at 1440×1000 and 390×844, including the populated ZIP form and editable file rows.
- Skill resource management adds no backend endpoint or dependency and reuses existing JSZip. MCP management uses the authenticated backend registry: Project AI Settings loads registered servers, opens a responsive master-detail tool picker for Action Model, never requests environment values again, and writes only the chosen `mcpServerId` plus exact tool names.
- File/test/candidate/LLM/recording/chat/approval UI.
- Authenticated recruiter-wide notification polling with one persistent bell,
  candidate-message/unread history, approval history, sound cues, and working
  Approve/Reject actions. Focused chat/live-monitor decision controls remain.
- Immediate single-candidate invitation: Enter/`+` sends one normalized email, Invite All/browser staging is removed, persisted rows survive refresh, server-derived delivery/join status is displayed, duplicate active invites are blocked, failed delivery is retryable, pre-token rows expose an explicit secure-link upgrade, and list-load failures are not shown as empty.
- Project delete confirmation.

Incomplete/debt:

- Several service methods target missing/different backend endpoints.
- Skill libraries remain browser/device-local until a coordinated backend persistence contract exists; parsed skill descriptors persist, but raw ZIP/supporting-file contents are not retained by the library. MCP servers are now recruiter/tenant-scoped in the backend registry.
- MCP Streamable HTTP/OAuth remain future coordinated work. Stdio server registration, encrypted server-side connection storage, multi-tool selection, project `mcpServerId` references, and candidate-runtime reuse of the saved server environment are implemented.
- Screen-signalling peer authorization and terminal approval ownership are implemented. Query-token/origin/rate-limit hardening and live multi-browser resilience remain.

### Phase 6 — Platform admin and tenant admin — COMPLETED baseline

Delivered:

- Admin login/guard/account-management dashboard.
- Platform-admin and tenant-admin account administration in the platform console.
- Required tenant-admin name capture on platform create/edit, tenant-table
  visibility, and individual-name top-right identity in the tenant workspace.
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
- Logo backing is normalized to white on every surface; Apple touch/manifest metadata remains available for installed contexts.
- Browser-tab identity uses one generated Vite-managed 32px source. Runtime normalization keeps one candidate and adds a stable cache revision only on `/login`.
- Production build, lint, optimized-output inspection, and diff validation must pass. Target-browser visual confirmation remains pending.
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
- Candidate-driven MediaRecorder chunk upload independent of recruiter viewing, with unique serialized chunks, continuity across ordinary test submissions, and finalization only at Finish Test or timeout.
- WebRTC signaling paths with tab-local role-correct JWTs, ordered SDP/ICE processing, early-ICE queuing, and bounded sender/receiver reconnect.
- One candidate-row eye action with authoritative `LIVE`, `RECORDING`, and `NO RECORDING` outcomes. Eye click refreshes actual sender presence/session state; connected sender/effective `ACTIVE` controls live before recording lookup. Candidate and recruiter signalling automatically reconnect while capture remains live. Refresh/stopped capture blocks the candidate behind an explicit Resume gate because browser media cannot survive reload. Only without live can completed footage select playback.
- Live monitoring includes a visible whole-monitor Full screen control with browser Fullscreen API and viewport fallback, retaining chat and command approvals beside the video.
- Timer zero now flushes capture and calls one idempotent completion/stop endpoint; successful deadline completion renders Completed, while scheduled fallback expiry renders Expired for abandoned/offline attempts. Ordinary Submit runs tests without ending the session. Ended candidates retain the eye review action; live chat remains active-session only.

Required to complete:

- Replace WebSocket query-token transport, restrict origins, and bound signalling frames/rates.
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

- `COMPLETED`: route-level lazy loading with an accessible branded fallback;
  the production build no longer emits Vite's large-chunk advisory.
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
- `COMPLETED`: touch/manifest metadata remains separate from the browser tab icon.
- `COMPLETED`: restored the verified generated favicon used by admin after the direct full-logo approach was rejected.
- `COMPLETED`: `/login` now refreshes that same correct icon with a login-only stable revision while admin/recruiter retain the plain fingerprinted URL.
- `ACCEPTANCE PENDING`: user confirmation that the target browser now displays the same favicon on every route.
- `BLOCKED/DEBT`: consolidate all API origins.
- `BLOCKED/DEBT`: reconcile frontend/backend endpoint drift.
- `COMPLETED`: apply role-aware recruiter, tenant-admin, candidate-workspace, and admin route guards with valid-session public/login redirects.
- `COMPLETED`: recruiter-wide Skills/MCP management routes, safe removal, and
  desktop/mobile rendered verification; Project Settings no longer carries a
  duplicate resource-assignment tab.
- `COMPLETED`: recruiter Project Settings preparation lifecycle: Docker-free navigation/upload/file edits, full MongoDB project-index replacement after upload/edit/delete, single final-Save runtime preparation without re-indexing, accessible interaction/scroll lock, status-plus-positive-index-count polling, usable-index/runtime-gated single-email invitation, visible disabled state, and failed-state recovery; full lint and production build pass.
- `COMPLETED`: write-only project container environment editor with masked draft reveal, configured/replace/remove states, responsive layout, final-save persistence, and no secret rehydration into the browser.
- `COMPLETED`: candidate invitation lifecycle uses persistent backend access responses, single-email mutations, Invited/Joined/delivery states, finish/deadline-owned Completed At, refresh restoration, and focused backend lifecycle tests.
- `COMPLETED` (2026-07-31): candidate Submit is repeatable and opens a
  dismissible latest-results dialog without closing any workspace feature.
- `COMPLETED` (2026-07-31): a separate Finish Test action shows remaining
  time, requires acknowledgement, ends the attempt, clears candidate auth, and
  routes to the tenant-branded public completion page.
- `COMPLETED` (2026-07-31): Project Settings includes a Results tab with each
  candidate's latest passed/total count and elapsed time to latest submission.
- `COMPLETED` (2026-07-31): cross-device frontend polish covers public/auth,
  recruiter, skills, MCP, tenant-admin, admin-login, and candidate fallback
  surfaces down to 320 CSS pixels with no audited document overflow; the
  landing Platform bento now keeps Tenant-aware controls in the equal final
  laptop row instead of an orphaned row.
- `BLOCKED/DEBT`: add automated frontend tests.
- `BLOCKED/DEBT`: refresh the stale `.rr-skill-zip-input` selector in
  `verify-recruiter-ui.mjs` before citing that legacy harness as passing.

## Priority Order for Next Dedicated Work

1. Contract reconciliation for AI/recruiter services.
2. Add automated routing/session tests and evaluate refresh/server-revocation requirements.
3. Admin and real-time origin consolidation.
4. High-value frontend tests.
5. Screen-proctoring security/reliability completion.
6. Bundle performance budgets and regression monitoring.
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

2026-07-31

Delivered on 2026-07-25:

- Project Settings models combined indexing/runtime readiness, keeps intermediate wizard actions Docker-free, and requires the final Save before the one-email invitation action can proceed.
- Upload/save now waits for the backend's versioned READY project image and refreshes authoritative status.
- Candidate terminal provisioning is backend-only, one-container-per-session, and deadline-bound; frontend image/tag selection remains prohibited.
- Candidate terminal socket lifecycle is render-stable: callback refs prevent effect churn, one guarded socket may connect at a time, cleanup cancels the timer, and genuine disconnects retry once per five-second backoff.
- Gate: zero-error/zero-warning lint, production build, backend 67 tests, and clean diff checks.
- Delivered 2026-07-26: candidate countdown ticks are absolute-deadline based and server-corrected every 30 seconds; HTTP/WebSocket expiry overrides cached project data, stops capture, and terminates terminal retries.
- Delivered 2026-07-26: recruiter candidate-eye live/recording review is backed by duplicate-tolerant access and recording resolution without adding frontend duplicate rows or selectors.
- Delivered 2026-07-26: production responsive UI baseline. Every raw feature
  table was migrated to one typed data-table primitive with search, sort,
  pagination, semantic desktop rows, responsive cards, and complete state
  handling. Candidate actions no longer overflow; dashboard/form/modal/chat/IDE
  breakpoints cover tablet and phone widths. Full lint/build/diff checks and
  rendered 1440×1000 plus 390×844 regression verification pass.
- Delivered 2026-07-26: every page route now loads lazily behind one accessible
  orange loading state. The initial JavaScript fell from about 961 kB to
  283 kB, the editor/settings ship independently, and the Vite large-chunk
  advisory is gone.
- Delivered 2026-07-26: candidate AI chat renders safe GitHub-Flavored
  Markdown with responsive tables/code, isolated links, disabled raw HTML, and
  explicit image links. The renderer ships as its own lazy chunk; lint and the
  production build pass without a large-chunk advisory.
- Delivered 2026-07-26: candidate AI chat now has Mongo-backed threads, a
  history side sheet, real New chat behavior, progressive SSE display, a
  composer-level multi-model picker, close/reopen preservation, neutral focus
  treatment, and non-overlapping left-side recruiter chat.
- Delivered 2026-07-27: frontend project/skill archive contracts now use only
  `projectArchiveKey` and `skillArchiveKey`, the duplicate token-limit alias is
  removed, and no AWS/S3 runtime configuration or compatibility field remains.
- Delivered 2026-07-27: platform tenant create/edit now requires organization
  identity plus an allowlisted theme, edit mode displays the persisted logo
  instead of a misleading empty file control, and the tenant-admin workspace
  consumes the selected color through semantic UI tokens.
- Delivered 2026-07-28: every recruiter now resolves the same tenant-owned
  company name, logo, and allowlisted theme through a read-only branding
  contract. Recruiter account menus expose no Organization settings action;
  tenant admins manage the shared brand from the dedicated sidebar entry.
- Delivered 2026-07-28: tenant-admin Organization settings now update the same
  company name, supported logo, and allowlisted theme. Recruiter creation
  collects no temporary password; it creates a pending account, emails the
  shared activation form, and lets the recruiter choose the password.
- Delivered 2026-07-28: tenant-admin contracts now expose persisted `tenantId`
  and compose each independent admin identity with the shared organization
  settings. The account menu can update only the current admin's personal name,
  while Tenant settings changes render for every admin and recruiter assigned
  to that tenant.
- Delivered 2026-07-28: platform-admin tenant rows show tenant status, identify
  the only administrator without exposing an admin-count column, support whole-tenant
  activation/deactivation, and soft-remove tenant admins with a specific
  last-admin/deactivation warning. Frontend contracts include
  `numberOfAdmins` and `tenantActive`; pending tenants become active on their
  first successful tenant-admin login.
- Delivered 2026-07-28: extended the shared `DataTable` with combined
  search/filter/reset behavior and configured meaningful filters for every
  application table.
- Delivered 2026-07-28: authoritative tenant deactivation now clears
  tenant-admin, recruiter, and candidate auth through one shared
  `TENANT_INACTIVE` path. Session polling/focus checks catch idle pages,
  terminal/screen close `4008` stops reconnects, and all paths land on an
  accessible contact-administrator page.
- Delivered 2026-07-28: platform-admin, tenant-admin, and recruiter contracts
  now retain both `emailVerified` and `phoneVerified`, aligned with the
  backend's canonical verification metadata. Candidate OTP identity remains a
  separate invitation/session concept.
- Deferred future scope: optional phone verification UI and its verified
  backend workflow. It is intentionally not prioritized and `phoneVerified`
  must remain non-blocking until that phase is explicitly started.
- Delivered 2026-07-28: added a dedicated searchable/filterable Tenants data
  table with create/edit branding and lifecycle controls. Tenant-admin creation
  now selects an existing tenant through an accessible searchable dropdown;
  account edit keeps that assignment fixed and no longer edits shared tenant
  settings. Frontend lint and production build pass.
- Delivered 2026-07-28: converted every growing directory/history contract to
  backend-driven pagination. Shared tables use `serverPagination`; candidate,
  recruiter, admin, and tenant pages request only the visible page. Chat/AI
  histories load older pages and both project file explorers expose
  incremental 100-file loading. Frontend lint and production build pass with
  zero errors.

## Landing and deployment-origin refresh (delivered 2026-07-28)

- Replaced the outdated welcome screen with a complete product-led landing
  experience covering capabilities, workflow, recruiter/candidate
  experiences, transparent trust boundaries, final CTA, and real footer
  navigation.
- Removed public account entry from the landing header. Tenant accounts use
  their configured organization subdomain, while the apex experience retains
  the configured YouTube demo, AI-use analytics positioning,
  `Invite candidates` workflow language, a real contact form, and configured
  social destinations.
- Centralized REST, native Fetch, and WebSocket origins in `apiConfig.ts`,
  removing the hardcoded platform-admin backend origin.
- Preserved the canonical logo and Mutex color contract. Production preview
  inspection passed at 1440×1000 and exact 390×844 device emulation with no
  missing hash targets or horizontal overflow.
- Delivered 2026-07-31: balanced the seven Platform features into a three-track
  laptop/desktop bento (`2+1`, `1+2`, `1+1+1`), a paired two-track tablet
  layout, and a one-track phone layout. Tenant-aware controls now shares the
  equal final row with analytics and live review rather than sitting alone.
- Delivered 2026-07-31: hardened public/auth links and form controls, primary
  workspace actions, coarse-pointer icon controls, and candidate loading/error
  fallbacks for touch, keyboard, 320px phones, tablets, laptops, and desktop.
  Full lint/build/diff validation and dedicated route/device audits pass; the
  older recruiter browser harness still needs its renamed skill-input selector
  updated.
- Delivered 2026-07-29: added tenant-root frontend routing for
  `<subdomain>.<root-domain>` and `<subdomain>.localhost`, tenant-branded login
  context, and platform tenant subdomain create/edit fields. Backend
  Origin/Host enforcement remains authoritative.
