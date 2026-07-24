# Mutex Web Service Product Requirements Document

> **Purpose:** Defines what the frontend must provide to each user type and the acceptance boundaries for current and planned behavior. Implementation status is recorded in `Phases.md`; technical structure is recorded in `Architecture.md`; visual behavior is governed by `Design.md`.

## Product Definition

Mutex is a B2B technical-interview platform centered on realistic codebases rather than isolated algorithm prompts. The browser client supports recruiter authentication, invite-only candidate access, role-based administration, a full IDE-like coding experience, AI-assistance controls, live terminal execution, monitoring/recording, and evaluation workflows.

## Product Principles

- Real codebase work is the core experience.
- Candidate work happens in one integrated browser workspace tied to a recruiter invitation.
- Recruiters control projects, candidates, permitted AI settings, tests, and review artifacts.
- Tenant admins manage recruiters belonging to their organization.
- Platform admins manage platform-admin accounts and onboard tenant admins. Tenant admins alone manage their recruiters, and recruiters alone invite candidates.
- Every visible action should have real behavior; placeholder controls must be clearly tracked and not multiplied.
- The Mutex visual identity is stable unless an explicit redesign is requested.
- Backend authorization is authoritative; frontend guards improve UX but never replace server checks.

## User and Role Model

### Visitor

- Can view landing page.
- Can open recruiter login.
- Can open candidate interview link.
- Can open tenant onboarding link when carrying a valid token.
- Cannot access protected data without JWT.

### Candidate

- Enters through recruiter project link.
- Requests/verifies project-specific OTP.
- Receives candidate JWT/session identity.
- Uses only the assigned session within the invitation's fixed time/access constraints.
- Sees server-derived time remaining; when it reaches zero the workspace transitions to the expired state.
- May share screen/record chunks when configured.
- Can exchange interview chat messages.

### Recruiter

- Logs in with company email/password.
- Lists and manages owned projects.
- Maintains recruiter-wide skill and MCP-tool metadata libraries.
- Chooses resources independently for each saved project; catalog membership never implies project enablement.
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
- Manages admin users.
- Creates/edits tenant-admin accounts and logos.
- Does not list, create, edit, or remove recruiter accounts.
- Edits own display name and signs out.

## Information Architecture Requirements

### Public routes

- `/` landing.
- `/login` for recruiter with direct tenant-admin role query.
- `/interview/:projectId`.
- `/tenant-admin/onboard?token=...`.
- `/admin/login`.

### Authenticated dashboard routes

- `/recruiter`.
- `/recruiter/skills`.
- `/recruiter/mcp-tools`.
- `/tenant-admin`.
- `/admin`.

### Specialized workspaces

- `/candidate/project/:id` full-screen invite-scoped IDE.
- `/recruiter/projects/:id/settings` project management.

### Navigation acceptance

- Unknown paths redirect safely to `/`.
- Protected areas should not render protected data without valid auth.
- Navigation items must resolve to implemented state/views/routes.
- Shared dashboard roles use the same high-level shell while retaining role-specific content.

## Functional Requirements

### Authentication and session

- Validate required credential fields before request.
- Persist recruiter, tenant-admin, and platform-admin sessions for at most 30 days, bounded by the signed JWT expiry.
- Persist candidate auth for at most 24 hours while still enforcing the usually shorter server-provided interview deadline.
- Reuse a valid persisted session across reloads, direct revisits, client navigation, and browser Back; do not display login again while that role session is active.
- Attach correct JWT to REST requests.
- Clear the relevant store on explicit logout, local/JWT expiry, or authoritative unauthorized response.
- Keep admin and ordinary user sessions separate.
- Redirect an authenticated recruiter/tenant admin away from `/` and `/login` to its role home; redirect an authenticated admin away from `/admin/login` to `/admin`.
- Candidate OTP send/verification provides loading/error/success feedback and is tied to an active project invitation.
- Tenant onboarding rejects missing token and validates password confirmation/minimum length.

### Profile/account controls

- Top-right initials open account menu on every standard authenticated dashboard.
- Menu shows name, email, role label, Edit profile, and Sign out.
- Edit profile persists trimmed display name and refreshes visible name/initials immediately.
- Login email is read-only in compact profile flow.
- Sign out clears correct store and redirects to role-appropriate public/login page.
- The authenticated Mutex brand control returns to the current role home instead of the public landing page.
- Menu/dialog support pointer, keyboard, Escape, and outside-click behavior.

### IDE/session

- Load session metadata and elapsed time.
- Load/render file tree and file content.
- Open multiple files and mark dirty edits.
- Save file content to running session/container.
- Render project readme/instructions.
- Provide interactive xterm terminal with reconnect behavior.
- Provide preview iframe through backend proxy.
- Display backend-calculated remaining seconds and expire/reload at zero.
- Provide AI chat/history/streaming when backend contract is valid.
- Submit project, show progress/result summary, and prevent accidental submission.
- Respect access revocation and the fixed candidate deadline returned by backend.

### Recruiter project management

- List owned projects with status, tests, dates, and delete confirmation.
- Create/update project metadata.
- Upload project ZIP and skill ZIP where supported.
- Browse/edit/delete project files.
- Configure test cases.
- Fetch LLM provider models and persist candidate LLM settings securely through backend.
- Offer OpenRouter as a first-class provider in recruiter AI Settings. A recruiter supplies an OpenRouter API key, loads the current model catalog, selects a provider-qualified model slug, and saves that option with the owned project.
- The model selector must support case-insensitive searching across the fetched provider catalog so recruiters can find long or provider-qualified model IDs without scanning the entire list.
- AI Settings must retain an independent in-progress draft for every provider during provider switching and same-tab page refresh, including credentials, custom endpoint/secret, selected model, capabilities, separate input/output candidate allowances, MCP JSON, selected tools, and an existing skills key. Restored credentials trigger a fresh model request; tool catalogs and unsaved file objects are never treated as persisted.
- API-key and secret fields are masked by default and provide an accessible explicit show/hide control. Logout or account-session expiry must clear all browser-held provider drafts.
- Entering or restoring a provider key must automatically fetch models after debounce using the trimmed value. Obsolete in-flight requests must not overwrite the active provider, and a final automatic failure must be visible inline with Test Connection available as the explicit retry.
- Test Connection must perform the authenticated backend model-discovery request; it must not report a timer-based/fake success.
- Test Connection must display sanitized actionable provider feedback and must not terminate a valid Mutex session when the external provider rejects its own API key.
- Invite valid candidate emails, list access, and revoke access.
- Display recordings/candidate recording lists and playable URLs/files.
- Display chat and command approval requests.
- Never return backend-persisted provider secrets/API keys. The only revealable value is the recruiter-entered draft retained for the current authenticated browser tab.

### Recruiter resource management

- The recruiter sidebar order is `Projects` → `Manage Skills` → `Manage MCP Tools`.
- `Manage Skills` opens a recruiter-wide skill library; `Manage MCP Tools` opens a recruiter-wide MCP-tool library.
- Both libraries support add, case-insensitive search by name/description, project usage counts, and removal.
- New resources become available to every project in that recruiter/browser catalog but remain unselected in every project.
- Every saved project's `Skills & MCP` settings tab renders independent skill and tool checkboxes. A choice in one project must never affect another project.
- Project settings displays separate selected counts, a combined tab count, an unsaved-project guard, and direct links back to each management page.
- Removal requires an explicit confirmation that names the affected project count. Confirming removes the resource from the library and clears its assignment ID from all projects without changing unrelated selections.
- Catalog storage is metadata-only: name, description, generated ID, creation time, recruiter partition, project ID, and selected IDs. It must never store skill ZIPs, MCP JSON/environment values, credentials, provider keys, or executable tool schemas.
- The feature preserves existing backend contracts and adds no frontend dependency or backend endpoint. Until a server registry is designed, `mutex-recruiter-resource-libraries` is browser/device-local and does not synchronize across machines.
- The shared sidebar must scroll vertically on short/mobile screens. Desktop and approximately 390×844 verification must prove all three recruiter navigation items remain visible/clickable and project tabs/resources do not create document overflow.

### Tenant administration

- Load own sanitized tenant profile.
- List only recruiters belonging to tenant.
- Create recruiter with name/email/password.
- Soft-remove recruiter with explicit confirmation.
- Display verified/unverified status and join date.

### Platform administration

- Separate protected login/session.
- List/add/edit/remove admin users; cannot self-delete per backend rule.
- List/create/edit tenant admins with email/phone/company/logo.
- Load platform-admin and tenant-admin totals on initial dashboard entry. Refreshing `/admin` must not leave the tenant-admin count at zero until its navigation item is clicked.
- Do not expose recruiter-management tabs, counts, forms, actions, or `/api/admin/recruiters` requests.
- Preserve the delegated hierarchy: platform admin onboards tenant admin; tenant admin onboards recruiter; recruiter invites candidates.
- Preserve sanitized responses without password hashes.

### AI and indexing

- Support configured provider/model options and public option metadata.
- OpenRouter uses the backend OpenAI-compatible adapter at `https://openrouter.ai/api/v1`; the browser never calls that origin directly.
- Stream assistant response progressively.
- Load/clear chat history.
- Trigger indexing and surface indexing state before project share.
- Provider credentials are sent only to secured backend endpoints and stored encrypted there.
- MCP/skill configuration is advanced functionality and must not leak secrets.
- Text Generation alone never enables or sends tools. Action Model reveals a tools configuration flow, requires successful MCP discovery plus explicit tool selection, and persists only the selected tool names for backend enforcement.
- Recruiters set separate cumulative candidate input/output allowances, bounded by backend model metadata. These settings must affect provider runtime through backend database/Redis enforcement, not merely UI display.
- Recruiters may upload a ZIP-based skills configuration only for an already saved, owned challenge.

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
- The browser document exposes one versioned 32×32 Mutex favicon candidate. Static and runtime identity use the exact same cache URL for admin, recruiter, tenant-admin, candidate, and public routes so tabs cannot retain route-specific icons.
- In-app recruiter branding must continue rendering `src/assets/logo.png` through `BrandLogo`; it must never render a favicon, Apple touch icon, ICO, or manifest derivative in the application shell.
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

- Refresh-token rotation and server-side JWT denylisting are not implemented; the current contract is a fixed 30-day employee token with client clearing on logout/expiry/401.
- Some navigation/actions are placeholders.
- AI/recruiter service contract drift exists.
- No automated frontend tests.
- Large bundle advisory.
- Full lint baseline is not green.
- Full lint currently measures 116 errors and 17 warnings in pre-existing source; this remains dedicated remediation work rather than a release claim.
- Real-time/security hardening and analytics are incomplete.
- The single-icon route synchronizer and optimized asset output are verified in code/build. Visible target-browser refresh remains an acceptance check and never permits substituting another mark.
- Recruiter resource libraries are browser-local metadata and are not yet account-synchronized by the backend.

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

2026-07-24
