# UI-Level Module Deep Dive: recruiter

The **Recruiter** module coordinates test creation, candidates invitation, live video monitoring, customized AI restrictiveness options, and real-time terminal shell command approval.

Recruiter identity is persisted for at most 30 days, bounded by JWT expiry. `/recruiter` and project settings require `RECRUITER`; the public root/login redirect back to `/recruiter` while the session is valid. The tenant brand returns directly to `/recruiter`, and only logout/expiry/backend rejection clears the client session.

---

## 1. Directory Structure & File Map

The frontend files for the Recruiter module are mapped below:

```
frontend/
└── src/
    └── pages/
        └── recruiter/
            ├── Dashboard.tsx           # Recruiter workspace, project list, and sidebar navigation
            ├── ProjectSettings.tsx     # Multi-tab challenge and candidate administration view
            ├── RecruiterChatPanel.tsx  # Candidate chat overlay with command approval controls
            └── ResourceLibrary.tsx     # Recruiter-wide skills and MCP tools library

frontend/
└── src/
    └── components/
        └── ProjectIndexingBlocker.tsx  # Accessible full-page indexing progress lock

frontend/
└── src/
    └── store/
        └── recruiterResourcesStore.ts  # Skill catalog, safe MCP cache, legacy assignment migration

frontend/
└── src/
    └── utils/
        └── skillArchive.ts             # Safe SKILL.md ZIP parsing and field derivation
```

---

## 2. API Integration Points & Services

API endpoints are integrated within the pages and modals of the recruiter module:

### Shared tenant branding

- `GET /api/recruiter/branding` returns the authoritative tenant company name,
  public logo key, allowlisted theme, and update timestamp.
- `PUT /api/recruiter/branding` accepts multipart `companyName`, `themeColor`,
  and an optional replacement `file`.
- `useRecruiterBranding` supplies the result to Dashboard, Resource Library,
  and Project Settings. The logo URL carries the update timestamp as a cache
  token so a replacement is visible immediately.
- The account menu opens Organization settings. Tenant-admin name, email, and
  phone are fixed context; only company name, logo, and theme are editable.
  The save updates the tenant record, so every recruiter assigned to that
  tenant receives the same branding on its next read.

### Project preparation lifecycle

`ProjectSettings` consumes backend-owned `indexingStatus`, `indexedChunkCount`, and `imageStatus/currentImageId`. Archive upload and file update/delete each start a full MongoDB project-embedding replacement; final Save separately prepares Docker. One tenant-themed sticky Project setup bar remains below the project header throughout every incomplete stage: waiting for source, background embedding/indexing, final-Save-required, Docker image creation, or a failed stage. It disappears only after a usable current index and, for archived challenges, `imageStatus == READY` plus a non-empty `currentImageId`. The final-page Activate control remains disabled until status is `COMPLETED` with a positive indexed chunk count. Only archived-runtime `BUILDING` uses `ProjectIndexingBlocker`, marks the underlying page inert and `aria-hidden`, focuses the modal dialog, and locks body scrolling.

Clicking New Challenge first calls `POST /api/recruiter/projects/draft`.
Dashboard waits for the returned MongoDB project ID and then opens
`/recruiter/projects/{id}/settings`; an error refreshes the project list in
case persistence succeeded before the response failed. Both the workspace
header action and the empty-dashboard Create your first challenge action use
this same mutation; neither may navigate directly to the legacy `/new` route.
While that persisted project remains `DRAFT`, Project Settings debounces changes for 900 ms and
serializes owner-scoped `PUT /api/recruiter/projects/{id}` calls so an older
response cannot overwrite a newer edit. The header reports Saving draft,
Draft saved, or a retry action. Its own back arrow first writes the reload
fallback synchronously, waits for any queued save, and flushes the latest
server payload before returning to Dashboard. The challenge remains on Dashboard and can be
reopened after refresh, back navigation, upload failure, or final-save failure.
The scoped browser reload draft remains a fallback for edits newer than the
last acknowledged server update.

The project-setup bar uses `role=status`/`aria-live`, the shared tenant accent, compact responsive spacing, and a stage label. Its copy changes without replacing the component: embeddings/indexing run in the background; after they complete it names the actual last-page `Save` or `Save Draft` action required by the current activation state; during image publication it reports Docker image creation; failures remain visible with safe corrective guidance. The runtime blocker displays the preparation headline and announces progress while final runtime publication owns the page. Adding an LLM option updates only the draft and uses the same explicit final-action wording; it does not by itself make a previously READY runtime stale.

While preparation is active, the page polls `GET /api/recruiter/projects/{projectId}` every 1.5 seconds. The response merges only indexing count/status and image preparation fields into the current form; recruiter edits already in memory are not replaced. Upload/edit indexing completes at `COMPLETED` with `indexedChunkCount > 0` and enables Activate, but the same bar remains in its final-Save-required state while runtime is stale. Final-Save runtime preparation removes it only at image `READY` with a published mapping ID. Either FAILED state stops polling and leaves the bar visible with actionable guidance. Transient polling failures retain the current safe preparation state and retry. Timer and runtime scroll-lock state are cleaned up on status change or route unmount.

Submitting a candidate while indexing or an archived-project image is not ready does not start preparation. The page retains the entered email and tells the recruiter to complete the wizard and use the final Save first. The backend readiness precondition remains authoritative.

`handleInviteCandidate` independently requires `COMPLETED` indexing, positive `indexedChunkCount`, and READY image state for archived projects before calling `POST /api/recruiter/projects/{projectId}/share`. Until then the email input and `+` button are disabled with visible guidance. This is an early UX guard only: backend Redis/project/share/runtime checks remain authoritative.

Wizard Next, activation selection, upload, and starter-file edits never invoke Docker. Folder upload excludes dependency, virtual-environment, cache, generated-build, VCS, and secret paths before creating the ZIP, rejects the filtered archive above 100 MB, and reports how many files were skipped. Upload and file edits report that a full code-index rebuild started. The `Activate`/`Deactivate` control is available only on the last tab. On that tab, an active challenge shows `Save`, while a non-active challenge shows `Save Draft`; either final action persists the complete form through `PUT /api/recruiter/projects/{projectId}/finalize` and awaits image publication without repeating indexing. The frontend never selects an image tag or asks a candidate to build; candidate terminal setup consumes the backend-published READY mapping and one deadline-bound workspace.

The recruiter challenge wizard keeps a versioned, recruiter/challenge-scoped
reload draft for safe unfinished fields. Details, tags and the partial tag,
language/category/difficulty/time/runtime-path selection, activation choice,
test cases, an open test-case drawer, the current safe candidate email, the
active tab, and the AI-settings modal state survive reload. Unsaved project
file-editor text is restored only for non-environment/non-credential-like
paths. Final save clears the persisted challenge-detail draft, and an
individual invite or test-case save clears its completed input through normal
state updates.

The Starter Files tab also owns the optional `Container Environment` editor. It accepts pasted dotenv text, masks the current draft by default, and allows an explicit eye-button reveal. The draft stays only in component memory. A changed non-empty draft sends the write-only `environmentFile` field, a changed empty draft removes the configuration, and omission preserves it. Successful create/finalize clears the browser draft; project reads return only `environmentConfigured`, never the stored values. Folder ZIP creation continues to exclude `.env`, private-key, and certificate files.

The Candidates tab has no staged browser queue and no Invite All action. Submitting the email input with Enter or the `+` control normalizes one email, rejects an already-active local row, and sends `{ "emails": ["candidate@example.com"] }`. The endpoint returns the processed persistent access row, which is upserted immediately without depending on a second fetch. A later invite therefore sends only the new address and preserves every earlier candidate.

`GET /api/recruiter/projects/{projectId}/access` is still the page-load, refresh, tab-entry, and ten-second visible-tab polling source of truth. Its `ProjectAccess.status` is rendered as `Sending`, `Invited`, `Joined`, `Completed`, `Expired`, `Delivery failed`, or `Link update required`, with separate invitation, join, and completion timestamps. `Completed At` is terminal Finish Test/deadline completion time and remains `—` across ordinary test submissions while the attempt stays active. The Results tab reads the same access response and shows candidate email, latest tests passed/total, and elapsed time from test start to the latest Submit. A list failure renders an inline Retry state rather than the false empty copy. Delivery failure leaves the email available for retry; pre-token rows expose a labeled `Send secure link` action; Invited/Joined/Sending rows cannot be accidentally resent from the browser. The list GET never sends email.

### Page: `Dashboard`
- **Sequence:** 1
  - **Call:** `GET /api/recruiter/projects`
  - **Request:** None (Implicit Bearer Token authorization header)
  - **Response:** `Project[]` (array of projects)
- **Sequence:** 2
  - **Call:** `POST /api/recruiter/projects/draft`
  - **Request:** None beyond the authenticated recruiter
  - **Response:** `Project` (the persisted resumable draft)
- **Sequence:** 3
  - **Call:** `POST /api/recruiter/projects/upload`
  - **Request:** `FormData` (containing `name`, `description`, and `file` as the project ZIP archive)
  - **Response:** `Project` (the created project object)
- **Sequence:** 4
  - **Call:** `POST /api/recruiter/projects/generate`
  - **Request:**
    ```json
    {
      "description": "string",
      "dockerImage": "string (optional)",
      "difficulty": "string",
      "category": "string",
      "language": "string",
      "apiKey": "string (optional)",
      "model": "string (optional)"
    }
    ```
  - **Response:** `Project` (the AI-generated project object)
- **Sequence:** 5
  - **Call:** `DELETE /api/recruiter/projects/{projectId}`
  - **Request:** URL Path parameter `projectId` (string)
  - **Response:** Empty success payload (void)

### Page: `ProjectSettings`
- **Sequence:** 1
  - **Call:** `GET /api/recruiter/projects/{projectId}`
  - **Request:** URL Path parameter `projectId` (string)
  - **Response:** `Project`
- **Sequence:** 2
  - **Call:** `GET /api/recruiter/projects/{projectId}/access`
  - **Request:** URL Path parameter `projectId` (string)
  - **Response:** `ProjectAccess[]` (list of invited candidate access records)
- **Sequence:** 3, after the recruiter clicks the eye for a completed candidate
  - **Call:** `GET /api/recruiter/projects/{projectId}/recordings/{email}`
  - **Request:** URL Path parameters `projectId` (string) and URL-encoded `email` (string)
  - **Response:** Newest playable completed recording metadata with one `recordingId`/`storageKey`, or 404 when none exists
- **Sequence:** 4, load the selected complete recording
  - **Call:** `GET /api/recruiter/recordings/{recordingId}/content`
  - **Request:** Authorized URL path parameter `recordingId`
  - **Response:** Protected complete WebM Blob

Candidate capture/upload remains independent of `viewingCandidate`. Candidate access rows include effective `sessionStatus` plus actual `screenLive` sender presence. Eye click performs a fresh access read: `screenLive` or `ACTIVE` opens WebRTC before recording metadata is requested. Candidate and recruiter signaling sockets use their own tab-local authenticated token, so simultaneous same-origin test tabs cannot swap sender/receiver roles through the shared local-storage mirror. Signaling frames are processed in arrival order, early remote ICE waits for the SDP description, the candidate socket retries while its display track remains live, and the recruiter receiver also reconnects after transient closure. Only without live does completed non-empty metadata open playback; otherwise the explicit `NO RECORDING` modal appears. Thus an older recording cannot override the current stream.
- **Sequence:** 5
  - **Call:** `PUT /api/recruiter/projects/{projectId}`
  - **Request:** `Partial<Project>`
  - **Response:** `Project` (the updated project object)
- **Sequence:** 7
  - **Call:** `GET /api/recruiter/projects/{projectId}/files-tree`
  - **Request:** URL Path parameter `projectId` (string)
  - **Response:** `string[]` (flat array of file paths)
- **Sequence:** 8
  - **Call:** `GET /api/recruiter/projects/{projectId}/file-content`
  - **Request:** Query parameter `path` (string)
  - **Response:** String (raw file content)
- **Sequence:** 9
  - **Call:** `POST /api/recruiter/projects/{projectId}/upload`
  - **Request:** `FormData` (containing `file` as the project ZIP archive)
  - **Response:**
    ```json
    {
      "key": "string (R2 object key)"
    }
    ```
- **Sequence:** 10
  - **Call:** `PUT /api/recruiter/projects/{projectId}/files`
  - **Request:** Query parameter `path` (string) and JSON payload `{ "content": "string" }`
  - **Response:** Empty success payload (void)
- **Sequence:** 11
  - **Call:** `DELETE /api/recruiter/projects/{projectId}/files`
  - **Request:** Query parameter `path` (string)
  - **Response:** Empty success payload (void)
- **Sequence:** 12
  - **Call:** `PUT /api/recruiter/projects/{projectId}/testcases/{tcId}`
  - **Request:** URL Path parameters `projectId` (string) and `tcId` (string), and test case payload JSON
  - **Response:** `Project`
- **Sequence:** 13
  - **Call:** `DELETE /api/recruiter/projects/{projectId}/testcases/{tcId}`
  - **Request:** URL Path parameters `projectId` (string) and `tcId` (string)
  - **Response:** `Project`
- **Sequence:** 14
  - **Call:** `POST /api/recruiter/projects/{projectId}/share`
  - **Request:**
    ```json
    {
      "emails": ["string"]
    }
    ```
  - **Response:** `ProjectAccess[]`, containing the persistent processed access record(s). The current page sends one email per action.
- **Sequence:** 15
  - **Call:** `PUT /api/recruiter/projects/{projectId}/access/{email}/revoke`
  - **Request:** URL Path parameters `projectId` (string) and `email` (string)
  - **Response:** Empty success payload (void)
- **Sequence:** 16
  - **Call:** `GET /api/recruiter/projects/{projectId}/share-link`
  - **Request:** URL Path parameter `projectId` (string)
  - **Response:**
    ```json
    {
      "link": "string (public landing link)"
    }
    ```
LLM options are project-owned and are saved only through the normal project create/update/finalize payload. There is no per-candidate LLM settings endpoint.

### Page: `RecruiterChatPanel`
- **Sequence:** 1
  - **Call:** `GET /api/terminal/approvals/{projectId}`
  - **Request:** URL Path parameter `projectId`; shared Axios supplies recruiter Bearer authentication
  - **Response:** `ApiResponse<CommandApprovalRequest[]>`
- **Sequence:** 2
  - **Call:** `POST /api/terminal/{sessionId}/approve-command?approved={boolean}`
  - **Request:** Query parameter `approved` (boolean)
  - **Response:** `ApiResponse<void>`

### Page: `LlmConfigModal`

The provider selector supports OpenAI, OpenRouter, Anthropic, Google Gemini, and Custom while preserving the Mutex orange/neutral design. OpenRouter uses an `sk-or-v1-...` password-field placeholder. Entering a key triggers model discovery after an 800 ms debounce, and **Test Connection** repeats that real backend call rather than simulating success. Both paths trim the key before transmission. Provider/key changes cancel the prior automatic result so a late response cannot populate the wrong provider. Automatic failures remain toast-free while typing but render sanitized inline status; explicit Test Connection failures also use a toast. No raw response body or API key is displayed.

Fetched models are shown in a custom searchable dropdown. Opening it focuses the search field; matching is case-insensitive against the exact provider model ID. Results remain in a bounded scroll area, the current selection is marked in orange, long IDs retain a full-value tooltip, and a query with no results displays an explicit empty state. Selecting a result closes the dropdown and initializes the separate input and output allowances to that model's backend-supplied maximum capacities; the recruiter may then type lower budgets. Pressing Enter also selects when only one filtered result remains. Reopening an already saved option preserves its explicitly configured lower values.

`LlmConfigModal` keeps a separate project-scoped draft for every provider. Each draft includes credentials, custom endpoint/secret, selected/custom model, one exclusive mode, input/output candidate allowances, a recruiter system prompt, selected tool names, and an existing skills key. The safe draft envelope is stored in tab-scoped `sessionStorage`, so provider switching and same-tab refresh restore the correct provider state. MCP connection JSON/environment values, available model/tool catalogs, and unsaved browser `File` objects are intentionally not stored.

The optional system-prompt textarea accepts at most 8,000 characters and is
saved on that project LLM option. The backend includes it in the provider
system instruction for every candidate message and every agentic tool
iteration. It can add challenge-specific behavior and guardrails, but the
platform confidentiality policy remains higher priority. Candidate settings
and public LLM-option contracts never expose this prompt.

Every saved AI-model card exposes labelled Edit and Delete controls. Edit
reopens the same modal with the option's provider, model, mode, budgets, system
prompt, tools, and skills, then replaces that exact option ID rather than appending a
duplicate. Recruiter project responses expose only
`credentialConfigured`/`toolConnectionConfigured` booleans for encrypted
values. Opening Edit performs a separate owner-authorized credential request
for that exact project and option, then prepopulates the original API key in
the same masked-by-default input used while adding a model. Its eye action
reveals the actual value. General project/list responses and all candidate
contracts still omit the key. A new provider or model requires a replacement
key and live model discovery. Add and edit modes use independent
project/option-scoped tab drafts.

Capabilities have operational meaning:

- Text Generation and Action Model are radio choices; exactly one is always selected.
- Text Generation is chat-only and hides the tools panel.
- Selecting Action Model immediately opens `McpToolSelectionModal`.
- The modal groups verified recruiter-library entries into registered servers, searches servers/tools, and reveals one server's exact cataloged tools on click.
- Required environment values are masked and live only in the active dialog. The resulting stdio JSON is sent through the existing write-only project-save contract and encrypted by the backend.
- `llmCapabilities.ts` migrates absent/invalid legacy state to `["text"]` and old state containing both values to `["action"]`.
- `POST /api/recruiter/llm/tools/discover` returns the live server's tool names/descriptions.
- The recruiter must explicitly check at least one tool before saving Action Model.
- Selecting a different registered server clears stale selected tools.
- The backend remains authoritative: it sends and executes only the selected names that still exist in the live MCP catalog.

Input and output allowances are grouped as the candidate session token budget.
Each uses a text-entry numeric control with no browser stepper arrows, selects
the current amount on focus for quick replacement, accepts pasted digits, and
normalizes the value on blur. The input helper explains that prompts and
context count toward the session; the response helper covers all model output.
Both fields show the selected model's corresponding maximum, validate the
`1..maximum` range, and persist on project `llmOptions`. The sibling backend
loads those project-owned limits and tracks usage per candidate session in
Redis; these controls are not display-only.

Skills configuration accepts a ZIP for an already saved project. The frontend uploads immediately through the owner-scoped endpoint during settings save, then stores only the returned key on the option. The browser never persists a local path or an unsaved `File`.

API-key and secret inputs remain masked by default. Provider secrets are marked
as non-login fields and use secure text masking where the browser supports it,
with a password-input fallback, so selecting a model does not trigger a website
password save/update flow. Their eye buttons expose only the
recruiter-entered current-tab draft and use explicit show/hide accessible
labels. Provider switching, modal close, and successful save reset visible
fields to masked. Logout or invalid/expired ordinary-auth rehydration removes
every LLM credential draft; closing the browser tab also removes session
storage.

- **Sequence:** 1
  - **Call:** `POST /api/recruiter/llm/models/fetch`
  - **Request:**
    ```json
    {
      "provider": "openai | openrouter | anthropic | google",
      "apiKey": "string",
      "endpoint": "string (optional)"
    }
    ```
  - **Response:**
    ```json
    [
      {
        "id": "string (model identifier)",
        "inputTokenLimit": 12345,
        "outputTokenLimit": 4096
      }
    ]
    ```
  - For `openrouter`, input capacity comes from `context_length`; output capacity prefers `top_provider.max_completion_tokens`.
  - The backend converts OpenRouter key, credit, permission, rate-limit, and provider-availability failures into safe application responses. In particular, provider-key rejection is not returned as local HTTP 401, because the shared Axios 401 interceptor correctly treats local 401 as an expired Mutex session and logs the recruiter out.
  - The API key is used only by the authenticated backend request and must never be rendered back into the UI or copied into frontend configuration.
- **Sequence:** 2
  - **Call:** `POST /api/recruiter/llm/tools/discover`
  - **Request:**
    ```json
    {
      "mcpConfig": "{\"transport\":\"stdio\",\"command\":\"npx\",\"args\":[\"server-package\"]}"
    }
    ```
  - **Response:** Array of `{ "name": "string", "description": "string" }`.
- **Sequence:** 3
  - **Call:** `POST /api/recruiter/projects/{projectId}/skills/upload`
  - **Request:** `FormData` (containing `file` as the skills ZIP archive)
  - **Response:**
    ```json
    {
      "key": "string (R2 object key of skills zip)"
    }
    ```

---

## 3. UI Component Breakdown

### `Dashboard`
Catalog of challenges. Includes manual creation overlays, AI-driven challenge generator dialogs, and navigation to configurations.

### `ProjectSettings`
A detailed tabbed page:
*   **Details Tab:** Basic fields (name, description, difficulty tags).
*   **Codebase Tab:** Interactive file tree and Monaco code editor.
*   **Test Cases Tab:** Drawer to specify test names, inputs, and expected outputs.
*   **Candidates Tab:** Immediate one-email invitation, refresh-persistent access rows, ten-second polling while visible, server-owned delivery/session status, terminal `Completed At`, and one eye action that opens live monitoring before completion or one complete recording afterward. Ordinary Submit remains active; Finish Test and timer-zero completion show `Completed`; abandoned/offline elapsed attempts show `Expired`. Joined, Completed, and Expired rows retain review; live chat remains available only while active. It intentionally contains no browser-only queue, Invite All action, separate Recordings tab, or recording-chunk navigation.
*   **Results Tab:** One backend-owned row per candidate with latest public tests passed/total and elapsed time from test start to the latest Submit.
*   **AI Settings Tab:** Restrictiveness toggles (OpenAI, Gemini, custom provider models, custom prompts).
    Skills configuration and registered MCP server/exact-tool allowlisting live
    here; there is no separate Project Settings resource tab.

### `ResourceLibrary`
The shared page behind `/recruiter/skills` and `/recruiter/mcp-tools`. The route determines whether it renders the recruiter-wide skills catalog or MCP tools catalog. It supports adding/editing named resources, case-insensitive search, and confirmation-backed removal. Removal also cleans legacy assignment references without restoring them as current challenge policy.

Manage Skills starts creation with a ZIP file. `skillArchive.ts`:

- Uses the existing JSZip dependency and reads the package only in the browser.
- Accepts `.zip` input up to 10 MB and 250 non-directory files.
- Ignores `__MACOSX` and `.DS_Store`.
- Rejects absolute and parent-traversal (`..`) archive paths.
- Requires `SKILL.md` and uses the shallowest matching entry as the skill root.
- Parses simple YAML `name` and `description` frontmatter plus the remaining Markdown body.
- Derives a normalized lowercase/hyphen slug from frontmatter name, root folder, or ZIP filename.
- Sets the initial editable resource name to the slug.
- Populates description, instructions, source archive name, and every included path relative to the skill root.

The recruiter can edit slug, name, description, SKILL.md instructions, and individual file paths before save. An existing skill exposes the same form; replacing its ZIP refreshes populated fields while retaining its stable resource ID. Skill cards show the slug, included-file count, source ZIP name, and Edit/Remove controls.

Manage MCP Tools uses `McpToolEditor.tsx`, because an MCP tool cannot be represented truthfully by recruiter-entered display text alone:

- Step 1 captures a human-readable server label and the current backend-supported stdio connection: an allowlisted `node`, `npx`, `python`, or `python3` executable, one exact process argument per line, optional environment variables, and the connection test. Stdio is fixed internally rather than rendered as a read-only field.
- Stdio processes launch on the Mutex backend host through the existing MCP client. The form does not expose Streamable HTTP because that transport has no backend contract in this repository.
- Environment values are masked with an explicit reveal control and stay only in component state. The test sends them through the authenticated endpoint; the long-lived library stores names only. Edit mode restores those names with blank password inputs.
- Step 2 serializes `{ transport: "stdio", command, args, env? }`, calls `POST /api/recruiter/llm/tools/discover`, renders the real `{ name, description }[]` returned from `tools/list`, and requires explicit selection.
- The selected tool's exact server-supplied name and description become the catalog copy without another editable metadata section. Its protocol name remains authoritative.
- Changing command, arguments, or environment configuration invalidates prior discovery. Saving requires a verified connection and at least one selected tool. Every selection becomes a separate catalog entry with a unique server-label/tool-name pair.
- Cards show the exact protocol tool name, server label, process command/arguments, and verification state. Complete discovery catalogs/tool schemas and environment values are not persisted.

### `RecruiterChatPanel`
A fixed floating sidebar. Displays conversation history and provides inline "Approve" and "Reject" buttons for command execution requests.

---

## 4. State Management & Hooks

*   **URL Parameter Hooks:** Uses React Router's `useParams` hook to identify active `projectId` values.
*   **Local State Management:**
    *   `activeChatCandidate`: Tracks the email of the active chat recipient.
    *   `viewingCandidate`: Stores the selected email and derived `live | recording` mode for the unified candidate monitor/reviewer.
    *   `projects` and `candidates`: Caches catalog listings.
    *   Candidate access is reloaded from the backend on page load/tab entry; local state is only the current rendered cache, not invitation persistence.
*   **Persisted Recruiter Resource State:**
    *   Zustand persistence key: `mutex-recruiter-resource-libraries`.
    *   Persisted schema version: `1`. Version-0 MCP entries without verified connection metadata remain editable but are removed from legacy assignments and cannot be selected in AI Settings.
    *   State is partitioned by authenticated `recruiterId` under `libraries[recruiterId]`.
    *   Each recruiter library contains `skills`, safe MCP metadata, and legacy `assignments`.
    *   A skill can contain `skillPackage = { slug, instructions, files, sourceZipName }`.
    *   An MCP entry contains `mcpTool = { serverLabel, transport: "stdio", command, args, environmentVariables, toolName, verifiedAt }`; `environmentVariables` contains names only.
    *   `assignments[projectId]` remains only for migration/cleanup; current Project Settings does not expose or toggle it.
    *   Store actions add, update, validate IDs, avoid duplicate skill names/slugs and MCP server-tool pairs, and clean deleted resource IDs from legacy assignments. Identical MCP tool names from different servers are valid.
    *   Skill descriptor data is browser-local. MCP safe metadata is synchronized from the authenticated registry. Raw ZIP bytes, supporting-file contents, browser `File` objects, MCP environment values, and complete discovered catalogs/schemas are not retained.

---

## 5. Styling, Layout & Assets

*   **Dashboard & Forms:** Styled with the existing dashboard patterns, shared tenant semantic accent, and neutral surfaces.
*   **Sidebar Order:** The recruiter navigation is exactly `Projects` → `Manage Skills` → `Manage MCP Tools`.
*   **Short/Mobile Screens:** `.mw-nav` is the vertical scroll owner between the fixed workspace header and footer, so every resource-management option remains visible and clickable.
*   **Resource Layout:** Library cards and AI Settings server/tool selection use the existing surfaces, borders, typography, focus treatments, and orange selected state. They collapse to one column at mobile width.
*   **Skill ZIP Form:** A dashed pale-orange upload control leads into standard editable fields, a monospace instructions area, and a bounded relative-file editor. At 390 px the upload action wraps and every file row remains inside the viewport.
*   **MCP Connection Form:** Two neutral bordered step cards contain the stdio connection/test and live returned-tool selection. Temporary secrets use password controls; a successful test uses green verification treatment; tool selection uses the standard pale-orange/orange checked state. At 390 px fields, environment rows, actions, and returned-tool cards stack without horizontal overflow.
*   **Project Tabs:** The tab strip scrolls horizontally when necessary, including around 390 px width, without making the document overflow.
*   **Live Monitor:** A visible Full screen control requests browser fullscreen for the entire monitor dialog while preserving candidate video and the chat/approval column together. If the browser API is unavailable, the same control falls back to the full application viewport. Escape restores the normal modal before closing it; mobile stacks video above communication.
*   **Icons:** Implements `MessageCircle`, `CheckCircle`, `PlayCircle`, `XCircle`, `Plus`, `Trash2`, `Edit2`, and `ArrowLeft` from Lucide React.
*   **Transitions:** Glassmorphic overlays blur backgrounds during modal configurations.
*   **In-App Logo:** Recruiter pages resolve the tenant logo and company name from `GET /api/recruiter/branding`, preserving aspect ratio and falling back to `BrandLogo` only when the tenant logo is unavailable.
*   **Browser Identity:** `index.html` references the generated `src/assets/mutex-favicon-32x32.png`, while `BrowserIdentity.tsx` normalizes that same Vite-fingerprinted asset at runtime. `/login` uses a revisioned URL for the same bytes to clear its stale route cache without changing the correct admin favicon.

---

## 6. Security, Routing & Navigation

*   **Token Authorization:** Outbound API calls pass standard JWT headers.
*   **Live Peer Authorization:** Candidate sender and recruiter receiver signaling URLs include the current JWT. The backend accepts the sender only for a matching active verified session and the receiver only for the project owner.
*   **Authenticated Approval Polling:** `ProjectSettings` polls the owner-scoped pending-command endpoint with the shared Axios client, so the recruiter JWT is attached. The native `EventSource` listener and its incompatible Bearer-token contract were removed.
*   **Actionable Notifications:** New command requests raise one toast and remain in a fixed Project Settings tray. The same reusable Approve/Reject cards appear above chat in the standalone recruiter chat and the live monitor, including enlarged mode.
*   **Command Verification:** The browser sends decisions only through the authenticated service. Denied commands are interrupted on the candidate shell; accepted commands receive their withheld Enter.
*   **Logo Rendering:** Organizational branding images are resolved securely from the backend.

---

## 7. Recruiter Resource-Management Contract

### Routes and navigation

| Route | Purpose |
|---|---|
| `/recruiter` | Project list and recruiter home |
| `/recruiter/skills` | Recruiter-wide skills library |
| `/recruiter/mcp-tools` | Recruiter-wide MCP tools library |
| `/recruiter/projects/:projectId/settings` | Project configuration, candidates, results, and AI Settings |

All four routes remain protected by the existing recruiter authentication guard. Resource-management navigation appears directly below Projects in the shared sidebar.

### Global catalogs versus challenge AI configuration

- Recruiters manage Skills and registered MCP servers from the two protected
  left-sidebar pages.
- New skills are created from a valid ZIP with `SKILL.md`; the populated
  descriptor remains editable and browser-local.
- MCP connection values are entered once, encrypted by the backend, and never
  returned; registration can contain multiple explicitly selected discovered
  tools.
- Project Settings has no duplicate resource tab. AI Settings stores the
  challenge's skills configuration plus registered server ID and exact tool
  allowlist.
- Removing a catalog item requires explicit confirmation and preserves
  unrelated items; legacy browser assignment references are cleanup-only and
  are not the current execution contract.

### Storage, API, and dependency boundary

This frontend feature deliberately preserves the existing backend contracts:

- It introduces no new API endpoint and does not alter an existing request or response payload.
- The project badge still uses the existing `GET /api/recruiter/projects` response.
- Library metadata and assignments use the existing Zustand dependency and browser local storage through the persisted key `mutex-recruiter-resource-libraries`.
- Skill ZIP parsing reuses the existing JSZip dependency; no package dependency was added.
- The library persists parsed skill descriptors but not raw archive bytes/supporting-file contents. The project-level `POST /api/recruiter/projects/{projectId}/skills/upload` runtime flow remains separate and unchanged.
- Because no backend resource contract exists yet, catalogs and assignments do not synchronize between browsers or devices and are not an authorization boundary. A future backend implementation must preserve the same recruiter partitioning, project independence, and safe deletion semantics.

### Changed frontend files for this feature

- `src/App.tsx`
- `src/pages/recruiter/Dashboard.tsx`
- `src/pages/recruiter/ProjectSettings.tsx`
- `src/pages/recruiter/ResourceLibrary.tsx`
- `src/store/recruiterResourcesStore.ts`
- `src/utils/skillArchive.ts`
- `src/components.css`
- `verify-recruiter-ui.mjs`
- `anchor.md/Architecture.md`
- `anchor.md/Design.md`
- `anchor.md/Memory.md`
- `anchor.md/PRD.md`
- `anchor.md/Phases.md`
- `anchor.md/Rules.md`
- `docs/frontend_level_recruiter_deepdive.md`

### Verification record

- Production build: `npm run build` passes.
- Focused lint: `npx eslint src/pages/recruiter/ResourceLibrary.tsx src/store/recruiterResourcesStore.ts src/utils/skillArchive.ts` passes.
- Full repository lint: `npm run lint` passes with zero errors and zero warnings after the 2026-07-25 repository-wide typed-contract and hook cleanup.
- This historical browser flow passed at 1440×1000 and 390×844 when recorded,
  covering real ZIP selection, frontmatter/body parsing, slug-based initial
  name, description/instructions/file-path auto-population, post-save editing,
  navigation order, search/removal behavior, two-project isolation, deletion
  cascade, short-screen sidebar scrolling, mobile tab/form scrolling,
  one-column mobile fields/cards, and absence of document-level overflow.
- As of 2026-07-31, `verify-recruiter-ui.mjs` is stale at its removed
  `.rr-skill-zip-input` selector. Update the selector before treating that
  script as a current passing gate.
- The verifier checks the browser favicon and rendered in-app logo independently: the favicon resolves from the generated Vite-fingerprinted 32px asset, while the in-app logo resolves from `src/assets/logo.png`. Direct `/recruiter` and `/admin/login` loads expose the same plain favicon URL; `/login` appends only the stable login revision query.

### Indexing-status verification record

- `npm run build` passes.
- Full lint and production build pass.
- The incomplete-setup contract renders one accessible sticky status bar without making ordinary indexing inert. It keeps Activate disabled until the index is usable, then retains the same bar through final-Save-required and Docker preparation, removing it only after the archived runtime is READY with a mapping ID. Runtime `BUILDING` retains modal/inert/scroll-lock behavior.

Last updated: 2026-07-25

### Legacy duplicate candidate-access compatibility

The recruiter Candidates view and row-eye flow continue to consume one
sanitized access row per normalized email. The backend now resolves the newest
active access/recording row when legacy Mongo data contains duplicates, so the
existing UI needs no duplicate chooser and no alternate recording route.
Revocation remains one recruiter action and disables every matching legacy
access row server-side.

Last updated: 2026-07-26

### Responsive data-table and layout baseline

Recruiter projects and project candidates now use the shared typed
`src/components/ui/DataTable.tsx` primitive. At desktop widths it renders a
semantic table with column sorting, search, typed
status/difficulty/category filters, result counts, reset, pagination, loading,
empty, and no-match states. At 900px and below it renders the same paginated
dataset as stacked cards. Action columns move into a dedicated card footer so
candidate chat, eye, secure-link, and trash controls cannot be clipped or force
the document to scroll horizontally.

Project candidates use the wider settings content surface without restoring
the former fixed 860px table minimum. Long email addresses truncate only in
the desktop row and remain available through their title/full mobile value.
All action controls have explicit accessible names and at least 44px mobile
touch targets. Shared pagination, search, and filter controls wrap at phone
widths. Candidate rows provide a status filter.

The same production table contract is used by the recruiter project list,
tenant recruiter list, platform admin/tenant lists, and candidate submission
test results. No feature page owns a raw table.

Rendered verification at 390×844 confirms:

- candidate desktop rows switch to cards;
- both action footers and every action button remain inside the viewport;
- action controls meet the 44×44px touch-target floor;
- every candidate remains present after responsive conversion; and
- no document-level horizontal overflow occurs.

Full `npm run lint`, production `npm run build`, and `git diff --check` pass.
Dedicated device audits cover recruiter, skills, MCP, tenant-admin, and
candidate fallback routes at 320, 768, and 1440 CSS pixels with correct mobile
navigation, no document-level overflow, and no visible sub-40px target. The
legacy recruiter harness remains pending the selector update noted above.

## Server pagination

Recruiter project and candidate tables use controlled server pagination with
backend totals. Candidate detail actions use the exact candidate endpoint and
do not refetch a full page. Recording/chat history loads bounded pages, while
the starter-file explorer requests 100 archive paths at a time and shows
`Load more files` until the backend marks the page final.
