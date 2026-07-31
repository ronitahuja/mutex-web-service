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
- Canonical product mark is `src/assets/logo.png`; render it through `components/BrandLogo.tsx` on a white backing. Browser title is `Mutex — Real-world coding, proven talent`, application name is `Mutex`, and browser icons are generated from this PNG.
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

- Backend `run.sh` runs Spring Boot locally and connects to MongoDB Atlas,
  Aiven Redis/Valkey over TLS, and Cloudflare R2. It starts no local
  dependency-service containers.
- This frontend owns no infrastructure containers.
- Backend managed-service credentials remain only in the ignored backend
  `.env`. Never copy them into this repository, browser code, frontend
  environment variables, documentation, or build output.
- If `8080` is busy, identify the listener and stop only a confirmed stale Mutex backend. Never change frontend/backend ports merely to avoid diagnosis.
- Do not read or expose `.env` secret values in docs or output.

## Current Implemented Product Areas

### Public and authentication

- Apex landing page with demo/contact journeys and no sign-in entry point.
- Tenant host routing: `<subdomain>.<root-domain>` (or
  `<subdomain>.localhost:5173` locally) routes `/` to the tenant login, loads
  public company/logo/theme context from the backend, and keeps account,
  onboarding, invitation, and workspace traffic on that host.
- Recruiter login and direct-role tenant-admin login.
- Candidate project-specific OTP login.
- Tenant-admin tokenized onboarding/password setup.
- Separate admin login/store/client.

### Candidate

- Candidate access exists only through a recruiter-shared `/interview/:invitationToken` link. The page shows Start test without an email input; backend token mapping selects the email/project and OTP remains required.
- VS Code-like editor with file explorer, Monaco, terminal, preview, readme, AI panel, server-derived remaining-time clock, submission, and chat/capture integrations.
- Candidate routes and page files live under `/candidate`; the learner catalog, open signup/login, empty sessions, and public challenges were removed.

### Recruiter

- Owned-project dashboard and delete confirmation.
- The dashboard sidebar places `Manage Skills` and `Manage MCP Tools` immediately below `Projects`. Their protected routes are `/recruiter/skills` and `/recruiter/mcp-tools`.
- Recruiters can create/search/edit/remove reusable skill and verified MCP-tool catalog entries. Skills remain recruiter-partitioned browser data; MCP servers/tools are recruiter- and tenant-scoped backend registrations and are visible across that recruiter's challenges without re-entering connection values.
- Manage Skills requires a ZIP containing `SKILL.md` for new entries. The browser derives a normalized slug from SKILL.md/frontmatter or the package root, initially uses that slug as the editable name, populates description and instructions, and exposes an editable relative manifest for every included file. Replacing the ZIP refreshes these fields.
- Project Settings has no separate `Skills & MCP` tab. Recruiters manage those
  catalogs from the left sidebar, while each challenge's AI Settings owns its
  skills configuration and registered MCP server/exact-tool allowlist.
- An MCP entry is never a free-form name/description pair. `McpToolEditor.tsx` requires a server label, the current backend-supported `stdio` transport, one allowlisted executable (`node`, `npx`, `python`, or `python3`), exact argument lines, optional masked environment values, successful authenticated `tools/list` discovery, and explicit selection of one or more returned tools. The backend encrypts the complete connection once and returns a stable server ID plus safe metadata for every selected server-supplied name/description.
- Browser catalog storage contains parsed skill slug/instructions/file manifest/source ZIP filename and selection IDs. MCP safe metadata is reloaded from the backend registry. Raw ZIP bytes, supporting-file contents, browser `File` objects, MCP environment values/credentials, complete schemas, and runtime connection data never enter the browser store.
- Project configuration, ZIP/file management, test cases, invitations/access, LLM restrictions, recordings, candidate chat, and command approval surfaces.
- Candidate invitation is immediate and persistent: Enter/`+` sends one normalized email, there is no staged queue or Invite All, and the table reloads server access rows with Sending, Invited, Joined, Delivery failed, or Link update required state and timestamps.
- AI Settings includes an OpenRouter provider alongside OpenAI, Anthropic, Google Gemini, and Custom. The browser sends credentials only to authenticated backend model-discovery/project-save routes; OpenRouter model IDs are fetched live and the chosen `llmOptions` now survive project save/update.

### Tenant admin

- Tenant profile loading and display-name editing.
- Platform admin captures the tenant administrator's required personal name;
  the tenant desktop top-right identity shows it while sidebar branding
  remains the tenant company name and logo.
- Platform admin creates each organization once in the Tenants tab. Tenant
  admins are separate accounts assigned through a searchable existing-tenant
  selector; shared company/logo/theme edits stay in the tenant record.
- Company-name/logo branding and an allowlisted tenant accent applied across
  the tenant-admin workspace. Tenant admins can edit those shared fields from
  the dedicated Tenant settings sidebar item or Organization settings account
  action without changing identity fields.
- Tenant-scoped recruiter list/invite/remove. Invite collects only name/email,
  shows pending activation, and lets the recruiter choose a password from the
  emailed `/recruiter/onboard` link.
- Shared tenant-admin/recruiter onboarding password setup.
- Shared tenant settings expose the active-administrator count and tenant
  activation state. The count is not a visible column; platform-admin actions
  use it to label the only-admin case and warn that removing the last admin
  blocks every tenant admin and recruiter.
- Table status labels are domain-specific across the product: Tenant, Email,
  Project, Candidate, and Test status.
- Tenant deactivation now logs out tenant admins, recruiters, and candidates.
  The shared Axios interceptor handles stable `TENANT_INACTIVE`, the session
  lifecycle polls/focus-checks `/api/auth/session`, and candidate
  terminal/screen sockets map `4008` to the same contact-administrator page.
- Admin, tenant-admin, and recruiter frontend contracts now retain both
  `emailVerified` and `phoneVerified`. Email onboarding does not imply phone
  verification; candidate OTP identity remains outside reusable user
  collections.
- Phone verification is deliberately deferred future scope as of 2026-07-28.
  Preserve the field, but do not prioritize a verification UI or gate any
  current authentication/product flow on `phoneVerified`.

### Platform admin

- Protected admin console.
- Admin account list/create/edit/remove.
- Tenant-admin list/create/edit with mandatory email, phone, company name,
  company logo, and allowlisted theme color. Edit mode shows the persisted
  current logo and treats it as satisfying the logo requirement while still
  allowing replacement.
- Platform-admin and tenant-admin lists load in parallel on `/admin` mount, so both stat values and sidebar badges are accurate immediately after refresh rather than waiting for a tab click.
- No recruiter tab, recruiter count, recruiter modal, or `/api/admin/recruiters` client contract.
- Account delegation is platform admin → tenant admin → recruiter → invite-only candidate.
- Platform admins do not own or publish challenges; recruiter-owned project tooling remains in the recruiter product.

### Shared dashboard shell

- Recruiter, tenant-admin, and platform-admin dashboards use `WorkspaceShell`; the candidate IDE remains a specialized full-screen workspace.
- Responsive sidebar/drawer, sticky top bar, role navigation, top-bar actions, identity footer, account menu, edit-profile dialog, and role-correct logout.
- Redundant role/workspace card below the logo was intentionally removed.
- Tenant-admin and recruiter shell branding now comes from the shared tenant
  settings resolved by the authenticated account's persisted `tenantId`:
  the sidebar renders `companyName` and the public R2-backed
  `companyLogoKey`, safely reduces the key to an allowed filename, falls back
  to the canonical Mutex mark on missing/load failure, and maps allowlisted
  `themeColor` through semantic primary/hover/container/outline/focus tokens.
  Platform-admin branding remains Mutex orange. Multiple tenant-admin accounts
  may share one organization while retaining independent personal names.
  Tenant admins and recruiters
  can open Organization settings from the shared account menu; only the tenant
  company name, logo, and allowlisted theme are editable there, so all
  tenant admins and recruiters in that tenant receive the same result.

## Recent Completed Work

- Corrected the recruiter-resource feature on 2026-07-24 after it had been placed in the unrelated Centralis frontend: the actual Mutex recruiter dashboard shows `Projects`, `Manage Skills`, and `Manage MCP Tools` in that order. As refined later, Project Settings does not duplicate a `Skills & MCP` tab; challenge execution choices live in AI Settings.
- Added `ResourceLibrary.tsx` plus recruiter-scoped `recruiterResourcesStore.ts`. The catalog supports add, case-insensitive search, duplicate skill-name/slug and MCP server-tool protection, usage counts, themed confirmation, cascade cleanup, per-project checkboxes/counts, unsaved-project disabling, explicit empty states, and responsive Mutex-native styling without storing MCP/skill secrets.
- Made `.mw-nav` the scroll owner so the brand/account footer remain stable while all recruiter items stay reachable on short/mobile screens. Project-settings tabs now scroll horizontally and resource groups stack without document overflow.
- Verified the rendered flow at 1440×1000 and 390×844: exact sidebar order, both management routes, skill/tool creation, Project A selections, independent empty Project B selections, Project A restoration, removal confirmation/cascade cleanup, retained unrelated MCP assignment, mobile navigation/settings reachability, and no horizontal page overflow.
- On 2026-07-28, a direct full-logo favicon replacement was rejected because it made the already-correct admin favicon wrong. That change was fully undone.
- Restored `src/assets/mutex-favicon-32x32.png`, public compatibility PNG/ICO files, `scripts/generate-favicon.mjs`, and `BrowserIdentity.tsx`.
- `/login` now uses the same verified generated favicon as admin with the stable `revision=2026-07-28-login` cache identity. Admin and every non-login route retain the plain fingerprinted URL.
- Replaced the incorrect name/description-only MCP catalog form on 2026-07-24 with a production-aligned two-step workflow: configure/test a backend-hosted stdio server, then select one or more real tools from its live `tools/list` response. The redundant transport input and editable “Review library metadata” section were removed; server-supplied tool identity is authoritative. Streamable HTTP is deliberately not exposed because the Mutex backend registry currently accepts stdio only.
- MCP environment values are masked with an explicit eye control, exist in component memory during initial entry/replacement, and are sent only to authenticated discovery/registration. The backend encrypts them for the recruiter-owned server and never returns them. Editing restores variable names with blank password fields and can rediscover/save an unchanged server by ID without value re-entry. Secret-looking command arguments are rejected, and no environment value is written under `mutex-recruiter-resource-libraries`.
- Fixed the `/admin` refresh count bug by preloading both platform-admin and tenant-admin lists on initial mount with independent failure handling.
- Added end-to-end OpenRouter selection to recruiter AI Settings: live model discovery, real connection testing, provider/model persistence, runtime provider selection, and token-limit metadata supplied by the backend.
- Hardened OpenRouter Test Connection on 2026-07-24: explicit tests now show the backend's safe provider-specific error message. The backend keeps an upstream provider 401 separate from local Mutex authentication, so a rejected OpenRouter key no longer causes recruiter logout. Frontend lint and production build pass after this change.
- Replaced the LLM model native select with a searchable dropdown on 2026-07-24. It filters fetched model IDs case-insensitively, focuses search on open, shows selected/no-match states, accepts the only remaining result with Enter, closes on selection/outside click, and preserves max-token clamping. Focused ESLint and the production build pass.
- Added project-scoped, per-provider LLM form drafts on 2026-07-24. OpenAI, OpenRouter, Anthropic, Gemini, and Custom now retain separate credentials and settings when switching providers, and `sessionStorage` restores them after a same-tab page refresh. Model catalogs are refetched, not stored. API-key/secret fields have accessible show/hide controls, reset to masked on modal close/provider switch, and all LLM drafts are cleared by logout or expired/rejected auth rehydration. Focused ESLint and the production build pass.
- Fixed the automatic model-load path on 2026-07-24 after Test Connection succeeded while key-entry discovery failed: automatic discovery now trims pasted keys exactly like Test Connection, cancels stale in-flight provider/key results, and displays sanitized inline failure/empty-catalog status rather than silently wiping the dropdown. The backend additionally retries one transient catalog transport failure. Focused frontend ESLint and production build pass.
- Replaced display-only maximum tokens with separate candidate input/output allowances on 2026-07-24. AI Settings takes numeric cumulative limits bounded by the selected model's backend-supplied input/context and output/completion metadata; project cards display and persist only `inputTokenLimit` and `outputTokenLimit`.
- Improved those allowance controls on 2026-07-28: AI Settings now groups them as a candidate session token budget, fills newly selected models with their maximum input/output values, uses direct digit-entry fields without browser stepper arrows, selects the existing value for replacement, accepts pasted formatted values, clamps on commit, and explains prompts/context versus model responses in plain language. Recruiter-edited lower values remain persisted when reopening saved settings.
- Prevented provider model selection from triggering browser password-update prompts on 2026-07-28. API-key/secret fields are explicitly non-login fields and use masked text rendering in supporting browsers, while retaining a masked password fallback and the existing explicit reveal control.
- Fixed LLM-option draft autosave readiness on 2026-07-28. The sibling backend no longer resets a READY Docker image for metadata/LLM-only updates, while source/archive, Dockerfile-path, and environment changes still invalidate it. The setup bar and add-model toast now name the visible final `Save` or `Save Draft` action.
- Added edit support to every AI-model settings card on 2026-07-28. The same modal now has explicit add/edit modes, per-option drafts, prefilled provider/model/mode/budgets/tools/skills, safe reuse of backend-encrypted API/MCP values, and in-place replacement by stable option ID. Recruiter responses expose only configured booleans, never secret values.
- Fixed AI Settings system-prompt typing on 2026-07-31. The shared `Modal` keeps the latest close callback in a ref while its focus-trap/initial-focus effect depends only on whether the dialog is open, so controlled child renders no longer move focus back to the X button. The prompt field now has explicit text cursor, caret, selection, hover, and visible focus states. Rendered verification sends multiple separate keyboard updates and confirms focus remains in the textarea.
- Added MCP and skills configuration on 2026-07-24, replaced raw Action Model JSON/discovery controls on 2026-07-29, and added the recruiter-owned encrypted MCP registry on 2026-07-31. Selecting Action Model opens a responsive server modal loaded from the registry. Clicking a server reveals all registered tools for that stable server ID, exact names/descriptions are explicitly allowlisted, no environment values are requested again, and the saved AI option contains only `mcpServerId` plus tool names. Candidate runtime resolves that server's encrypted configuration and intersects live, registered, and challenge-selected tools. Text Generation shows/sends no tools.
- Made AI capability mode exclusive on 2026-07-25. `LlmConfigModal` now uses a required radio group: `Text Generation` or `Action Model`, never both. Action Model explicitly includes normal text responses and additionally reveals only its selected MCP tools. `llmCapabilities.ts` normalizes missing/legacy state to `["text"]` and old `["text","action"]` state to `["action"]`; session drafts and loaded project cards use the same rule.
- The sibling backend applies write-time normalization to project `LlmOption` payloads, so exactly one capability value persists. Candidate-specific LLM settings no longer exist; candidates select only among the owning project's public options.
- The sibling backend enforces these values from the candidate-session database snapshot with Redis counters and passes the remaining output allowance into OpenAI/OpenRouter, Claude, or Gemini at runtime. Do not reintroduce frontend-only limits or infer tool permission from stored MCP JSON.
- Reworked sibling backend local startup: Spring Boot local with managed
  Atlas/Aiven Redis/Cloudflare R2; legacy local infrastructure containers and
  Compose definitions removed.
- Refreshed both services' anchor documentation for runtime and architecture continuity.
- Added a Centralis-informed arrangement while retaining the Mutex theme.
- Added `WorkspaceShell` and migrated all four standard dashboards.
- Removed the redundant sidebar workspace card for all roles.
- Added accessible top-right account menu and persisted display-name editing.
- Replaced the volatile candidate invite queue on 2026-07-25. The `+`/Enter action now posts one email immediately, upserts the returned persistent access row, restores rows after refresh, preserves earlier candidates when another is added, distinguishes access-load error from an empty list, and displays server-owned delivery/join status. Duplicate active emails are blocked while delivery failures remain retryable.
- Hardened the post-OTP candidate handoff on 2026-07-25. Once `loginCandidate` returns a candidate JWT, `InterviewEntry` can retry session listing/creation using that persisted identity; a transient workspace/backend failure no longer asks the candidate to submit the already-consumed OTP again.
- Replaced project-ID candidate links on 2026-07-25 with per-access opaque invitation tokens. `InterviewEntry` no longer asks for email: Start test requests an OTP through the token, verification returns the mapped project ID, and only then is candidate auth stored. The idempotent session-create call remains the resume/start authority; `CANDIDATE_VERIFICATION_REQUIRED` returns to Start test instead of a dead-end `403`.
- Pre-token unjoined candidate rows now display `Link update required` with a row-level `Send secure link` action. It deliberately requires recruiter intent, upgrades only that access row, and never sends mail merely because the Candidates tab was loaded.
- Hardened expired interview entry on 2026-07-25. The sibling backend now returns `410 Gone` before OTP creation/email and before OTP verification when an already-started invitation has passed its fixed deadline. `InterviewEntry` treats `410` from OTP send, verification, or authenticated workspace setup as terminal and displays `Interview link expired` with recruiter-contact guidance instead of sending or requesting another code.
- Hardened existing-candidate readiness on 2026-07-27. `InterviewEntry` now performs a read-only invitation preflight before showing Start test, so no OTP is sent merely to discover an unusable project. Preflight `ready: false` and protected-operation `CANDIDATE_PROJECT_NOT_READY` render the same recruiter-contact card. `EditorPage` stops retry, interval, and focus refetch after that terminal state, eliminating the former 30-second backend warning loop.
- Added recruiter candidate `Completed At` on 2026-07-25. The `ProjectAccess` contract carries backend-derived attempt completion time; the Candidates table renders it as a separate formatted column and displays `—` while ordinary test submissions leave the attempt active.
- Made candidate recording independent of recruiter viewing on 2026-07-25. `useScreenCapture` serializes unique five-second chunks, stays active across ordinary test submissions, and is flushed/finalized for Finish Test or timeout. On 2026-07-26 the eye began synchronously refreshing access and prioritizing backend `screenLive`/effective `ACTIVE` before old footage. The candidate signalling socket now reconnects every two seconds while the captured display track is live, fixing the runtime case where recording uploads continued after signalling rejection/restart and the recruiter fell back to an old completed recording.
- Corrected screen-share continuity on 2026-07-28. Capture still begins only from an explicit candidate Share/Resume action and never opens the browser chooser automatically. The persisted marker now changes wording only: because browsers destroy display streams on refresh or browser-level stop, the IDE blocks behind `Resume screen sharing` until a new explicit entire-screen grant restores recording and recruiter live visibility.
- Screen signaling now reads the current tab's Zustand JWT rather than the shared local-storage token, preventing recruiter/candidate test tabs from swapping roles. Sender and receiver serialize SDP/ICE handling and queue early ICE; the recruiter receiver reconnects every two seconds and requests renegotiation after peer failure. Frontend lint/build, focused backend screen-authorization/live-state tests, and repository diff checks pass.
- On 2026-07-26, the Candidates table began rendering backend lifecycle outcomes instead of leaving every OTP-verified candidate as Joined. As refined on 2026-07-31, ordinary test submissions remain active; explicit Finish Test and timer-zero completion show Completed, abandoned/offline elapsed sessions show Expired, ten-second polling updates the open tab, and both ended rows keep recording review available.
- On 2026-07-26, candidate AI chat was aligned with the backend POST SSE contract. `aiService` now uses authenticated Fetch, parses named/multiline SSE data, decodes whitespace-safe JSON chunk content, returns real assistant text, unwraps history correctly, and reports empty or failed streams instead of appending an undefined response. Full lint and the production build pass.
- Added recruiter and tenant-admin backend profile endpoints; admin uses its existing update endpoint.
- Expanded frontend `Design.md` into a detailed visual system manual.
- Expanded all anchor files into detailed operating documentation based on direct code audit.
- Replaced product-brand `Code2` placeholders with the user-supplied `logo.png` across landing, login, onboarding, admin, authenticated shell, and IDE locations while retaining Lucide code icons for feature semantics.
- Removed the practice learner role, signup/login/dashboard/catalog, public-template APIs, admin public-challenge tooling, and all related frontend routes/services/types.
- Candidate workspace routing is now `/candidate/project/:id`; session APIs use `/api/candidate/projects`.
- Candidate editor displays ceiling-rounded backend-calculated time remaining. At zero it disables the workspace, pauses the local timer, flushes/finalizes capture, and calls the authenticated timeout endpoint exactly once; confirmed deadline completion is shown while backend scheduled expiry remains the failure/offline fallback.
- Changed the browser title from the placeholder `frontend` to `Mutex`, then to the final Centralis-style descriptive title `Mutex — Real-world coding, proven talent`; installed/application metadata remains `Mutex`.
- Centralized React logo output in `BrandLogo.tsx` so future pages do not drift to other marks.
- Corrected login/signup/admin/sidebar/IDE logo backgrounds from orange gradients to white so transparent PNG regions retain the same white-and-orange appearance as the landing page.
- Replaced the earlier direct/versioned-logo favicon attempt with dedicated public icon files generated from the exact canonical logo: 16×16/32×32 PNG favicons, multi-size ICO, 180×180 touch icon, and 192×192/512×512 manifest icons.
- Added `scripts/generate-favicon.mjs` and `public/site.webmanifest`; the generator leaves the source logo untouched and composites transparent regions on white before resizing/package generation.
- An earlier favicon iteration put the Mutex PNG filenames first in `index.html` and retained ICO as a shortcut candidate; the product description/application metadata was also aligned with the landing product.
- Verified `npm run build`, verified generated public and `dist` icon hashes match, and verified the running Vite server returned the same 32×32 PNG bytes.
- That earlier multi-candidate iteration still appeared stale in the target browser even though its served icon paths were confirmed.
- After the user reported that `/admin` showed the correct favicon while other routes did not, replaced the three competing browser-tab candidates with one versioned 32px Mutex PNG.
- An earlier `BrowserIdentity` revision appended safe route-group suffixes to the favicon URL. That approach was superseded after `/admin` and `/recruiter` retained different browser cache entries for the same image.
- Global fixed-public query versioning was superseded after `/recruiter` still showed the wrong icon. Do not restore `/mutex-favicon-32x32.png?v=...`, `FAVICON_VERSION`, or alternate route artwork; the current login-only revision applies to the Vite-fingerprinted source asset.
- `BrowserIdentity.tsx` imports the generated favicon with `?no-inline`, reacts to pathname changes, and applies the revision query only to `/login`.
- Changed authenticated sidebar brand actions to role home: recruiter `/recruiter`, tenant admin `/tenant-admin`, and platform admin `/admin`.
- Added role-aware account route guards, public/login redirects, history-replacing post-login navigation, and a session-expiry lifecycle so refresh and browser Back reuse a valid session.
- Ordinary/admin stores now persist `expiresAt`, migrate valid legacy sessions from JWT `exp`, clear expired state, and enforce 30-day recruiter/tenant/admin client TTL. Candidate client auth remains limited to 24 hours and the shorter assessment deadline still controls workspace access.
- The sibling backend now issues 30-day recruiter/tenant/admin JWTs and keeps candidate/onboarding tokens at 24 hours.
- Candidate workspace auth recovery was hardened on 2026-07-27. `InterviewEntry` remembers the opaque invitation only in the current tab; candidate JWT expiry or a workspace `401` returns to that token-scoped OTP flow. A copied `/candidate/project/:sessionId` URL with no invitation context now explains that verification is required instead of silently redirecting to the public home page. The workspace ID remains non-authenticating and the raw invitation token is not placed in long-lived local storage.
- Removed five audited unused legacy assets: the obsolete Vite favicon, a standalone explorer CSS-debug page, and unused hero/React/Vite starter assets. No source import, route, or HTML reference depended on them.

## Recruiter resource-management implementation record

- Routes added: `/recruiter/skills` and `/recruiter/mcp-tools`, both guarded by `AccountProtectedRoute` for `RECRUITER`.
- Sidebar order: `Projects`, `Manage Skills`, `Manage MCP Tools`.
- Persistent state key: `mutex-recruiter-resource-libraries`.
- State partition: `libraries[recruiterId]`.
- Catalog arrays: `skills` and `mcpTools`.
- Project assignment record: `assignments[projectId] = { skillIds, mcpToolIds }`.
- Store actions: `addResource`, `updateResource`, `removeResource`, `toggleProjectResource`.
- Backend endpoints added or modified: none.
- Dependencies added or modified: none; ZIP parsing reuses the existing `jszip` dependency.
- Existing API retained: `GET /api/recruiter/projects` supplies the optional Projects badge on library pages; saved project Settings continues using its pre-existing recruiter project/file/access routes.
- Skill package fields: `skillPackage = { slug, instructions, files, sourceZipName }`. New skills require a ZIP no larger than 10 MB/250 files with `SKILL.md`; the initial name exactly follows the normalized slug and all populated values remain editable.
- MCP safe fields: `mcpTool = { serverId, serverLabel, transport: "stdio", command, args, environmentVariables, toolName, verifiedAt }`. `serverId` references the backend encrypted registration and `environmentVariables` contains names only. Common resource `name`/`description` copy the selected discovery result without recruiter editing, and `toolName` is the exact live protocol name.
- Persistence schema version is `1`. Rehydrating version-0 name/description-only MCP entries keeps them visible for edit/verification but removes their stale project assignment IDs. Unverified legacy entries cannot be newly selected or appear as registered Action Model servers.
- Initial MCP testing uses authenticated `POST /api/recruiter/llm/tools/discover` with write-only `{ mcpConfig }`. Registration/list/update/saved rediscovery/removal use `/api/recruiter/mcp-servers`; returned safe server data drives both the management page and challenge Action Model picker.
- Feature files: `src/App.tsx`, `src/pages/recruiter/Dashboard.tsx`, `src/pages/recruiter/ResourceLibrary.tsx`, `src/pages/recruiter/McpToolEditor.tsx`, `src/pages/recruiter/ProjectSettings.tsx`, `src/store/recruiterResourcesStore.ts`, `src/utils/skillArchive.ts`, `src/components.css`, and `verify-recruiter-ui.mjs`.
- Documentation files: all six `anchor.md/*.md` files and `docs/frontend_level_recruiter_deepdive.md`.
- `BrandLogo` imports `src/assets/logo.png`; the browser favicon uses the generated 32px derivative. Keep these responsibilities separate.
- Limitation: skill catalogs/assignments remain browser/device-local. MCP registration is synchronized through the recruiter/tenant-owned backend registry, but only stdio is supported; remote Streamable HTTP and OAuth require coordinated backend work. Raw uploaded archives and MCP secret values are not retained in browser libraries or session drafts.

## Current Verification Baseline

- `npm run build`: passes.
- Latest production build passes without a chunk-size advisory after page-route
  lazy loading.
- Full `npm run lint` passes with zero errors and zero warnings as of 2026-07-31.
- `verify-recruiter-ui.mjs` is currently stale at the removed
  `.rr-skill-zip-input` selector. It remains useful historical coverage, but it
  must be updated before it can be cited as passing again. The current
  cross-device evidence comes from the dedicated browser audits recorded in
  the responsive handoff below.
- Focused ESLint across the changed router, auth, admin, candidate entry/editor timer, services, and shared types passes with zero errors/warnings.
- Focused ESLint for `WorkspaceShell.tsx`: passes.
- The former 66-error/8-warning baseline was remediated across all 16 affected files. Unsafe `any`, stale effect dependencies, effect-driven state mirroring, direct mutation, empty catches, and render-time ref writes were removed without suppressing rules.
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

- AI LLM-settings paths do not match current backend recruiter settings routes.
- Recruiter upload/archive/share-link methods target missing backend routes.
- Candidate LLM settings use PUT in frontend and POST in backend.
- Recruiter terminal approvals use authenticated Axios polling of the owner-scoped pending-request endpoint. The former native `EventSource` path was removed because it could not attach the required Bearer header.
- Candidate terminal and screen-signalling WebSockets append the current JWT. The backend validates signature/expiry/role, binds candidate senders to the same-email active verified session, and binds recruiter receivers to project ownership. Query-token transport, wildcard origins, and signalling frame/rate limits remain production debt.
- Preview URLs are built for active terminal sessions, but current backend preview ownership enforcement is incomplete.
- Coordinate both repositories before changing these contracts.

### Browser identity cache observation

- Current source HTML declares only `/src/assets/mutex-favicon-32x32.png` as the tab icon, alongside `/apple-touch-icon.png` and `/site.webmanifest`.
- `BrowserIdentity` uses the same fingerprinted bytes. `/login` appends the stable login revision query; `/recruiter` and `/admin/login` use the plain URL.
- The user still owns final visual confirmation in their existing browser profile.

### Recruiter catalog persistence

- Reusable skill descriptors and metadata-only project-tab assignments persist in the browser under `mutex-recruiter-resource-libraries`, partitioned by recruiter user ID. Verified MCP servers/tools are loaded from the authenticated backend registry; only stable server/tool selections may appear in AI Settings drafts, and MCP environment values never persist in browser storage.
- This is deliberately metadata-only and is not yet a backend/account-synchronized resource registry. Clearing site data or using another browser/device does not carry the catalog over.
- Project runtime still depends on existing AI Settings configuration. Never imply that selecting a metadata entry alone uploads a skill ZIP, saves MCP connection JSON, grants executable tools, or changes backend enforcement.

### Maintainability/testing

- Several pages are very large and mix fetching, mutations, state, forms, and rendering.
- Existing inline styles and `any` types remain.
- No unit/component test suite. The legacy production-preview recruiter script
  currently needs a selector refresh; dedicated route/device audits cover the
  latest responsive pass but are not yet committed as a reusable test suite.
- Keep affected files under `docs/` synchronized with code and anchors in every task. Actual code remains authoritative if drift is discovered, and the drift must be corrected before handoff.

## Next Priorities (Not Automatic Authorization)

- Resolve frontend/backend service contract drift with coordinated tests.
- Apply consistent role-aware frontend route protection.
- Consolidate API origin configuration, beginning with admin client and all real-time URLs.
- Add bundle performance budgets so future dependencies cannot silently regress
  the route split.
- Establish frontend tests for auth, dashboard shell/account menu, and high-risk editor/recruiter flows.
- Continue screen-proctoring integration and security hardening.
- Implement real-time code synchronization.
- Build analytics/evaluation experiences.
- Dark mode remains a planned explicit product phase only; do not modify the current theme opportunistically.

## Recruiter live monitor and command approval (2026-07-26)

- `ScreenRecordingModal` now has a visible Full screen/Exit full screen control for live sessions. It requests native browser fullscreen for the entire monitor so candidate video, live chat, and command decisions remain together, with viewport-fill fallback; Escape restores the normal monitor before closing it.
- Project Settings polls `GET /api/terminal/approvals/{projectId}` through the shared authenticated Axios client every two seconds. New requests raise a toast and remain actionable in the page tray, recruiter chat, and live-monitor chat column until the server accepts Approve or Reject.
- The terminal classifier immediately allows routine workspace/navigation/build commands, requires approval for destructive, privileged, network, and write-capable Git commands, and rejects shell chaining/redirection/command substitution from the always-allowed path.
- Approval decisions are recruiter-owner checked by the backend. The old unauthenticated raw-Axios chat action and Bearer-incompatible EventSource client are removed.
- Verification: frontend lint is zero errors/warnings, production build passes with only the existing bundle-size advisory, and the backend suite passes.

## Recruiter project-indexing status (updated 2026-07-28)

- `ProjectSettings.tsx` treats backend indexing `IN_PROGRESS` after archive upload/file mutation as editable background work. A sticky, tenant-themed, challenge-named `aria-live` bar reports embedding/index creation; settings remain usable while Activate and invitations stay disabled.
- Final-Save image `BUILDING` remains the page-blocking state: `ProjectIndexingBlocker` owns focus, makes `.ps-page` inert/hidden to assistive technology, and locks body scrolling.
- While blocked, the page polls the existing owned-project contract `GET /api/recruiter/projects/{projectId}` every 1.5 seconds. Only `indexingStatus`, `indexedChunkCount`, and image preparation fields are merged into current form state, so unsaved recruiter edits are never replaced by a polling response.
- Upload/edit polling enables Activate when indexing is `COMPLETED` with a positive count, but the sticky setup bar remains while the runtime is stale. Final-Save image completion removes it only at `READY` with a mapping ID. Either FAILED state stops polling and keeps corrective setup copy visible. Transient refresh failures retain the last safe state and retry.
- `handleInviteCandidate` sends exactly one normalized email only after usable-index/runtime readiness. Before then the input and `+` are disabled with visible guidance. The backend remains authoritative for Redis index evidence, preparation, duplicate idempotency, delivery, and joined state.
- The sibling backend now creates and queries those vectors through its backend-only OpenRouter credential with `nvidia/nemotron-3-embed-1b:free`, and rejects vectors carrying another model ID. The frontend remains provider-neutral, exposes no system key, and continues to show the normal save/retry preparation flow when an older index becomes non-ready.
- Changed files: `src/components/ProjectIndexingBlocker.tsx`, `src/pages/recruiter/ProjectSettings.tsx`, `src/components.css`, `verify-recruiter-ui.mjs`, recruiter deep dive, and affected anchors in both services.
- Verification: full repository lint and production build pass. The background bar/disabled activation contract is covered by the current component flow, while runtime modal/inert/scroll-lock behavior remains separate.

## Future Task Routing

- Visual/layout request → read Design, WorkspaceShell/page, relevant CSS, all role callers if shared.
- Auth/session request → auth page/service/store, `AuthRoutes`, API interceptors, route guards, backend `JwtService`/security/auth controller and role-specific expiry properties.
- Candidate/editor request → InterviewEntry, EditorPage, editor/timer stores, project/AI services, terminal/screen hooks, backend access/session/terminal services.
- Recruiter request → first confirm the running app CWD is `/Users/ronit/Startup/Mutex/mutex-web-service`, then inspect dashboard/settings/resource catalog/chat, recruiter service, and backend recruiter/project services as applicable.
- Tenant request → tenant page/service, auth store, backend tenant controller/repository ownership.
- Admin request → admin pages/services/store/guard, backend admin controllers/security.
- API mismatch → change and verify both repositories together.
- Startup issue → backend run script/Compose/config; do not edit frontend UI to mask it.
- Browser title/favicon issue → `index.html`, `BrowserIdentity.tsx`, `src/assets/logo.png`, generated favicon assets, `public/site.webmanifest`, and target-browser cache/network inspection.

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

2026-07-31

## Recruiter notifications and protected candidate files (2026-07-27)

- Dashboard, recruiter resource pages, and Project Settings expose one shared
  bell notification center. It polls recruiter-owned pending command approvals
  and candidate-authored messages, persists a bounded read/resolved history,
  and supports approval decisions without reopening the live viewer.
- Candidate recruiter chat combines signalling delivery with three-second
  database reconciliation. It deduplicates messages, persists a read cursor,
  shows a numeric launcher badge, and plays the shared incoming-message cue.
- Recruiter candidate messages and command approvals use the same sound cue.
  Browser autoplay policy still requires a prior user gesture before Web Audio
  can play.
- Candidate file listings filter runtime Dockerfiles and dotenv-style paths in
  both the backend and frontend. Direct backend content access is also blocked,
  so the frontend filter is not the security boundary.
- Verification: full frontend ESLint passes with zero errors/warnings,
  production build passes, and the sibling backend full test suite passes.

## Versioned project runtime handoff (2026-07-25)

- Project Settings now provides a masked `Container Environment` dotenv textarea on the Starter Files tab. Its write-only `environmentFile` payload is sent only when changed; an empty changed payload clears it, while omission preserves the stored configuration. Existing values never return to the browser, and the UI shows only `environmentConfigured`.
- `Project` now carries optional `projectArchiveKey`, `imageStatus`, and `currentImageId`.
- Backend and frontend now use canonical R2-neutral `projectArchiveKey` and `skillArchiveKey` contracts. Obsolete AWS/local-S3 names and the duplicate output-token alias were removed atomically after the development database cleanup.
- On 2026-07-27, project/session persistence was normalized: project configuration remains in `projects`, recordings expose one complete-video ID/object instead of chunk keys, and project Docker readiness uses `currentImageId`. Full frontend lint and production build pass; the sibling backend's 115 tests pass.
- Project Settings treats code-index preparation as complete when indexing is COMPLETED with `indexedChunkCount > 0`, and runtime preparation as complete when an archived project image is READY. Its sticky bar/poller runs after upload/file-index refresh, while the blocker is runtime-only; both merge only preparation fields and retain unsaved form values.
- The single-email `+` intent never starts/joins preparation; it sends only after both readiness states are already satisfied.
- Next and activation selection start no preparation. Upload starts a full background code index; starter-file edit/delete starts an exact file-scoped refresh. Neither constructs an image. The last-tab action reads `Save` for ACTIVE and `Save Draft` otherwise, and only it calls project finalization/image construction without repeating indexing.
- Backend candidate join performs no image build/fallback; one READY-mapped container is created per candidate session and lives to the recruiter deadline. Tests run in that live candidate workspace.
- On 2026-07-28, New Challenge became server-first: Dashboard creates a real
  MongoDB `DRAFT` before opening Project Settings. The wizard debounces and
  serializes draft updates, shows Saving/Draft saved/retry state, preserves its
  browser reload fallback, and leaves failed or abandoned work reopenable from
  the challenge list. A missed empty-table CTA that still opened `/new` was
  corrected to use the same create-draft mutation, and the wizard back arrow
  now flushes the latest server draft after synchronously retaining the local
  fallback. If the former `/new` flow left a safe browser draft, the next
  server-first creation moves it to the real project-scoped key with a fresh
  timestamp so the entered fields are restored and autosaved. Runtime
  preparation remains exclusive to final Save.
- Verification for the resumable-draft change: frontend lint and production
  build pass with zero errors/warnings, the sibling backend passes all 216
  tests, and both repository diff checks pass.
- Project Settings now uses only its original sticky setup bar for readiness.
  The Candidates-specific notice was removed. The bar spans embedding,
  indexing, final-Save-required, Docker image creation, and failure states, and
  disappears only after the usable index plus required READY image mapping are
  present. Existing candidate rows remain available while invitation controls
  stay locked.
- Fixed the 2026-07-25 candidate terminal reconnect storm: an inline preview callback had been an effect dependency, so editor renders reopened sockets roughly every two seconds until Docker’s HTTP pool timed out. Terminal callbacks are now ref-backed, `projectId` is the only socket lifecycle dependency, one guarded socket/reconnect timer is allowed, and the sibling backend single-flights provisioning per session.
- Verification: full frontend lint zero errors/warnings, production build
  passes, backend 67 tests pass, and both diff checks pass. The later
  2026-07-26 route split removed the former build advisory.

## Candidate deadline synchronization handoff (2026-07-26)

- The visible candidate countdown now derives each tick from an absolute local deadline seeded by backend `remainingSeconds`; background-tab or device-sleep timer throttling can no longer leave the display minutes behind.
- Candidate project state refreshes every 30 seconds in the background and on focus. A backend `410` overrides cached React Query data and immediately renders the full-page `Time's Up` state; `403` remains a distinct candidate-access error with the backend's safe explanation.
- Local zero or terminal close code `4001` stops capture, unmounts the terminal, and prevents further connection attempts. Terminal policy/access/not-found closes are also non-retryable; only infrastructure disconnects retain the five-second retry.

## Recruiter recording duplicate-access compatibility (2026-07-26)

- The backend now returns one newest active access row per normalized candidate and tolerates historical duplicate access/recording documents. The Candidates table and its eye action keep the same single-candidate live/recording/no-recording UI.
- Recruiter revoke remains one action; the backend deactivates every matching legacy access row.

## Production responsive UI handoff (2026-07-26)

- `src/components/ui/DataTable.tsx` is now the only raw table implementation.
  It provides typed columns, search, reusable typed filters, combined reset and
  result counts, sort, pagination, loading/empty/no-match states, semantic
  desktop rows, and responsive cards.
- Recruiter projects/candidates, tenant recruiters, platform admins/tenants,
  and candidate test results all use this primitive.
- Sanitized Markdown tables remain the sole raw-table exception because they
  represent message content rather than an application dataset.
- At 900px and below action columns move to card footers. The candidate eye,
  chat, secure-link, and trash controls wrap and remain at least 44×44px; the
  old candidate table fixed minimum and page-level horizontal scrolling are
  gone.
- Shared mobile CSS covers workspace top bars, dashboards, forms, dialogs,
  recruiter chat, admin login/editor grids, and the candidate IDE. Editor and
  settings tab strips remain intentionally scrollable.
- Shared `Modal` now has dialog semantics, focus trapping/restoration, Escape
  handling, safe backdrop closing, and body-scroll restoration.

## Server-pagination handoff (2026-07-28)

- `src/types/index.ts` owns `PageRequest`/`PageResponse`;
  `src/hooks/useServerTable.ts` owns controlled page/search/filter/sort state;
  and `DataTable.serverPagination` renders server totals without locally
  reprocessing the current page.
- Admin users/tenants/tenant admins, tenant recruiters, recruiter projects,
  project candidates, and candidate project sessions request one backend page.
- Candidate/recruiter/live chat and AI thread/message histories load newest
  page first and expose `Load older`; merge logic removes optimistic/WebSocket
  duplicates.
- Candidate and recruiter file explorers request 100 paths per page and expose
  `Load more files`. The candidate explorer continues hiding environment and
  generated runtime files.
- Frontend `npm run lint` has zero errors and `npm run build` passes. Do not
  reintroduce a claimed legacy lint baseline.
- Verification passes: full lint, production build, diff check, and the
  1440×1000 plus 390×844 production-preview browser suite. The mobile suite
  checks candidate card conversion, action bounds, touch-target size, and zero
  document overflow.
- All page routes are `React.lazy` boundaries behind the accessible shared
  route loader. The initial production JavaScript is approximately 283 kB
  before gzip (down from about 961 kB), Project Settings and the candidate
  editor ship separately, and Vite emits no large-chunk advisory.

## Candidate AI Markdown handoff (2026-07-26)

- `AiChat` renders every bubble through the shared lazy `MarkdownMessage`
  component using `react-markdown` plus `remark-gfm`.
- GFM tables, task lists, headings, emphasis, links, blockquotes, and code are
  styled for both assistant and user bubbles. Table/code overflow is local to
  the bubble; raw HTML and automatic remote-image loading stay disabled.
- The separate Markdown chunk preserves the candidate editor performance
  baseline. Full frontend lint and production build pass with no Vite
  large-chunk advisory.

## Persistent candidate AI chat handoff (2026-07-26)

- `AiChat` now loads Mongo-backed thread summaries/details, creates real new
  threads, streams chunks into the visible assistant message, and refreshes
  thread titles/counts after completion.
- Closing the panel no longer destroys state because `EditorPage` keeps the
  component mounted behind `hidden`. A refresh restores the newest thread from
  the backend, and the history side sheet can open any owned thread.
- Multiple recruiter-configured models use a composer-footer dropdown. The
  header no longer contains model/session/clear controls.
- Candidate recruiter chat moved from the bottom-right to the bottom-left
  desktop position and above the mobile activity bar.
- Browser verification at 1280×800 and 390×844 confirmed Markdown tables,
  two history rows, New chat, close/reopen preservation, neutral composer focus,
  the lower model selector, and zero document overflow.

## AI credential edit display handoff (2026-07-28)

- Editing an AI model loads the actual saved provider key from the dedicated
  recruiter credential endpoint after both role and project ownership checks.
  The original key is prefilled in the same masked-by-default input used while
  adding a model, and the eye control reveals it.
- The former preservation sentence and fixed dummy mask are gone. General
  project reads and every candidate contract continue to omit provider keys.

## Candidate tenant branding handoff (2026-07-28)

- The secure invitation preflight supplies the project owner's current tenant
  company name, logo key, and allowlisted theme color. `InterviewEntry` uses
  them before OTP, including the project-not-ready state.
- OTP verification persists the same branding with candidate auth.
  `EditorPage`, candidate AI chat, submission progress, primary actions, and
  workspace accents therefore retain the tenant theme across refresh.
- `EditorPage` also reloads the authenticated candidate profile on mount and
  window focus, then refreshes persisted branding. Existing candidate logins
  with no branding no longer remain on the orange fallback.
- Branding is presentation only and is always derived by the backend through
  invitation → project owner → recruiter tenant → `tenant_settings`; candidate
  requests cannot choose a tenant.

## Recruiter system prompt handoff (2026-07-28)

- Recruiter AI Settings now exposes an optional 8,000-character system-prompt
  textarea for every project LLM option. Add/edit, provider switching, and
  same-tab refresh retain it in the existing project/provider draft envelope.
- Saving writes the trimmed prompt with the LLM option; reopening Edit restores
  it. The UI explains that it accompanies every candidate request and that
  Mutex confidentiality protections remain higher priority.
- Candidate model contracts do not include the prompt. Backend
  `CandidatePromptPolicy` is the enforcement boundary and composes the saved
  recruiter instructions into the provider system message.
- Verification: frontend lint and production build pass, and the repository
  diff check is clean.

## Public landing and API-origin handoff (2026-07-28)

- `/` is now a semantic, product-led landing page with no public sign-in
  action, a configured external YouTube demo journey, an advanced
  representative workspace, platform/workflow/experience/trust/contact
  sections, and a complete footer containing real anchors plus
  host-validated social destinations.
- Copy is synchronized with current product behavior: invite-only candidate
  entry, Start test plus OTP, background code indexing, final-Save runtime
  preparation, deadline-bound candidate workspaces, configurable AI, live or
  recorded review, command approvals, and tenant branding.
- The page uses scoped `.landing-next*` styles and the canonical `BrandLogo`.
  Material 3 principles influenced semantic roles, restrained elevation,
  focus/touch behavior, and responsive grids without changing Mutex orange or
  introducing a UI package.
- The AI-era message evaluates deliberate AI collaboration rather than AI
  avoidance. The flow says `Invite candidates`, the hiring-team experience
  calls out AI-use analytics, and the login help link now says `Contact us`.
- The contact form submits through `publicService` to exact
  `POST /api/public/contact`, keeps no browser-side draft, and renders
  accessible success/error feedback. Name, work email, company, and message
  are visibly marked with a themed `*`, expose required semantics, and retain
  browser length constraints; the backend independently validates the same
  mandatory bounds.
- Frontend lint and production build pass. Headless production-preview
  inspection confirms the final desktop layout and exact 390px/320px mobile
  emulation have zero document overflow; Sign in remains visible on mobile
  and the compact label becomes `See demo` only at 360px and below.
- `services/deploymentConfig.ts` now derives the standard API and tenant hosts
  from `VITE_ROOT_DOMAIN`; `services/apiConfig.ts` exports the resulting HTTP
  and WebSocket origins. Optional host-layout overrides remain centralized.
  Admin auth, Axios, AI streaming, terminal, editor, capture, and recording
  consumers no longer keep independent localhost fallbacks.
- Frontend lint and production build passed. Production-preview inspection
  passed at 1440×1000 and exact 390×844 emulation with `scrollWidth ===
  clientWidth`; every in-page navigation target exists.
- The dependency audit upgraded all currently actionable production and build
  findings. The remaining non-zero npm finding is React Router's RSC action
  advisory; this Vite frontend is a client-only `BrowserRouter` SPA with no
  RSC/framework actions and is on the latest 7.18.1 release. Track the upstream
  patch and do not misreport the audit as clean.

## Candidate submit, finish, and results handoff (2026-07-31)

- Candidate Submit is now a repeatable test run until the authoritative
  deadline. The dismissible result modal reports passed/total cases; closing it
  returns to the same editor, terminal, AI, recruiter chat, and active screen
  capture.
- Finish Test is a separate action beside Submit. Its confirmation displays
  remaining time and requires acknowledgement. Only confirmed Finish Test
  performs early completion, clears candidate authentication, and replaces the
  route with `/interview/completed`.
- `CandidateCompletion` renders a tenant-branded thank-you message from
  sanitized same-tab completion data. The global Axios `401` handler exempts
  that public route so a late request cannot redirect the candidate to
  recruiter or tenant login.
- Project Settings now has a Results tab. Each row uses backend access data to
  show candidate email, latest tests passed/total, and elapsed seconds from
  test start to latest submission.
- Interview entry resumes only an `ACTIVE` session. Legacy completion URLs and
  candidate session IDs are never used as a substitute for the opaque
  invitation route.
- Frontend lint and production build passed for this lifecycle change. The
  recruiter live/recording experience was intentionally left unchanged.

## Cross-device responsive polish and Platform balance (2026-07-31)

- The landing Platform grid now uses three equal laptop/desktop columns. `Real
  codebase challenges` and `AI on your terms` span two columns, producing
  `2+1`, `1+2`, then an equal three-card final row containing AI-use analytics,
  live/recorded review, and Tenant-aware controls. The tenant card is no longer
  narrow and alone.
- At 1100px and below, the first Platform card spans a two-column row and every
  remaining card pairs naturally. At 560px and below, all cards become one
  column. The measured 1024px and 1366px layouts match this contract without
  horizontal overflow.
- Tenant login keeps the organization logo/name visible in the form column
  when its desktop story panel is hidden. Login inputs are 48px high;
  password-visibility, contact/forgot, landing navigation/footer, workspace
  primary actions, and coarse-pointer icon controls have keyboard-accessible,
  touch-safe targets.
- Candidate project loading and failure screens use the shared padded
  `.candidate-project-state` surface with `100dvh` sizing and wrapping copy, so
  fallback content remains centered without clipping on short or narrow
  devices.
- `npm run build`, `npm run lint`, and `git diff --check` passed for the changed
  frontend files. Browser audits found no horizontal overflow or visible
  sub-40px interactive target on public/auth routes at 320, 375, 768, and 1440
  CSS pixels or on authenticated recruiter, skills, MCP, tenant-admin, and
  candidate fallback routes at 320, 768, and 1440. The legacy recruiter
  harness remains a known stale-selector issue, not a passing gate.
