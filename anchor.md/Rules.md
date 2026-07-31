# Frontend Development Rules

> **Mandatory:** These rules apply to every frontend task. User instructions define desired scope; these rules preserve established architecture, design, security, and handoff quality. If a rule must change, update this file deliberately and explain why.

## 1. Session Startup and Scope

- Read all files under `anchor.md/` before acting.
- Read sibling backend anchors for API/runtime/full-stack tasks.
- Inspect `git status` before editing; preserve unrelated/user-owned changes.
- Make the smallest coherent change that completes the request.
- Do not turn an arrangement request into a visual redesign.
- Do not implement planned roadmap items without a user request.
- Do not create fake actions/routes/APIs to make UI appear complete.

## 2. Approved Technology

- React, React DOM, TypeScript, Vite.
- React Router DOM.
- TanStack React Query.
- Zustand.
- Axios.
- Tailwind CSS/PostCSS/Autoprefixer.
- Monaco Editor.
- xterm and existing addons.
- Lucide React.
- React Hot Toast.
- React Markdown.
- JSZip/date-fns/jsonwebtoken only where current code requires them.
- Browser WebSocket/WebRTC/EventSource/Fetch APIs.

- Do not add shadcn, MUI, Ant Design, another state manager, CSS-in-JS system, component framework, or new dependency without explicit approval and justification.

## 3. Repository and File Organization

- Pages stay grouped by role/domain under `src/pages`.
- Shared reusable components belong under `src/components`; primitive controls under `src/components/ui`.
- API calls belong in `src/services`, never directly in page components except existing real-time/manual-fetch debt being deliberately refactored.
- Shared client state belongs in Zustand only when cross-component/persistent ownership is justified.
- Server state belongs in React Query where practical.
- Types belong in `src/types` or next to a tightly scoped service/component when not globally shared.
- Reusable visual patterns belong in `components.css`; avoid adding more inline styles.

## 4. TypeScript and React

- Functional components only.
- Define typed props/interfaces.
- Avoid new `any`; use unknown plus narrowing or exact response types.
- Do not suppress compiler/lint errors without a documented reason.
- Keep hook dependencies correct; do not rely on stale closures.
- Cleanup event listeners, timers, EventSource, WebSocket, WebRTC, MediaRecorder, terminal, Fetch abort controllers, and subscriptions.
- Candidate MediaRecorder capture/upload must be driven only by candidate workspace readiness, an explicit candidate Share/Resume action, and browser permission—never by a mount/refresh effect or recruiter viewer presence. A successful-share marker may change the gate wording but must never bypass an absent browser `MediaStream`; refresh or a stopped display track must block the IDE behind Resume until the candidate explicitly shares again. Serialize uniquely named chunk uploads, keep capture active across ordinary test submissions, flush/finalize before Finish Test or timeout completion, and preserve already-uploaded chunks on abrupt exit.
- Recording segments are an internal upload transport, not recruiter navigation or persisted metadata. Refresh access on eye click and select live first when `screenLive === true` or `sessionStatus === ACTIVE`; never let historical recording metadata override either signal. While display capture remains active, reconnect a closed sender signalling socket with bounded delay. Only without live may one completed video object select recording; otherwise select `NO RECORDING`.
- Screen sender/receiver WebSockets must take the JWT from the current tab's authenticated store, not the cross-tab local-storage mirror. Serialize WebRTC signaling frames and hold remote ICE candidates until the corresponding remote description is installed. Reconnect a transiently closed recruiter receiver and request fresh negotiation after peer failure.
- Live fullscreen must target the entire monitor dialog, not the video element alone, so chat and pending approvals remain available. Expose a labelled control, retain viewport-fill fallback, and let Escape exit fullscreen before closing the modal.
- Avoid state duplication and derived-state drift.
- Keep large features decomposed when touching them substantially, but do not refactor unrelated code.

## 5. Routing and Navigation

- Register routes in `App.tsx` before linking/navigating to them.
- Use `AccountProtectedRoute`/`AdminProtectedRoute` for protected UX, while preserving backend authorization.
- Enforce role-aware redirection for wrong-role sessions.
- Valid recruiter/tenant/admin sessions must redirect away from login and public-root routes to their role home; successful login navigation replaces the login history entry.
- Unknown paths redirect safely.
- The apex `/` is public marketing and contains no sign-in action. Tenant
  account login exists only on a configured `<subdomain>.<root-domain>` (or
  `<subdomain>.localhost`) host. Frontend host detection may shape routing and
  branding but never supplies an authoritative tenant ID; the backend resolves
  and enforces trusted Origin/Host context against JWT and persistence.
- No dead menu items or placeholder destinations.
- Recruiter sidebar order is fixed as `Projects` → `Manage Skills` → `Manage MCP Tools`; both management items must resolve to protected recruiter routes.
- Preserve specialized full-screen layouts for IDE/settings/editor pages unless explicitly redesigned.

## 6. Authentication and Client Security

- Ordinary JWT state uses `authStore`; admin JWT state uses `adminAuthStore`.
- Never mix admin and ordinary tokens.
- Persist `expiresAt` with both stores. Recruiter/tenant/admin client sessions are capped at 30 days and candidate auth at 24 hours; never extend beyond the signed JWT `exp`.
- Candidate entry must never request, display, place in the URL, or submit the candidate email. The opaque route token is sent only to token-scoped OTP endpoints; the backend resolves its stored hash to the candidate/project mapping. `Start test` requests the OTP, then the candidate enters only the code.
- Treat OTP verification and candidate workspace setup as separate stages. Once candidate authentication succeeds, retry the idempotent candidate-session create/resume endpoint with the stored JWT; never resubmit a consumed OTP because a later workspace request failed. Candidate JWTs carry server-issued tenant/project/access scope, but persisted access/session/deadline state remains authoritative. Handle `CANDIDATE_VERIFICATION_REQUIRED` by clearing that stale candidate session and returning to `Start test`. At any stage, HTTP `410 Gone` is authoritative invalid/revoked/expired-link state and must replace start/OTP/retry controls.
- Persist `candidateProjectId` only as a client retry/resume hint set from the token-verification response. It supports same-page workspace retry and must never replace backend access checks or make the browser infer a project from the invitation token.
- Preflight every opaque invitation with the read-only availability endpoint before showing Start test. It must not create/send OTP; normal `ready: false` data renders the terminal setup-unavailable card. Treat `CANDIDATE_PROJECT_NOT_READY` from later protected operations the same way. Disable retry, periodic refetch, and focus refetch for this terminal state; never create backend request/log loops or reveal indexing/Redis/provider internals.
- Expired persisted state must be rejected during rehydration. Navigation, reload, or browser Back must never clear a still-valid session.
- Main API calls use shared `api.ts`; admin calls use admin client until an intentional consolidation.
- Never log tokens, passwords, OTPs, API keys, secrets, or `.env` values. API-key/secret inputs may reveal only their current authenticated-tab draft after an explicit accessible eye-button action and must default back to masked on close/provider switch.
- Do not store additional sensitive data in `localStorage`. In-progress provider credentials may use project-scoped `sessionStorage` only when required for same-tab refresh continuity; clear them on logout/session expiry and never persist fetched model catalogs.
- Safe authenticated-workspace form inputs use account/resource-scoped,
  versioned reload drafts with bounded age. This covers unfinished account,
  tenant, recruiter, challenge, test-case, resource, profile, organization,
  table-search/filter, and chat-composer input. A successful submit or an
  explicit discard must clear the relevant pending value.
- Reload drafts must never serialize passwords, OTPs, invitation tokens, JWTs,
  container environment text, API keys, MCP environment values, credential-like
  file content, or browser `File` objects. File pickers must be selected again
  after reload; provider credentials remain limited to the existing
  tab-scoped `sessionStorage` exception.
- On logout/401, clear the correct store/direct token key, all session-scoped LLM credential drafts, and redirect correctly.
- Treat HTTP `403` code `TENANT_INACTIVE` and terminal/screen WebSocket close
  code `4008` as one authoritative logout. Clear ordinary auth and credential
  drafts once, suppress real-time reconnect, and route to
  `/access-unavailable` with only safe contact-administrator copy.
- Direct Fetch/SSE consumers do not receive Axios interceptors; their error
  decoders must recognize `TENANT_INACTIVE` and call the same shared logout.
- While an ordinary session is authenticated, validate
  `GET /api/auth/session` initially, on a bounded interval, and on window
  focus. Clean up the timer/listener on logout or unmount.
- Frontend guards are not security boundaries; backend must enforce role and ownership.
- Keep both `emailVerified` and `phoneVerified` in persisted
  admin/tenant-admin/recruiter response types. Treat them as read-only backend
  status; never infer phone verification from email onboarding.
- Phone verification is deferred future scope. Do not prioritize or build its
  UI now, and do not block login, onboarding, tenant access, recruiter access,
  invitations, or interviews when `phoneVerified` is false.
- Email/password updates require a verified security flow; current profile dialog is name-only.

## 7. API Contract Rules

- Before changing a service, inspect matching backend controller, method, DTO, security matcher, response envelope, and ownership logic.
- Match HTTP method, exact path, path/query parameter names, JSON/form-data shape, content type, and wrapped/raw response.
- Use the shared API origin derived from `VITE_ROOT_DOMAIN` (or the optional
  `VITE_API_BASE_URL` override) for new ordinary REST calls.
- Do not copy the hardcoded admin origin; fix it only as a coordinated task.
- Use `encodeURIComponent` for user-controlled path/query values such as email/file path.
- Keep upload endpoints as FormData with correct field names.
- Do not hallucinate endpoints. Known service drift must be fixed across both repositories.
- Errors shown to users must be actionable and must not expose internal stack/infrastructure details.

## 8. Server State and Mutations

- Use stable React Query keys.
- Invalidate/refetch relevant queries after mutation.
- Disable repeated submission while mutation is active.
- Prefer optimistic updates only when rollback behavior is defined.
- Maintain explicit loading, empty, error, success, and stale/reconnect states.
- If a dashboard renders cross-tab totals or badges, preload every contributing dataset (or use a dedicated totals endpoint); never leave an unvisited tab represented as a settled zero.
- Avoid swallowing errors into empty arrays unless the UX deliberately distinguishes unavailable from truly empty.
- Candidate invitations are immediate one-email mutations. Do not restore a staged browser queue or Invite All; use the returned persistent access row for immediate UI state and the access-list endpoint as the refresh source of truth.
- Never infer candidate invitation, expiry, or completion state from local pending arrays. Render backend `ProjectAccess.status` and `completedAt`: ordinary Submit keeps the session active, `COMPLETED` follows explicit Finish Test or timer-zero completion, and `EXPIRED` is the abandoned/offline fallback. Keep list-load failure separate from empty state, and allow delivery retry for `DELIVERY_FAILED` or explicit secure-link migration for `LINK_UPDATE_REQUIRED`.
- Keep polling access while the Candidates tab is open. `JOINED`, `COMPLETED`, and `EXPIRED` rows retain the eye action; only a currently live joined session exposes live chat.
- Timer expiry must be one-shot. Disable the workspace immediately, pause the local clock, await capture flush/finalization, then call the authenticated idempotent timeout endpoint. Do not rely on navigation/reload as the normal completion mechanism.
- Candidate Submit is repeatable until the authoritative deadline. It may
  disable only the in-flight mutation, must show a dismissible latest test
  result, and must not stop recording, close terminal/AI/chat, change the
  session to an ended status, or navigate away.
- Finish Test is the only candidate-initiated early completion action. Keep it
  separate from Submit, show remaining time, require explicit acknowledgement,
  then finish capture/runtime, clear candidate authentication, and replace the
  route with `/interview/completed`.
- `/interview/completed` is public and tenant-branded from sanitized same-tab
  completion data. Global `401` handling must never redirect that route to an
  employee login.
- Recruiter Results data is backend-owned. Render candidate email, latest
  passed/total, and latest-submission elapsed time; do not derive these values
  from the currently open Submit dialog or invent a candidate name.
- Render one backend-sanitized access row per normalized candidate. Never expose legacy persistence duplicates or add a duplicate candidate/recording picker; newest-row resolution and revoke-all cleanup are backend responsibilities.
- A duplicate active candidate must not be resent or reset by the browser.
  Normalize email before comparison/request, disable repeated invitation
  mutation while it is in flight, and keep backend idempotency/status
  transition authoritative.

### Recruiter resource-library state

- Persist recruiter libraries under `mutex-recruiter-resource-libraries`, partitioned by authenticated recruiter ID.
- New skill entries are recruiter-library entries and are never automatically
  attached to a challenge. Do not restore project resource checkboxes or write
  new legacy `assignments`; challenge execution choices belong to AI Settings.
- Preserve legacy project-assignment records only for backward-compatible
  cleanup/migration. Never present them as the current execution contract.
- New skill entries require a ZIP containing `SKILL.md`. Parse it with the existing JSZip dependency, reject unreadable/empty/non-ZIP input, unsafe absolute/`..` paths, and the 10 MB/250-file limits, ignore macOS metadata, and derive a normalized lowercase/hyphen slug from SKILL.md `name`, the skill root, or the archive name in that order.
- Set a newly parsed skill's initial editable display name to the derived slug. Auto-populate the frontmatter description, SKILL.md body, and relative package paths; allow recruiters to edit those values or replace the ZIP before/after save.
- Keep a resource's stable ID when editing. Reject duplicate skill names/slugs
  and duplicate MCP server-label/tool-name pairs within one recruiter library.
- Removing a resource requires confirmation and must clear any legacy
  assignment references to that ID while preserving unrelated resources.
- The skill descriptor may persist `slug`, editable instructions, editable relative file paths, and `sourceZipName`. Never store API keys, MCP environment values, complete discovered schemas/catalogs, raw ZIP bytes, supporting-file contents, browser `File` objects, backend storage keys, or runtime permission claims in this store.
- Never create an MCP library entry from recruiter-entered name/description alone. Require server configuration, successful authenticated `tools/list` discovery, and explicit selection of one or more exact returned tool names before save. Persist every selected tool as its own verified library entry.
- Expose only MCP transports actually supported by the backend. The current library is stdio-only and must restrict commands to `node`, `npx`, `python`, or `python3`; do not simulate Streamable HTTP by storing an unused URL.
- Treat arguments as an exact process-argument array, never as a shell command. Enforce the backend's 64-argument/2,048-character/null-byte boundaries and reject obvious secrets or credential-bearing URLs in arguments.
- Keep MCP environment values in component memory while entered, mask them by default, and send them only to authenticated discovery/registration. The backend must encrypt the complete registered-server configuration and return environment-variable names but never values. Edit mode restores blank password fields; an unchanged server must reuse its saved configuration by ID without re-entry, while connection changes invalidate stale discovery.
- Store the exact protocol `toolName` and server-supplied name/description without recruiter rewrites. Duplicate server-label/tool-name pairs are forbidden, but identical tool names from different servers are valid. Never persist a complete discovery catalog or tool input schema in long-lived local storage.
- Do not restore the MCP metadata-review section, editable display copy, repeated protocol-name slug, or a read-only stdio field. Keep the form limited to connection configuration, testing, and exact returned-tool selection.
- Persisted schema migration must clear legacy project assignments for MCP
  records that lack verified `mcpTool` metadata, retain those records for
  correction, show a verification-required state, and prevent AI Settings
  selection until discovery succeeds.
- Skills remain browser/device-local metadata. MCP registration is the
  coordinated authenticated backend contract; do not describe registered
  servers or encrypted connection reuse as frontend-only.

## 9. Visual Design (Non-Negotiable)

- Read and follow `Design.md` completely.
- Mutex orange remains the default product/platform-admin primary color.
  Authenticated recruiter and tenant-admin workspaces use only their shared,
  persisted, allowlisted tenant accent through semantic workspace tokens.
- Dashboard sidebar remains charcoal; canvas remains light; cards/menus/dialogs remain white with gray borders.
- IDE remains its separate VS Code-like dark workspace.
- Primary buttons stay orange outside tenant-scoped workspaces; recruiter and
  tenant-admin primary actions use their tenant semantic accent. Red=destructive/error,
  green=success, amber=warning.
- Use Lucide icons.
- Preserve existing typography, spacing, radii, borders, shadows, and motion.
- Arrangement-only changes preserve theme and page behavior.
- Keep the landing Platform bento balanced: three laptop/desktop tracks with
  card spans `2+1`, `1+2`, `1+1+1`; two tablet tracks with only the lead card
  spanning both; one phone track with every span reset. Never leave
  Tenant-aware controls narrow and alone in a final row.
- When tenant login hides its desktop story panel at 768px and below, repeat
  the resolved organization logo/name in the form column. Login inputs remain
  48px high and password visibility controls stay labelled, focusable, and at
  least 44×44px.
- `src/assets/logo.png` is the canonical Mutex product mark; render it through `BrandLogo.tsx` in React product-brand locations. Recruiter and tenant-admin sidebars are organization-brand contexts: use the authenticated tenant's validated public `companyLogoKey` and `companyName`, falling back to `BrandLogo` only when the tenant logo is missing or fails to load.
- Keep document title `Mutex — Real-world coding, proven talent`, installed/application name `Mutex`, and browser theme color on Mutex orange.
- Generate favicon/touch/manifest assets only from `src/assets/logo.png` via `scripts/generate-favicon.mjs`.
- Keep exactly one active browser-tab favicon declaration: `index.html` references `src/assets/mutex-favicon-32x32.png`, and `BrowserIdentity.tsx` imports the same source with `?no-inline`.
- `/login` may append the documented stable login revision query to the same correct asset. Do not change admin/recruiter/candidate artwork or add route-specific alternate icon files.
- Touch/manifest outputs are metadata-only. In-app Mutex brand locations render `BrandLogo` from `src/assets/logo.png`.
- Preserve lowercase visible `mutex` wordmark and title-case browser/product metadata.
- Do not replace the product mark with Lucide `Code2`; reserve that icon for coding/project feature semantics.
- Do not distort, recolor, redraw, stretch, or layer another symbol over the supplied logo.
- Keep a white background on `.mutex-brand-logo` and all product-mark wrappers; never use an orange gradient behind the transparent PNG.
- When the canonical logo intentionally changes, regenerate the complete icon set, rebuild, and verify source/public/build hashes.
- A stale browser favicon does not prove the served asset is wrong. Inspect the target browser cache/network/application state before modifying the canonical logo chain, and never claim visual resolution without target-browser confirmation.
- Delete legacy/static assets only when cleanup is explicitly in scope, repository-wide reference search proves they are unused, and the production build passes. Do not delete the generated Mutex favicon pipeline while it remains the verified admin/browser identity.
- Do not copy Centralis or any reference site's visual identity.
- Dark mode/theming requires an explicit product task.

## 10. Workspace Shell Rules

- Standard authenticated dashboards reuse `WorkspaceShell`.
- Sidebar order: brand → navigation → profile.
- Recruiter and tenant-admin shell branding is shared-settings-driven after
  authentication. The backend selects settings from the account's persisted
  `tenantId`; the browser never supplies one. Resolve
  only a safe logo filename through `/api/public/logos/{filename}`, preserve
  its aspect ratio, use the company name as the accessible home label, and
  apply only an allowlisted profile `themeColor` through semantic shell
  tokens. Platform-admin shell branding remains Mutex orange.
- Never add a duplicate role/workspace card under the logo.
- Put role/page context in top-bar eyebrow/title.
- Put page primary action in `topbarActions`.
- Keep top-right account trigger working for every role.
- Tenant-admin top-right identity must use the person's `name`, never the
  company name; the company identity remains in the sidebar brand.
- Tenant-admin Edit profile may update only that account's personal name.
  Tenant settings updates company/logo/theme for every account sharing the
  tenant ID.
- Platform-admin organization and tenant-admin account management must remain
  separate. The Tenants tab is authoritative for company/logo/theme/lifecycle;
  Add Tenant Admin must select an existing tenant through a searchable control,
  and account edit cannot change that assignment.
- Platform-admin tenant rows must show tenant status in text without rendering
  the shared active-admin count. Deactivation and administrator removal
  require explicit confirmation; the last-admin confirmation must state that
  the tenant and all tenant-admin/recruiter access will be disabled.
- Recruiter workspaces may read shared tenant `companyName`,
  `companyLogoKey`, and allowlisted `themeColor`, but recruiters must not
  receive an Organization settings control or branding write call. Tenant
  admins manage those fields from the dedicated Tenant settings sidebar entry,
  not from the account menu, and every tenant admin and recruiter in the
  tenant receives the same saved branding.
- Edit profile calls real API; sign out calls real role logout.
- Preserve 980px drawer and 640px compact behavior unless explicitly redesigned and verified across all callers.
- The navigation region, not the whole sidebar, must scroll vertically on short screens so the brand/account footer remain stable and all recruiter items stay clickable.

## 11. Accessibility and Interaction

- Use semantic button/link/form elements.
- Provide `aria-label`/title for icon-only controls.
- Keep visible keyboard focus.
- Menus expose expanded/menu semantics and close on Escape/outside click.
- Dialogs expose dialog semantics, labelled title, modal state, Escape/backdrop safety.
- Do not use color alone for state.
- Loading/disabled controls must be perceivable and non-interactive.
- Preserve core actions on mobile.

## 12. Forms and Validation

- Validate required fields before request.
- Mirror backend validation without pretending client validation is authoritative.
- Trim user-facing names/text where backend does.
- Show field/global errors with existing patterns.
- Preserve password manager/autocomplete semantics.
- Require confirmation for destructive operations proportional to impact.
- File inputs restrict accepted type where known and backend still validates.

## 13. Real-Time and Media

- Derive backend origin consistently; use `ws`/`wss` according to page protocol.
- Do not open duplicate WebSocket/EventSource connections through unstable effects.
- Terminal callback props are read through refs or stable callbacks and are never socket-effect dependencies. Before connecting, reject an existing CONNECTING/OPEN socket; on close, own exactly one reconnect timer and cancel it on unmount.
- Candidate countdowns must derive every tick from an absolute deadline seeded/corrected by backend remaining time; never decrement once per browser interval callback. HTTP `410` or terminal close `4001` is authoritative even with cached project data and must stop terminal reconnect and media capture.
- Cleanup connections and reconnect timers.
- Avoid unbounded reconnect loops without user-visible state/backoff consideration.
- Never fake pagination by downloading a full backend collection and slicing
  it in React. Growing tables must use `useServerTable` plus
  `DataTable.serverPagination`; backend totals own page counts.
- Histories/file explorers must load bounded pages and merge by stable identity.
  Newest-first API pages must still render messages chronologically. Cursor
  notification feeds must retain their explicit cap.
- WebRTC/media capture requires clear permission/failure handling.
- Stop media tracks/recorders on cleanup.
- Never assume WebSocket query token is authenticated without verifying backend handler/security.
- Never assume the Axios Bearer interceptor applies to native `EventSource`; it does not. Protected SSE needs an explicitly coordinated cookie, short-lived stream ticket, or Fetch-stream transport.
- Candidate AI chat uses authenticated Fetch POST streaming. Consume and parse the SSE body explicitly; never send it through Axios as though the response were one JSON `ChatMessage`, and treat an empty completed stream as an error.
- Decode structured AI chunk content without trimming or normalizing it. Leading spaces and newlines are model output, not disposable SSE formatting.
- Render candidate AI messages with the shared safe GFM component. Keep raw HTML disabled, open external links with `noopener noreferrer`, convert remote images to explicit links, and contain table/code overflow inside the message. Do not reimplement Markdown parsing with regex or `dangerouslySetInnerHTML`.
- Candidate AI threads are backend-owned. Load summaries/details from the authenticated session endpoints, include `chatSessionId` on each message, keep the panel mounted when merely hidden, and never represent New chat by clearing or replacing another thread.
- Place multi-model selection in the AI composer footer and keep the top bar limited to thread navigation/actions. Use neutral focus treatment inside chat; do not remove keyboard focus visibility globally.
- Keep candidate recruiter chat left-anchored above compact navigation. It must not share or overlap the right-side AI panel.
- Recruiter notifications use the shared authenticated REST client and
  owner-scoped aggregate feeds. Mount one bell per recruiter screen, keep
  polling bounded, clean up timers, deduplicate by server message/approval
  revision, and retain approval history after a server-accepted decision.
- Candidate recruiter-chat unread state is keyed by project and candidate.
  Deduplicate WebSocket and persisted-history delivery before incrementing the
  badge or playing sound.
- Treat terminal, screen-sharing, notification, and preview identifiers as routing data only; the backend must authenticate and authorize the exact project/session.

## 14. Error, Logging, and Privacy

- Use toast for transient user feedback and inline errors for form/dialog-specific failure.
- Do not show raw stack traces or internal exception text unless sanitized.
- Avoid production `console.log`; existing diagnostics are debt.
- Never include real emails, recordings, tokens, credentials, or secret config in docs/tests/screenshots.

## 15. Performance

- Avoid unnecessary rerenders, repeated network calls, large synchronous work on render, and duplicate polling.
- Prefer route/component lazy loading for dedicated optimization work.
- Preserve editor/terminal responsiveness.
- Clean up object URLs/media resources.
- Bundle size advisory must be reported until resolved.

## 16. Verification

- Run focused checks during implementation.
- Run `npm run build` for cross-cutting TypeScript/UI/service/config changes.
- Run focused ESLint for changed files; run full lint when addressing lint baseline.
- Recruiter navigation/resource changes require rendered checks at desktop width and approximately 390×844, including navigation reachability, safe removal, AI Settings server/tool selection, tab/resource overflow, MCP form/tool discovery and secret non-persistence, and separate favicon/in-app-logo sources.
- Add/run tests when a test system exists or a task introduces one.
- For backend-connected changes, verify matching backend compile/tests/endpoints.
- Never copy backend Atlas/Aiven/R2 credentials or Redis URIs into frontend
  source, environment, public assets, logs, anchors, or build output.
- Run `git diff --check` before commit.
- Never claim tests/lint passed if they did not.

## 17. Git and Documentation

- Preserve unrelated changes.
- Do not use destructive Git commands without explicit request.
- Keep commits service-specific and descriptive.
- Update affected anchors and affected `docs/` deep dives after every task; documentation updates are part of implementation completion, not optional follow-up work.
- Create or extend a focused `docs/*.md` deep dive when a durable subsystem changes and no existing document accurately covers it.
- Memory must state current progress, next priorities, known issues, and verification.
- Architecture must match actual code paths/routes/contracts.
- Design must match actual visual implementation and intent.
- PRD/Phases must distinguish implemented from planned.
- Never put secrets or personal data in anchors/commits.
- Recruiter provider integrations must send project-scoped API keys only to authenticated backend endpoints. The backend-only system `OPENROUTER_API_KEY` used for code embeddings is not a frontend configuration input. Never place any OpenRouter or other provider secret in frontend environment variables, source, toast text, logs, anchors, tests, or screenshots.
- AI Settings connection tests must call the real backend provider-discovery path; never simulate success with a timer.
- Display only backend-sanitized provider errors and retain generic fallback copy. An upstream provider authentication failure must never arrive as a local 401 because the shared Axios 401 path means the Mutex login session expired and performs logout.
- Keep large provider model catalogs searchable by model ID. Preserve the exact selected ID and backend-supplied token metadata; filtering is display-only and must never rewrite provider-qualified slugs.
- Keep one independent LLM draft per project/provider. Provider switching must restore that provider's own credentials/settings, and a restored key must refetch models so stale catalogs are not treated as authoritative.
- Normalize provider credentials consistently across automatic discovery and Test Connection. Debounce typing, ignore stale request results after provider/key changes, and never convert a failed automatic request into an unexplained empty model selector.
- Keep input and output allowances separate. Clamp each to the matching backend model metadata and persist only `inputTokenLimit` and `outputTokenLimit`.
- Persist the optional recruiter system prompt on the selected project LLM option, keep its draft scoped by project/provider, and limit it to 8,000 characters. Candidate-facing settings and public model contracts must never display it. Treat the backend-composed platform confidentiality policy as higher priority than recruiter text.
- A modal's initial-focus/focus-trap effect must not rerun merely because a close callback changes identity. Keep the latest close action separately and move initial focus only when the dialog opens; typing in AI Settings must retain the caret and active field across controlled React renders.
- Text Generation and Action Model are mutually exclusive modes and must use radio semantics. Persist exactly one capability value; normalize missing state to `text` and legacy dual state to `action`. Never restore independent capability checkboxes.
- Action Model includes ordinary text generation plus explicitly approved tools. Text Generation must never imply tools. Selecting Action Model opens the registered-server/tool modal; reopening uses Change tools. Never claim the browser is the enforcement boundary.
- Never invent a tool list locally. The Action Model picker may use only safe entries returned by the authenticated MCP registry, grouped by stable server ID and displayed with the server label. Clicking a server reveals its exact registered names/descriptions; selecting another server clears stale tool selection. The backend intersects challenge-selected names with both registered and live MCP catalogs before execution.
- The Action Model picker must never ask for environment values. Persist only `mcpServerId` plus exact `allowedTools` in the challenge option/draft. Raw connection JSON, environment values, and ciphertext must remain absent from `sessionStorage`, recruiter browser stores, UI summaries, logs, and returned project responses.
- Skills uploads require an existing owned project ID and ZIP input. Do not persist browser `File` objects or expose local paths.
- Treat project setup as incomplete until the current index is usable and an archived challenge has both `imageStatus === "READY"` and a non-empty `currentImageId`. Show one sticky challenge-named setup bar across source, embedding/indexing, final-Save-required, image-building, and failure stages; do not add a second readiness warning inside Candidates. Ordinary indexing remains editable and must not make the settings page inert.
- Preparation polling may update only `indexingStatus`, `indexedChunkCount`, `imageStatus`, and `currentImageId`; never overwrite unsaved Project Settings fields. Upload/edit indexing enables Activate only when status is `COMPLETED` with a positive count, but the setup bar remains while runtime is `NONE`. Final-Save image completion removes it only at READY with a mapping ID and may keep the runtime blocker while building. Either FAILED state stops with guidance. Clean up timers on navigation/unmount and retain the last safe state after transient failures.
- A candidate Enter/`+` action remains one intent. If indexing or the archived-project image is not ready, retain the email and require the recruiter to complete the final Save; candidate invitation must never start or join Docker preparation.
- Archive upload and updating/deleting a starter file each start a full MongoDB project-embedding replacement. None invokes Docker. Wizard Next and activation selection do neither. The activation control must appear only on the last tab. Only the last-tab `Save`/`Save Draft` finalization call may prepare the runtime, and it must not repeat successful indexing.
- New Challenge must create the backend `DRAFT` before navigating into the
  wizard. Every New Challenge entry point, including table empty states, must
  call that same mutation and must not link directly to `/new`. Autosave only
  persisted drafts, debounce and serialize its writes, preserve newer
  in-memory input, keep browser reload persistence as a fallback, and expose a
  retry state instead of discarding the draft. The wizard back action must
  synchronously retain the reload fallback and flush the latest server draft
  before returning to the list.
- Project folder upload must exclude dependency/virtual-environment directories, caches, generated build output, VCS metadata, and secret/generated files before zipping. Reject the filtered ZIP above 100 MB and report skipped files; never upload `.venv`, `venv`, `node_modules`, or equivalent generated trees as starter source.
- Project dotenv content is a write-only recruiter secret. Keep it in `ProjectSettings` component memory, mask it by default, never add it to JSZip/file-tree/editor state, local/session storage, logs, toasts, or candidate contracts, and clear the draft after a successful save. Project reads may expose only the non-secret `environmentConfigured` flag.
- Never rely on the overlay as authorization. Candidate invitation requires local `COMPLETED` indexing, positive `indexedChunkCount`, and READY image state for archived projects; backend Redis/share/runtime gates remain authoritative.
- Every column-based application dataset must use
  `components/ui/DataTable.tsx`; feature pages provide typed columns and actions
  but do not own raw `<table>` markup.
- Every application `DataTable` must expose text search and at least one
  meaningful typed filter. Search and filters combine with AND semantics,
  reset together, return to the first page when changed, and provide an
  accessible no-match state.
- Data-table status headings and filter labels must identify the state owner;
  do not use a generic `Status` label where tenant activation, email
  verification, project, candidate, or test status could be confused.
- Raw tables inside sanitized Markdown rendering are content, not application
  datasets, and are exempt from the `DataTable` requirement.
- Never add a fixed minimum table width or document-level horizontal scrolling
  to make dense data fit. Use semantic desktop rows and equivalent mobile cards,
  with action columns in a wrapping card footer.
- Compact mobile actions must stay inside the viewport, retain accessible names,
  and meet the 44×44px touch-target floor.
- Preserve intentional horizontal scrolling only for ordered tab strips. Dense
  grids must stack, long content must wrap/truncate safely, and overlays/dialogs
  must remain operable at a 320px minimum viewport.
- Shared modal changes must preserve dialog labeling, focus trap/restoration,
  Escape behavior, safe backdrop dismissal, and background scroll locking.

## 18. Absolute Prohibitions

- No fake APIs/routes/actions.
- No unapproved dependencies.
- No arbitrary theme/color changes.
- No primary button color other than orange.
- No copying another product's visual identity.
- No unintended token/credential exposure; the explicit authenticated-tab secret reveal control is the only frontend exception.
- No frontend ownership of backend infrastructure.
- No silent port changes.
- No unrelated process termination.
- No declaration of completion without proportional verification.

## Last Updated

2026-07-31
