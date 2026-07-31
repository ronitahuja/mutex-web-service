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
- Sees server-derived time remaining; when it reaches zero the workspace closes,
  recording flushes, and an authenticated idempotent API completes the attempt
  and ends the candidate runtime.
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
- Edits tenant company name, logo, and allowlisted theme for every recruiter
  workspace in the tenant.
- Invites/removes recruiter accounts scoped to the tenant. Recruiter creation
  takes name/email only; the recruiter receives a limited onboarding link and
  chooses their own password.
- Edits own display name and signs out.

### Platform administrator

- Uses separate admin login/session.
- Manages admin users.
- Creates/edits tenant-admin accounts and logos.
- Does not list, create, edit, or remove recruiter accounts.
- Edits own display name and signs out.

## Information Architecture Requirements

### Public routes

- `/` apex landing with no sign-in action; tenant-subdomain `/` routes to login.
- `/login` only on a configured tenant subdomain, for recruiter with direct
  tenant-admin role query.
- `/interview/:invitationToken`.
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
- Preserve backend `emailVerified` and `phoneVerified` status in platform-admin,
  tenant-admin, and recruiter contracts without letting the client author
  either field.
- Future scope: add optional profile-based phone verification after current
  product priorities. Until that explicit phase, `phoneVerified` is
  informational only and must not gate authentication or product workflows.
- Clear the relevant store on explicit logout, local/JWT expiry, or authoritative unauthorized response.
- Treat tenant deactivation as authoritative for tenant admins, recruiters, and
  candidates, including a candidate already taking a challenge. Clear the
  ordinary session, stop real-time reconnect, and show a dedicated
  contact-administrator state. Validate an otherwise-idle authenticated page
  initially, on focus, and on a bounded interval.
- Keep admin and ordinary user sessions separate.
- Redirect an authenticated recruiter/tenant admin away from `/` and `/login` to its role home; redirect an authenticated admin away from `/admin/login` to `/admin`.
- Candidate OTP send/verification provides loading/error/success feedback and is tied to an active, usable project invitation. HTTP `410 Gone` at send, verification, or session setup replaces the form/retry controls with a dedicated expired-link state. After verification succeeds, other workspace setup failures must expose a retry that reuses the valid candidate JWT rather than resubmitting the consumed OTP.
- Candidate entry never asks for an email. The opaque invitation token identifies the server-side project/email access mapping. The first screen shows `Start test`; clicking it requests an OTP for the mapped address, and OTP verification returns the mapped project ID before the idempotent session-create call.
- Candidate JWTs carry server-issued tenant/project/access scope, but current
  invitation access/session/deadline records remain authoritative. If
  workspace setup returns `CANDIDATE_VERIFICATION_REQUIRED`, clear the stale
  candidate login and return to `Start test` so a new token-scoped OTP can be
  requested instead of leaving the candidate on a `403`.
- A candidate workspace URL is not a login credential. Keep its opaque invitation token only in tab-scoped session storage so JWT expiry/`401` can return to token-scoped OTP verification; never persist that invitation bearer in long-lived local storage. A bare workspace URL without invitation context must show verification guidance instead of silently redirecting home or accepting email/project inputs.
- Recruiter archive payloads use `projectArchiveKey` and `skillArchiveKey`; no AWS/S3-named compatibility fields are sent or accepted by the frontend.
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
- Keep one terminal socket per mounted candidate session. Ordinary editor renders and callback identity changes must not recreate it; a genuine close uses one visible five-second reconnect timer.
- Provide preview iframe through backend proxy.
- Display backend-calculated remaining seconds and expire/reload at zero.
- Provide authenticated AI chat/history through the backend POST SSE contract; render assistant content with exact whitespace, preserve loading/error feedback, and reject a successful-but-empty stream.
- Submit tests repeatedly until the fixed deadline, show a dismissible
  progress/result summary, and keep the workspace active after every ordinary
  submission.
- Finish the test through a separate confirmed action that shows remaining
  time, explains that the attempt will end, and requires acknowledgement.
- After confirmed Finish Test, clear candidate authentication and replace
  navigation with a public tenant-branded thank-you page stating that the
  submission was received and the recruiter will reach out. Never redirect the
  candidate to recruiter or tenant login.
- Respect access revocation and the fixed candidate deadline returned by backend.

### Recruiter project management

- List owned projects with status, tests, dates, and delete confirmation.
- Create/update project metadata.
- Clicking New Challenge must persist a recruiter-owned backend `DRAFT` before
  the wizard opens. Every safe authoring change must autosave to that draft so
  refresh, back navigation, or a later request error can be resumed from the
  challenge list; browser reload persistence remains a newer-edit fallback.
- Upload project ZIP and skill ZIP where supported.
- Browse/edit/delete project files.
- Paste optional dotenv configuration beside Starter Files. Values are masked by default, remain browser-memory-only until save, are sent through a write-only field, and are never rehydrated from project reads. Recruiters can replace the complete configuration or explicitly remove it on the final Save.
- Configure test cases.
- Fetch LLM provider models and persist candidate LLM settings securely through backend.
- Offer OpenRouter as a first-class provider in recruiter AI Settings. A recruiter supplies an OpenRouter API key, loads the current model catalog, selects a provider-qualified model slug, and saves that option with the owned project.
- The model selector must support case-insensitive searching across the fetched provider catalog so recruiters can find long or provider-qualified model IDs without scanning the entire list.
- AI Settings must retain an independent in-progress draft for every provider during provider switching and same-tab page refresh, including credentials, custom endpoint/secret, selected model, capabilities, separate input/output candidate allowances, the selected MCP server ID/tool names, and an existing skills key. Raw MCP connection JSON/environment values remain absent from browser storage; registered tool catalogs are reloaded from the authenticated backend and unsaved file objects are not persisted. Restored credentials trigger a fresh model request.
- API-key and secret fields are masked by default and provide an accessible explicit show/hide control. Logout or account-session expiry must clear all browser-held provider drafts.
- Entering or restoring a provider key must automatically fetch models after debounce using the trimmed value. Obsolete in-flight requests must not overwrite the active provider, and a final automatic failure must be visible inline with Test Connection available as the explicit retry.
- Test Connection must perform the authenticated backend model-discovery request; it must not report a timer-based/fake success.
- Test Connection must display sanitized actionable provider feedback and must not terminate a valid Mutex session when the external provider rejects its own API key.
- Invite valid candidate emails one at a time from the email field: Enter or `+` immediately performs the invitation mutation. Do not stage emails in browser memory and do not expose Invite All.
- Persisted candidate access rows must reload after page refresh and show server-owned `Sending`, `Invited`, `Joined`, delivery-failure, or revoked state with Invited At, Joined At, and Completed At timestamps. Completed At represents explicit Finish Test or deadline completion and remains empty/`—` after ordinary test submissions while the attempt is active. Adding a later candidate sends only that new email and preserves earlier candidates/statuses.
- Prevent duplicate active invitation submission in the browser without treating that check as authoritative. A failed delivery remains visible and retryable; an access-list failure must be distinguishable from a true empty list.
- Render pre-token unjoined access as `Link update required` with an explicit `Send secure link` action. This action upgrades only that candidate; loading or refreshing the list must never trigger email.
- List access and revoke access.
- Use the Candidates table eye action as the only recruiter monitoring/review entry. On every click it must refresh access and check actual `screenLive` sender presence plus effective session status before requesting recording metadata: connected sender or confirmed `ACTIVE` → `LIVE`; otherwise completed recording with persisted parts → `RECORDING`; otherwise → `NO RECORDING`. Candidate and recruiter signalling must use their own tab-local authenticated tokens, preserve SDP/ICE order, and reconnect while screen capture remains active. Refresh or stopped browser capture must require an explicit candidate Resume grant because no historical marker can preserve a destroyed media stream. Old footage for the same project/candidate must never override a current interview.
- Poll candidate access while the Candidates tab is open and render server-owned lifecycle status: ordinary Submit remains `JOINED`/active, `COMPLETED` follows explicit Finish Test or timer-zero completion, and `EXPIRED` represents elapsed attempts whose browser never completed the timeout call. Retain eye review for both ended states.
- Project Settings must expose a Results tab containing one row per candidate
  with candidate email, latest public tests passed/total, and elapsed time from
  invitation/test start to the latest submission. A later ordinary submission
  replaces those latest-result metrics without completing the attempt.
- Display one recruiter bell across recruiter pages. It must retain unread
  candidate messages and command approvals across refreshes, keep resolved
  approval history available for review, and allow a pending command to be
  approved or rejected from the notification surface. Focused Project
  Settings chat/live surfaces may repeat the active decision controls.
- Candidate recruiter chat must reconcile persisted history, show a numeric
  unread badge for recruiter messages, and retain read state across page
  refreshes. Incoming candidate/recruiter messages and new approval requests
  use one audible cue after browser audio is unlocked.
- The live candidate monitor must offer a visible Full screen control using whole-monitor browser fullscreen with viewport fallback. Live video, chat, and pending command decisions remain visible and actionable together.
- Never return backend-persisted provider secrets/API keys. The only revealable value is the recruiter-entered draft retained for the current authenticated browser tab.

### Recruiter resource management

- The recruiter sidebar order is `Projects` → `Manage Skills` → `Manage MCP Tools`.
- Every recruiter workspace must resolve company name, company logo, and theme
  from the recruiter tenant rather than a recruiter-local copy. Recruiters in
  one tenant must see the same branding.
- Every tenant-admin account receives a persisted `tenantId`; profile and shell
  rendering resolve the shared organization settings by that ID. Multiple
  tenant admins in one organization must see the same company name/logo/theme
  while each may edit only their own personal display name.
- Recruiter account settings may change only the shared tenant company name,
  logo, and allowlisted theme. Tenant-admin name/email/phone are visible but
  fixed in that organization modal.
- `Manage Skills` opens a recruiter-wide skill library; `Manage MCP Tools` opens a recruiter-wide MCP-tool library.
- Both libraries support add, edit, case-insensitive search, project usage counts, and removal.
- Adding a skill requires a valid ZIP containing `SKILL.md`. The browser must auto-populate a normalized skill slug, use that slug as the initial editable name, parse the frontmatter description and Markdown instructions, and list every included path relative to the skill root.
- Recruiters can edit slug, name, description, instructions, and populated file paths before adding the skill; after save, they can reopen the same resource, edit it, or replace the ZIP without changing its stable resource ID/project assignments.
- ZIP validation must reject unreadable/non-ZIP input, archives larger than 10 MB, more than 250 files, empty archives, unsafe absolute/`..` paths, and packages without `SKILL.md`. Duplicate names and duplicate skill slugs are not allowed within one recruiter library.
- Adding an MCP tool requires a tested server connection and a real tool returned by authenticated discovery; name and description alone are insufficient. The frontend supports the backend's current stdio contract with a server label, allowlisted `node`/`npx`/`python`/`python3` command, exact argument array, and optional environment variables.
- Command input is one process argument per line, not an arbitrary shell command. Reject more than 64 arguments, arguments over 2,048 characters/null bytes, duplicate/invalid environment names, missing test values, and obvious credentials embedded in arguments.
- Initial connection testing calls authenticated `POST /api/recruiter/llm/tools/discover`, shows the returned names/descriptions, and permits explicit selection of one or more tools. Saving registers the server through `/api/recruiter/mcp-servers`, encrypts its complete connection configuration on the backend, and retains the exact selected protocol tool names. Editing an unchanged registered server can rediscover with its saved encrypted configuration and must not require environment-value re-entry.
- Do not add a second metadata-review step, editable MCP display name/description, repeated protocol-name slug, or read-only transport field. Server label plus the authoritative discovered tool identity is sufficient.
- Environment values are masked/revealable during initial entry and must never enter browser storage. The authenticated backend encrypts the complete registered-server configuration at rest and returns only command/argument metadata, environment-variable names, selected tool descriptors, and a stable server ID. Editing displays blank value fields; an unchanged connection reuses the saved ciphertext, while changing command, arguments, variable names, or values requires a fresh test.
- Do not present unsupported transports as functional. Streamable HTTP/OAuth remain future backend work; the current frontend explicitly identifies stdio, server-side encrypted connection storage, and that its process launches on the Mutex backend host.
- Existing name/description-only MCP records must not retain implied permission. Migration keeps them available for correction, clears their project assignment IDs, labels them as requiring verification, and blocks new selection until live discovery supplies verified metadata.
- New resources become available to every project in that recruiter/browser catalog but remain unselected in every project.
- Project Settings must not duplicate Skills or MCP into a separate resource
  tab. Recruiters manage both catalogs from the left sidebar; each challenge's
  AI Settings persists only its own skills configuration and registered MCP
  server/exact-tool allowlist.
- Project settings displays separate selected counts, a combined tab count, an unsaved-project guard, and direct links back to each management page.
- Removal requires an explicit confirmation that names the affected project count. Confirming removes the resource from the library and clears its assignment ID from all projects without changing unrelated selections.
- Browser catalog storage contains common skill metadata and parsed skill descriptor `{ slug, instructions, files, sourceZipName }`. Registered MCP servers and their selected tool descriptors come from the authenticated backend registry; browser state may retain only a stable server ID and exact challenge allowlist, never raw ZIP bytes, supporting-file contents, browser `File` objects, MCP environment values, credentials, provider keys, or executable input schemas.
- Skills continue to reuse JSZip and the recruiter-local browser library. MCP registration uses the synchronized backend `/api/recruiter/mcp-servers` contract so a recruiter enters connection values once and can reuse that server across challenges and browser sessions.
- The shared sidebar must scroll vertically on short/mobile screens. Desktop and approximately 390×844 verification must prove all three recruiter navigation items remain visible/clickable, the skill ZIP/editor form stays inside the viewport, and project tabs/resources do not create document overflow.

### Tenant administration

- Load own sanitized tenant profile.
- List only recruiters belonging to tenant.
- Create recruiter with name/email only; the recruiter chooses a password from
  the emailed onboarding link.
- Soft-remove recruiter with explicit confirmation.
- Display verified/unverified status and join date.

### Platform administration

- Separate protected login/session.
- List/add/edit/remove admin users; cannot self-delete per backend rule.
- List/create/edit tenant organizations in a dedicated Tenants tab. Each row
  comes from one `tenant_settings` document and owns a unique subdomain,
  company name, logo, theme,
  and lifecycle actions.
- List/create/edit tenant admins separately with required individual
  name/email/phone. Creation selects an existing tenant through a searchable
  dropdown; account edit preserves the tenant assignment and cannot change
  shared organization settings.
- Keep the shared tenant's active-administrator count as backend decision
  metadata. Do not render it as a table column; use it only to label and warn
  on the only-admin removal path.
- Every application data table uses the shared responsive `DataTable` with text
  search and at least one meaningful filter.
- Let platform admins deactivate/reactivate the whole tenant and soft-remove a
  tenant administrator. Whole-tenant deactivation blocks every tenant admin
  and recruiter; removing the only administrator also deactivates the tenant.
- Show the tenant administrator's individual name in the tenant dashboard's
  desktop top-right identity; reserve company name/logo for tenant branding.
- Load platform-admin and tenant-admin totals on initial dashboard entry. Refreshing `/admin` must not leave the tenant-admin count at zero until its navigation item is clicked.
- Do not expose recruiter-management tabs, counts, forms, actions, or `/api/admin/recruiters` requests.
- Preserve the delegated hierarchy: platform admin onboards tenant admin; tenant admin onboards recruiter; recruiter invites candidates.
- Preserve sanitized responses without password hashes.

### AI and indexing

- Support configured provider/model options and public option metadata.
- OpenRouter uses the backend OpenAI-compatible adapter at `https://openrouter.ai/api/v1`; the browser never calls that origin directly.
- Stream assistant response progressively.
- Load/clear chat history.
- Trigger project preparation and surface its state before project share. Sharing requires backend `COMPLETED` plus `indexedChunkCount > 0`; status alone is insufficient.
- While a saved project reports `IN_PROGRESS`, Project Settings must show a full-page “Preparing your project” loader, block every underlying setting and candidate-invitation control, and refresh status automatically without exposing Docker/indexing internals as the primary recruiter message.
- One sticky project-setup status bar must remain from incomplete source/index setup through final Docker runtime publication. Background upload/edit indexing enables Activate without navigation only when it reaches `COMPLETED` with a positive indexed-chunk count, but must not remove the bar while runtime is still stale. Final Save removes it only when the required image is READY with a published mapping ID. A failed stage must stop automatic polling and keep clear corrective guidance visible instead of spinning forever. Activate and Enter/`+` remain disabled until their respective usable-index/full-setup prerequisites are ready and must never start Docker. Do not duplicate this readiness warning inside Candidates. The authoritative backend additionally verifies persisted index and runtime mapping data.
- Provider credentials are sent only to secured backend endpoints and stored encrypted there.
- MCP/skill configuration is advanced functionality and must not leak secrets.
- Recruiters must select exactly one AI mode: Text Generation or Action Model. The control is a radio group, never independent checkboxes. Action Model includes normal text generation plus the approved tool workflow; Text Generation is chat-only. Selecting Action Model immediately opens a registered-server picker. Clicking a server reveals every verified tool currently cataloged under that server label, and the recruiter explicitly chooses the exact names the model may use.
- Persisted and draft `capabilities` remain an API-compatible array but must contain exactly one value. Missing/legacy state normalizes to `["text"]`; legacy state containing both normalizes to `["action"]`. Manage MCP Tools owns authenticated discovery and verified registration; Action Model lists servers by backend label and may select one or more registered exact tool names. Project save writes `mcpServerId` plus `allowedTools`; candidate execution resolves the same encrypted server environment by tenant/recruiter ownership, rediscovers live tools, intersects them with both the registry and challenge allowlists, and exposes only that intersection to the model.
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

- Ask for browser screen-sharing permission only from the candidate's explicit initial Share action. After one successful share for that candidate session, opening or refreshing the editor must neither launch the native chooser nor render another Share/Resume gate.
- Once permission is granted, record/upload candidate screen chunks continuously whether or not a recruiter watches live.
- Signal candidate/recruiter WebRTC peers.
- Keep recording and live screen signalling active across ordinary test
  submissions. Flush queued recording segments and finalize the single
  server-side video object only when Finish Test or timeout ends the attempt.
- Recruiter review is candidate-centric: the row eye action shows the optional live stream while the session is active and one continuous completed recording after the attempt ends. Storage chunks remain an internal transport detail and are assembled behind the single player.
- Candidate/recruiter chat is ordered and sender-labelled.

## Visual and Interaction Requirements

- Full requirements are mandatory in `Design.md`.
- Product identity uses the supplied canonical `src/assets/logo.png` everywhere a Mutex brand mark is shown. Browser/tab/application name is `Mutex`; browser icons are generated from this exact asset.
- Browser metadata uses the title `Mutex — Real-world coding, proven talent`, application names `Mutex`, the established product description, and Mutex orange `#f97316` as the theme color.
- The browser document exposes one Vite-fingerprinted 32px favicon candidate. Admin, recruiter, tenant-admin, candidate, and public routes use the plain generated URL.
- `/login` uses the same generated bytes with a stable revision query so its stale browser cache cannot override the correct admin-proven icon.
- In-app recruiter branding renders the authenticated tenant logo/name and
  falls back to `BrandLogo` from `src/assets/logo.png`; it must never render a
  favicon, Apple touch icon, ICO, or manifest derivative in the application
  shell.
- Visible wordmark remains lowercase `mutex`; title-case `Mutex` is used in browser metadata and prose. Feature coding icons must not be mistaken for or substituted as the product logo.
- Dashboard theme: Mutex orange brand/actions by default, with an allowlisted
  organization accent shared by authenticated recruiter and tenant-admin workspaces; charcoal
  sidebar, light gray canvas, white surfaces, and neutral typography/borders
  remain consistent.
- IDE remains a separate dark VS Code-like workspace.
- Primary actions remain orange except for recruiter and tenant-admin tenant
  theme overrides.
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
- A candidate-invite success response must update the row directly; failure of a separate list refresh must never relabel a completed invitation as failed.
- Abort/cleanup Fetch, WebSocket, WebRTC, media recorder, EventSource, interval, and terminal resources on unmount.
- Recover from transient WebSocket disconnection with bounded/reasonable reconnect behavior.
- Prevent React Query refetch churn; use stable query keys and invalidation.
- Keep role/workspace routes lazy-loaded so the initial bundle stays below
  Vite's large-chunk advisory. Route loading must expose an accessible,
  brand-consistent progress state.
- Large code/file/recording operations should show progress and errors.

## Local Development Acceptance

- Complete app starts with backend `./run.sh` and frontend `npm run dev` in two terminals.
- Frontend derives standard production origins from `VITE_ROOT_DOMAIN`, keeps
  `VITE_API_BASE_URL` as an optional override, and uses the local API fallback
  when neither is configured.
- Backend remains at port `8080` for standard development.
- Frontend does not start or configure infrastructure. Backend data dependencies are managed Atlas/Aiven services; only on-demand code-execution containers remain a backend Docker concern.
- No backend Atlas/Aiven/R2 credential or Redis URI may enter frontend source,
  environment, public assets, build output, or documentation.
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
- No unit/component test suite; the current rendered browser regression is
  recruiter-focused.
- Full `npm run lint` passes with zero errors and zero warnings as of 2026-07-31.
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

2026-07-31

Prepared-runtime acceptance:

- No project can invite candidates without backend indexing `COMPLETED` and `indexedChunkCount > 0`; archived projects additionally require Docker image state READY. Backend Redis verification remains authoritative.
- Wizard Next, activation selection, upload, and file edits must not publish images. The last-tab `Save`/`Save Draft` is the single finalization action that waits for image publication and shows actionable Dockerfile guidance on failure.
- Candidate join must be immediate container creation from the prepared image; no candidate-facing build/fallback state exists.
- Candidate evaluation uses the same isolated workspace containing their edits.

Candidate deadline acceptance:

- The displayed clock must remain aligned to the backend deadline after tab throttling, device sleep, or focus changes.
- Expiry must replace cached editor content with `Time's Up`, stop screen capture, and stop terminal reconnect attempts.
- Definitive terminal expiry/access close codes must never create a reconnect loop; transient infrastructure disconnects may retry.

Recruiter recording compatibility:

- Historical duplicate access or active-recording rows must not prevent the recruiter from opening the candidate eye.
- The recruiter sees one normalized candidate row and one continuous review experience; duplicate persistence remains a backend compatibility concern.

Responsive production UI acceptance:

- Every column-based dataset uses the shared data-table experience with search,
  sorting, pagination, loading, empty, and no-match behavior as appropriate.
- Desktop data remains semantic and keyboard accessible. At 900px and below it
  becomes equivalent cards without dropping fields or actions.
- Candidate chat, eye, secure-link, and trash actions remain visible without
  page-level horizontal scrolling and provide phone-sized touch targets.
- Recruiter, candidate, tenant-admin, and platform-admin page shells support
  desktop, tablet, and phone widths. Dense forms/grids stack; dialogs remain
  operable; only explicit tab strips may scroll horizontally.
- Direct buttons, links, password-visibility controls, and icon actions use a
  44px touch-target floor. Login fields remain at least 48px high, and hiding
  the tenant login story panel must not hide the resolved organization identity
  from the mobile form.
- Candidate loading and failure states use dynamic viewport height, bounded
  padding, centered content, and wrapping copy so 320px phones and short
  landscape devices do not clip or overflow.
- The established Mutex palette and orange primary-action contract remain
  unchanged.
- Large application datasets are server-paginated. Search, filter, sort,
  result totals, and page size operate across the backend dataset rather than
  only the visible rows.
- Long chat histories and project file trees load incrementally with accessible
  older/more controls and never disappear when a panel is closed/reopened.

Candidate AI Markdown acceptance:

- Every complete AI response renders as safe GitHub-Flavored Markdown,
  including tables, emphasis, lists, links, blockquotes, task lists, and
  language-tagged code fences.
- Markdown tables and code must remain usable on phone widths without causing
  document-level overflow.
- Raw HTML must not execute, external links must be isolated, and remote images
  must require an explicit candidate click.
- Plain streamed text remains visible while the lazy renderer loads.

Persistent candidate AI chat acceptance:

- Closing and reopening AI chat must retain the active conversation. Reloading
  the page must restore server-owned chat history.
- New chat creates an independent backend thread; saved threads appear in a
  history surface and can be reopened without merging messages.
- Every message targets the selected owned thread. Another candidate's thread
  identifier must never produce visible data.
- When multiple recruiter models exist, candidates select one from the
  composer footer. Model controls must not crowd the panel header.
- The composer must not display a red focus box, while buttons and selects
  retain accessible neutral keyboard focus.
- Candidate-to-recruiter chat stays on the left and must not overlap the
  right-side AI assistant on desktop, tablet, or phone.

## Public landing acceptance (2026-07-28)

- A visitor can understand what Mutex evaluates, how a challenge is prepared,
  what the candidate receives, and what evidence a recruiter reviews without
  signing in.
- Account access and product exploration are visibly different actions. The
  header exposes no Sign in entry; public landing content does not advertise
  recruiter, tenant-admin, or platform-admin role links. Tenant accounts use
  their organization subdomain. Candidates
  are correctly directed to their emailed invitation.
- Copy describes the implemented invite, OTP, indexing, prepared runtime,
  isolated-per-session workspace intent, AI configuration, live/recorded
  review, command approval, and tenant-branding flow without claiming public
  signup, pricing, certifications, or absolute security.
- The footer contains only working routes, in-page targets, and validated
  deployment-configured social destinations.
- See how it works opens the configured YouTube demo. The contact form sends
  bounded data to the real public contact endpoint and displays controlled
  success/error feedback.
- The landing page is keyboard navigable, touch safe, and usable without
  horizontal scrolling at desktop, tablet, and phone widths down to 320 CSS
  pixels.
- At laptop/desktop widths, the seven Platform cards render in a balanced
  three-track bento: two emphasized wide cards occupy the first two rows and
  analytics, live review, and Tenant-aware controls share the equal final row.
  At tablet widths the lead card spans a two-column row and the remainder pair;
  at phone widths every card stacks. No feature may be left as a narrow orphan.
- All browser clients use one deploy-time API origin so the redesigned public
  entry does not conceal a role-specific localhost dependency.
