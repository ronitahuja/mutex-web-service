# Mutex Web Service Product Requirements Document

> **Purpose:** Defines what the frontend must provide to each user type and the acceptance boundaries for current and planned behavior. Implementation status is recorded in `Phases.md`; technical structure is recorded in `Architecture.md`; visual behavior is governed by `Design.md`.

## Product Definition

Mutex is a B2B/B2C coding-practice and technical-interview platform centered on realistic codebases rather than isolated algorithm prompts. The browser client must support public discovery/authentication, role-based administration, candidate invitations, a full IDE-like coding experience, AI assistance controls, live terminal execution, monitoring/recording, and evaluation workflows.

## Product Principles

- Real codebase work is the core experience.
- Candidate/practice work should happen in one integrated browser workspace.
- Recruiters control projects, candidates, permitted AI settings, tests, and review artifacts.
- Tenant admins manage recruiters belonging to their organization.
- Platform admins manage public challenges, tenant accounts, and platform administrators.
- Every visible action should have real behavior; placeholder controls must be clearly tracked and not multiplied.
- The Mutex visual identity is stable unless an explicit redesign is requested.
- Backend authorization is authoritative; frontend guards improve UX but never replace server checks.

## User and Role Model

### Visitor

- Can view landing page.
- Can choose practice or recruiter login entry.
- Can access practice signup.
- Can open candidate interview link.
- Can open tenant onboarding link when carrying a valid token.
- Cannot access protected data without JWT.

### Practice user

- Registers with profile fields and verifies email OTP.
- Logs in with email/password.
- Browses public active templates.
- Filters/searches catalog.
- Starts a session from a template or creates an empty session.
- Uses IDE, terminal, AI, timer, preview, and submission features.
- Edits display name and signs out.

### Candidate

- Enters through recruiter project link.
- Requests/verifies project-specific OTP.
- Receives candidate JWT/session identity.
- Uses assigned session within time/access constraints.
- May share screen/record chunks when configured.
- Can exchange interview chat messages.

### Recruiter

- Logs in with company email/password.
- Lists and manages owned projects.
- Creates/configures project metadata and codebase.
- Defines tests and AI settings.
- Shares projects with candidate emails and revokes access.
- Reviews candidate recordings and chats.
- Receives/acts on command approval notifications.
- Edits display name and signs out.

### Tenant administrator

- Is created by platform admin and receives onboarding link.
- Sets password and activates account.
- Logs in through tenant-admin role entry.
- Views own organization profile.
- Creates/removes recruiter accounts scoped to the tenant.
- Edits own display name and signs out.

### Platform administrator

- Uses separate admin login/session.
- Manages public practice challenges/templates.
- Manages admin users.
- Creates/edits tenant-admin accounts and logos.
- Uses protected template editor.
- Edits own display name and signs out.

## Information Architecture Requirements

### Public routes

- `/` landing.
- `/login` with practice/recruiter selection and direct tenant role query.
- `/signup/practice`.
- `/interview/:projectId`.
- `/tenant-admin/onboard?token=...`.
- `/admin/login`.

### Authenticated dashboard routes

- `/practice`.
- `/recruiter`.
- `/tenant-admin`.
- `/admin`.

### Specialized workspaces

- `/practice/project/:id` full-screen IDE.
- `/recruiter/projects/:id/settings` project management.
- `/admin/templates/:id` template editor.

### Navigation acceptance

- Unknown paths redirect safely to `/`.
- Protected areas should not render protected data without valid auth.
- Navigation items must resolve to implemented state/views/routes.
- Shared dashboard roles use the same high-level shell while retaining role-specific content.

## Functional Requirements

### Authentication and session

- Validate required credential fields before request.
- Persist successful sessions across reloads.
- Attach correct JWT to REST requests.
- Clear relevant store and redirect on unauthorized response.
- Keep admin and ordinary user sessions separate.
- OTP verification and resend provide loading/error/success feedback.
- Candidate OTP is tied to a project invitation.
- Tenant onboarding rejects missing token and validates password confirmation/minimum length.

### Profile/account controls

- Top-right initials open account menu on every standard authenticated dashboard.
- Menu shows name, email, role label, Edit profile, and Sign out.
- Edit profile persists trimmed display name and refreshes visible name/initials immediately.
- Login email is read-only in compact profile flow.
- Sign out clears correct store and redirects to role-appropriate public/login page.
- Menu/dialog support pointer, keyboard, Escape, and outside-click behavior.

### Practice catalog

- Load public templates from backend.
- Show loading, empty, and populated states.
- Filter by difficulty, category, language, and text search.
- Starting a template creates a session and navigates to IDE.
- Creating an empty project validates name/description and navigates to IDE.

### IDE/session

- Load session metadata and elapsed time.
- Load/render file tree and file content.
- Open multiple files and mark dirty edits.
- Save file content to running session/container.
- Render project readme/instructions.
- Provide interactive xterm terminal with reconnect behavior.
- Provide preview iframe through backend proxy.
- Persist elapsed timer periodically/at appropriate lifecycle events.
- Provide AI chat/history/streaming when backend contract is valid.
- Submit project, show progress/result summary, and prevent accidental submission.
- Respect access revocation and candidate expiry returned by backend.

### Recruiter project management

- List owned projects with status, tests, dates, and delete confirmation.
- Create/update project metadata.
- Upload project ZIP and skill ZIP where supported.
- Browse/edit/delete project files.
- Configure test cases.
- Fetch LLM provider models and persist candidate LLM settings securely through backend.
- Invite valid candidate emails, list access, and revoke access.
- Display recordings/candidate recording lists and playable URLs/files.
- Display chat and command approval requests.
- Never expose provider secrets/API keys after persistence.

### Tenant administration

- Load own sanitized tenant profile.
- List only recruiters belonging to tenant.
- Create recruiter with name/email/password.
- Soft-remove recruiter with explicit confirmation.
- Display verified/unverified status and join date.

### Platform administration

- Separate protected login/session.
- List public templates including inactive.
- Toggle active/archive state.
- Create/edit/delete templates and test cases.
- Upload and inspect template ZIP files.
- List/add/edit/remove admin users; cannot self-delete per backend rule.
- List/create/edit tenant admins with email/phone/company/logo.
- Preserve sanitized responses without password hashes.

### AI and indexing

- Support configured provider/model options and public option metadata.
- Stream assistant response progressively.
- Load/clear chat history.
- Trigger indexing and surface indexing state before project share.
- Provider credentials are sent only to secured backend endpoints and stored encrypted there.
- MCP/skill configuration is advanced functionality and must not leak secrets.

### Terminal and execution

- Open isolated terminal for session.
- Render output and forward input.
- Run tests and show public test outcomes without leaking private expectations.
- Recruiter command approval is required for commands backend classifies unsafe.
- Preview proxy supports embedded project app.
- UI handles container startup/error/reconnect states clearly.

### Proctoring and communication

- Ask for browser screen-sharing permission when enabled.
- Signal candidate/recruiter WebRTC peers.
- Upload recording chunks and complete recording.
- Recruiter can list/review completed recordings for owned projects.
- Candidate/recruiter chat is ordered and sender-labelled.

## Visual and Interaction Requirements

- Full requirements are mandatory in `Design.md`.
- Product identity uses the supplied canonical `src/assets/logo.png` everywhere a Mutex brand mark is shown. Browser/tab/application name is `Mutex`; favicon, shortcut-icon, touch-icon, and installed-app assets are generated only from that same source image.
- Browser metadata uses the title `Mutex — Real-world coding, proven talent`, application names `Mutex`, the established product description, and Mutex orange `#f97316` as the theme color.
- Browser-icon output consists of dedicated 16×16 and 32×32 PNGs, a multi-size ICO, a 180×180 Apple touch icon, 192×192 and 512×512 manifest icons, and `site.webmanifest`. Transparent source regions are composited on white so the mark remains white-and-orange at browser-icon sizes.
- Visible wordmark remains lowercase `mutex`; title-case `Mutex` is used in browser metadata and prose. Feature coding icons must not be mistaken for or substituted as the product logo.
- Dashboard theme: orange brand/actions, charcoal sidebar, light gray canvas, white surfaces, neutral typography/borders.
- IDE remains a separate dark VS Code-like workspace.
- Primary actions remain orange.
- Standard dashboards share fixed-sidebar/sticky-topbar shell and responsive drawer.
- No duplicate role/workspace card below logo.
- Brand asset preserves square aspect ratio, established wrapper sizes/radii, and accessible adjacent wordmark/link labels across public, authenticated, admin, onboarding, and IDE surfaces.
- All product-mark placements provide a white backing so transparent logo regions remain white and the visual stays white-and-orange on both light and dark page surfaces.
- Public/auth and dense specialized workspaces may retain purpose-built layouts.
- Loading, empty, success, error, disabled, read-only, hover, focus, and destructive states must be designed explicitly.

## Accessibility Requirements

- Semantic buttons/links/forms.
- Accessible labels for icon controls.
- Keyboard access and visible focus.
- Dialog semantics and Escape/backdrop handling.
- Menu semantics and expanded state.
- Text/status must not rely only on color.
- Loading/disabled states must be perceivable.
- Responsive controls remain reachable without horizontal loss.

## Security and Privacy Requirements

- Never expose JWTs, passwords, OTPs, API keys, encryption keys, recording paths, or `.env` values in UI/logs/docs.
- Use HTTPS/WSS in deployed environments.
- Backend role/ownership checks are authoritative.
- Client stores only minimum session identity/token required by current architecture.
- Email/password changes require a dedicated verified security flow; compact profile dialog cannot change them.
- Destructive actions require confirmation proportional to impact.
- Candidate recordings and chats must be accessible only to authorized project participants/owners.

## Reliability and Performance Requirements

- Avoid duplicate submissions/mutations while saving.
- Abort/cleanup Fetch, WebSocket, WebRTC, media recorder, EventSource, interval, and terminal resources on unmount.
- Recover from transient WebSocket disconnection with bounded/reasonable reconnect behavior.
- Prevent React Query refetch churn; use stable query keys and invalidation.
- Target route-level code splitting because the current bundle exceeds Vite's 500 kB advisory.
- Large code/file/recording operations should show progress and errors.

## Local Development Acceptance

- Complete app starts with backend `./run.sh` and frontend `npm run dev` in two terminals.
- Frontend uses `VITE_API_BASE_URL` with local fallback for ordinary integrations.
- Backend remains at port `8080` for standard development.
- Frontend does not start or configure infrastructure. Backend data dependencies are managed Atlas/Aiven services; only on-demand code-execution containers remain a backend Docker concern.
- No backend Aiven credential, Redis URI, Kafka password, encoded Kafka CA, or launcher-generated CA certificate may enter frontend source, environment, public assets, build output, or documentation.
- REST, SSE, preview, terminal WebSocket, and screen signaling all resolve to the same intended backend origin.

## Cross-Service Contract Acceptance

- HTTP method, path, query/path names, request payload, response envelope, and auth role match backend implementation.
- `ApiResponse<T>` is unwrapped consistently where backend wraps it; raw Flux/list/resource responses remain correctly handled.
- Frontend/backend changes are coordinated when a contract differs.
- Known mismatches listed in Architecture/Memory are not considered accepted functionality until fixed and verified.

## Current Limitations

- Route guards are inconsistent outside admin.
- Some navigation/actions are placeholders.
- AI/recruiter service contract drift exists.
- No automated frontend tests.
- Large bundle advisory.
- Full lint baseline is not green.
- Full lint currently measures 116 errors and 17 warnings in pre-existing source; this remains dedicated remediation work rather than a release claim.
- Real-time/security hardening and analytics are incomplete.
- The generated favicon files and live dev-server responses have been byte-verified, but the user's current browser continued displaying its previously cached favicon. Treat visual favicon refresh as unresolved browser/cache behavior, not permission to substitute another mark.

## Out of Scope Without Explicit Request

- Theme redesign or importing another product's visual identity.
- Email/password account-security changes.
- New third-party component system.
- Infrastructure ownership in frontend.
- Dark mode implementation.
- Production deployment topology changes.

## Definition of Done for a Frontend Feature

- User journey works with real backend behavior or explicitly scoped mock.
- All affected roles/routes/responsive states are handled.
- Loading/empty/error/success/disabled states exist.
- Auth/ownership/privacy constraints remain correct.
- UI matches Design.md.
- Service contract matches backend.
- Appropriate build/lint/tests pass or exact blockers are reported.
- Anchors are updated.

## Last Updated

2026-07-19
