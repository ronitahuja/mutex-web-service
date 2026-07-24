# UI-Level Module Deep Dive: recruiter

The **Recruiter** module coordinates test creation, candidates invitation, live video monitoring, customized AI restrictiveness options, and real-time terminal shell command approval.

Recruiter identity is persisted for at most 30 days, bounded by JWT expiry. `/recruiter` and project settings require `RECRUITER`; the public root/login redirect back to `/recruiter` while the session is valid. The shared Mutex brand also returns directly to `/recruiter`, and only logout/expiry/backend rejection clears the client session.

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
    └── store/
        └── recruiterResourcesStore.ts  # Persisted resource catalogs and project assignments
```

---

## 2. API Integration Points & Services

API endpoints are integrated within the pages and modals of the recruiter module:

### Page: `Dashboard`
- **Sequence:** 1
  - **Call:** `GET /api/recruiter/projects`
  - **Request:** None (Implicit Bearer Token authorization header)
  - **Response:** `Project[]` (array of projects)
- **Sequence:** 2
  - **Call:** `POST /api/recruiter/projects`
  - **Request:** `Partial<Project>`
  - **Response:** `Project` (the created project object)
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
- **Sequence:** 3
  - **Call:** `GET /api/recruiter/projects/{projectId}/video-recordings/candidates`
  - **Request:** URL Path parameter `projectId` (string)
  - **Response:** `string[]` (list of candidate emails who have screen recordings)
- **Sequence:** 4
  - **Call:** `GET /api/recruiter/projects/{projectId}/video-recordings/candidates/{email}`
  - **Request:** URL Path parameters `projectId` (string) and `email` (string)
  - **Response:** Array of video sessions/recordings for that candidate
- **Sequence:** 5
  - **Call:** `GET /api/recruiter/recordings/view-url`
  - **Request:** Query parameter `recordingS3Key` (string)
  - **Response:**
    ```json
    {
      "url": "string (presigned streaming URL)"
    }
    ```
- **Sequence:** 6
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
      "key": "string (S3 storage key)"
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
  - **Response:** `ProjectAccess`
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
- **Sequence:** 17
  - **Call:** `GET /api/recruiter/projects/{projectId}/settings/llm/{email}`
  - **Request:** URL Path parameters `projectId` (string) and `email` (string)
  - **Response:** `UserLLMSettings` (candidate restriction settings)
- **Sequence:** 18
  - **Call:** `PUT /api/recruiter/projects/{projectId}/settings/llm/{email}`
  - **Request:** `UserLLMSettings` (candidate restriction settings)
  - **Response:** Empty success payload (void)

### Page: `RecruiterChatPanel`
- **Sequence:** 1
  - **Call:** `GET /api/terminal/notifications/{projectId}`
  - **Request:** URL Path parameter `projectId` (Server-Sent Events)
  - **Response:** Stream of Server-Sent Events notifications
- **Sequence:** 2
  - **Call:** `POST /api/terminal/{sessionId}/approve-command`
  - **Request:** Query parameter `approved` (boolean)
  - **Response:** Empty success payload (void)

### Page: `LlmConfigModal`

The provider selector supports OpenAI, OpenRouter, Anthropic, Google Gemini, and Custom while preserving the Mutex orange/neutral design. OpenRouter uses an `sk-or-v1-...` password-field placeholder. Entering a key triggers model discovery after an 800 ms debounce, and **Test Connection** repeats that real backend call rather than simulating success. Both paths trim the key before transmission. Provider/key changes cancel the prior automatic result so a late response cannot populate the wrong provider. Automatic failures remain toast-free while typing but render sanitized inline status; explicit Test Connection failures also use a toast. No raw response body or API key is displayed.

Fetched models are shown in a custom searchable dropdown. Opening it focuses the search field; matching is case-insensitive against the exact provider model ID. Results remain in a bounded scroll area, the current selection is marked in orange, long IDs retain a full-value tooltip, and a query with no results displays an explicit empty state. Selecting a result closes the dropdown and clamps the separate input and output allowances to the matching backend-supplied model capacities; pressing Enter also selects when only one filtered result remains.

`LlmConfigModal` keeps a separate project-scoped draft for every provider. Each draft includes credentials, custom endpoint/secret, selected/custom model, capabilities, input/output candidate allowances, MCP JSON, selected tool names, and an existing skills key. The draft envelope is stored in tab-scoped `sessionStorage`, so provider switching and same-tab refresh restore the correct provider state. Available model/tool catalogs and unsaved browser `File` objects are intentionally not stored.

Capabilities have operational meaning:

- Text Generation alone is chat-only and hides the tools panel.
- Action Model reveals MCP JSON and Discover Tools.
- `POST /api/recruiter/llm/tools/discover` returns the live server's tool names/descriptions.
- The recruiter must explicitly check at least one tool before saving Action Model.
- Editing MCP JSON clears stale discovered/selected tools.
- The backend remains authoritative: it sends and executes only the selected names that still exist in the live MCP catalog.

Input and output allowances are separate numeric fields. Both are cumulative candidate challenge-session budgets, each is bounded by its corresponding model metadata, and both are persisted on `llmOptions`. The sibling backend loads the original session-snapshot limits and tracks usage in Redis; these controls are not display-only.

Skills configuration accepts a ZIP for an already saved project. The frontend uploads immediately through the owner-scoped endpoint during settings save, then stores only the returned key on the option. The browser never persists a local path or an unsaved `File`.

API-key and secret inputs remain masked by default. Their eye buttons expose only the recruiter-entered current-tab draft and use explicit show/hide accessible labels. Provider switching, modal close, and successful save reset visible fields to masked. Logout or invalid/expired ordinary-auth rehydration removes every LLM credential draft; closing the browser tab also removes session storage.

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
        "outputTokenLimit": 4096,
        "maxTokens": 4096
      }
    ]
    ```
  - `maxTokens` is a backward-compatible alias for `outputTokenLimit`.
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
      "key": "string (S3 storage key of skills zip)"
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
*   **Candidates Tab:** Invite list, status logs, direct links to screen recordings, and a chat trigger button.
*   **AI Settings Tab:** Restrictiveness toggles (OpenAI, Gemini, custom provider models, custom prompts).
*   **Skills & MCP Tools Tab:** Recruiter-library resources with project-specific checkboxes, separate selected counts, a combined tab count, and links back to the two management pages.

### `ResourceLibrary`
The shared page behind `/recruiter/skills` and `/recruiter/mcp-tools`. The route determines whether it renders the recruiter-wide skills catalog or MCP tools catalog. It supports adding named resources with descriptions, case-insensitive search, visible project-usage counts, and removal through a confirmation dialog. Removing an assigned resource deletes that resource ID from every project assignment while leaving unrelated assignments unchanged.

### `RecruiterChatPanel`
A fixed floating sidebar. Displays conversation history and provides inline "Approve" and "Reject" buttons for command execution requests.

---

## 4. State Management & Hooks

*   **URL Parameter Hooks:** Uses React Router's `useParams` hook to identify active `projectId` values.
*   **Local State Management:**
    *   `activeChatCandidate`: Tracks the email of the active chat recipient.
    *   `viewingCandidate`: Controls the screen recording viewer.
    *   `projects` and `candidates`: Caches catalog listings.
*   **Persisted Recruiter Resource State:**
    *   Zustand persistence key: `mutex-recruiter-resource-libraries`.
    *   State is partitioned by authenticated `recruiterId` under `libraries[recruiterId]`.
    *   Each recruiter library contains `skills`, `mcpTools`, and `assignments`.
    *   `assignments[projectId]` stores independent `skillIds` and `mcpToolIds` arrays.
    *   Adding a global resource never enables it for a project.
    *   Toggling one project's assignment does not modify any other project.
    *   Store actions validate IDs, avoid duplicates, and cascade deleted resource IDs out of all project assignments.
    *   Persisted data is browser-local metadata. Cross-device or multi-user synchronization requires a future backend contract.

---

## 5. Styling, Layout & Assets

*   **Dashboard & Forms:** Styled with the existing Mutex dashboard patterns and orange/neutral theme.
*   **Sidebar Order:** The recruiter navigation is exactly `Projects` → `Manage Skills` → `Manage MCP Tools`.
*   **Short/Mobile Screens:** `.mw-nav` is the vertical scroll owner between the fixed workspace header and footer, so every resource-management option remains visible and clickable.
*   **Resource Layout:** Library cards and project assignment groups use the existing surfaces, borders, typography, focus treatments, and orange selected state. They collapse to one column at mobile width.
*   **Project Tabs:** The tab strip scrolls horizontally when necessary, including around 390 px width, without making the document overflow.
*   **Icons:** Implements `MessageCircle`, `CheckCircle`, `PlayCircle`, `XCircle`, `Plus`, `Trash2`, `Edit2`, and `ArrowLeft` from Lucide React.
*   **Transitions:** Glassmorphic overlays blur backgrounds during modal configurations.
*   **In-App Logo:** `BrandLogo` imports `src/assets/logo.png`; recruiter pages use that source asset and its existing white/orange appearance.
*   **Browser Identity:** Favicons, Apple touch icon, manifest icons, and title metadata are referenced separately from `index.html`, `BrowserIdentity.tsx`, and `public/site.webmanifest`. Favicon derivatives must never be passed into `BrandLogo`.

---

## 6. Security, Routing & Navigation

*   **Token Authorization:** Outbound API calls pass standard JWT headers.
*   **SSE Subscriptions:** The real-time notification listener handles `COMMAND_APPROVAL` events using `EventSource` channels.
*   **Command Verification:** Denied commands are blocked on the container shell.
*   **Logo Rendering:** Organizational branding images are resolved securely from the backend.

---

## 7. Recruiter Resource-Management Contract

### Routes and navigation

| Route | Purpose |
|---|---|
| `/recruiter` | Project list and recruiter home |
| `/recruiter/skills` | Recruiter-wide skills library |
| `/recruiter/mcp-tools` | Recruiter-wide MCP tools library |
| `/recruiter/projects/:projectId/settings` | Project-specific resource selection |

All four routes remain protected by the existing recruiter authentication guard. Resource-management navigation appears directly below Projects in the shared sidebar.

### Global catalogs versus project assignments

- A skill or MCP tool is created once in its authenticated recruiter's global library.
- The resource then appears as an available checkbox in every saved project's Skills & MCP Tools settings tab.
- Availability is not enablement: new resources start unselected for every project.
- Each project owns an independent pair of resource-ID arrays.
- Selected counts are derived from valid current resource IDs, so stale IDs cannot inflate the UI.
- Management links in Project Settings return to the matching global library.
- Removing a resource requires explicit confirmation and reports how many projects currently use it.
- Confirmed removal deletes the catalog entry and its ID from all project assignments, but preserves every unrelated resource and assignment.

### Storage, API, and dependency boundary

This frontend feature deliberately preserves the existing backend contracts:

- It introduces no new API endpoint and does not alter an existing request or response payload.
- The project badge still uses the existing `GET /api/recruiter/projects` response.
- Library metadata and assignments use the existing Zustand dependency and browser local storage through the persisted key `mutex-recruiter-resource-libraries`.
- No package dependency was added.
- Because no backend resource contract exists yet, catalogs and assignments do not synchronize between browsers or devices and are not an authorization boundary. A future backend implementation must preserve the same recruiter partitioning, project independence, and safe deletion semantics.

### Changed frontend files for this feature

- `src/App.tsx`
- `src/pages/recruiter/Dashboard.tsx`
- `src/pages/recruiter/ProjectSettings.tsx`
- `src/pages/recruiter/ResourceLibrary.tsx`
- `src/store/recruiterResourcesStore.ts`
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
- Focused lint: `npx eslint src/App.tsx src/pages/recruiter/ResourceLibrary.tsx src/store/recruiterResourcesStore.ts` passes.
- Full repository lint currently reports the documented pre-existing baseline of 69 errors and 9 warnings in unrelated legacy files.
- `verify-recruiter-ui.mjs` passes against the production preview at both 1440×1000 and 390×844.
- The browser flow verifies navigation order, add/search/remove behavior, independent Project A and Project B assignments, deletion cascade, short-screen sidebar scrolling, mobile tab scrolling, one-column mobile cards, and absence of document-level horizontal overflow.
- The verifier checks the browser favicon and rendered in-app logo independently: the recruiter logo resolves from the built `src/assets/logo.png` asset, while browser metadata resolves from the dedicated favicon path.

Last updated: 2026-07-24
