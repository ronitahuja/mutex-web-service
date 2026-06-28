# UI-Level Module Deep Dive: recruiter

The **Recruiter** module coordinates test creation, candidates invitation, live video monitoring, customized AI restrictiveness options, and real-time terminal shell command approval.

---

## 1. Directory Structure & File Map

The frontend files for the Recruiter module are mapped below:

```
frontend/
└── src/
    └── pages/
        └── recruiter/
            ├── Dashboard.tsx          # Recruiter workspace listing created projects
            ├── ProjectSettings.tsx    # Multi-tab challenge and candidate administration view
            └── RecruiterChatPanel.tsx # Candidate chat overlay with command approval controls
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
- **Sequence:** 1
  - **Call:** `POST /api/recruiter/llm/models/fetch`
  - **Request:**
    ```json
    {
      "provider": "string",
      "apiKey": "string",
      "endpoint": "string (optional)"
    }
    ```
  - **Response:**
    ```json
    [
      {
        "id": "string (model identifier)",
        "maxTokens": 12345
      }
    ]
    ```
- **Sequence:** 2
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

### `RecruiterChatPanel`
A fixed floating sidebar. Displays conversation history and provides inline "Approve" and "Reject" buttons for command execution requests.

---

## 4. State Management & Hooks

*   **URL Parameter Hooks:** Uses React Router's `useParams` hook to identify active `projectId` values.
*   **Local State Management:**
    *   `activeChatCandidate`: Tracks the email of the active chat recipient.
    *   `viewingCandidate`: Controls the screen recording viewer.
    *   `projects` and `candidates`: Caches catalog listings.

---

## 5. Styling, Layout & Assets

*   **Dashboard & Forms:** Styled with standard dashboard patterns (`recruiter-layout`, `card-grid`).
*   **Icons:** Implements `MessageCircle`, `CheckCircle`, `PlayCircle`, `XCircle`, `Plus`, `Trash2`, `Edit2`, and `ArrowLeft` from Lucide React.
*   **Transitions:** Glassmorphic overlays blur backgrounds during modal configurations.

---

## 6. Security, Routing & Navigation

*   **Token Authorization:** Outbound API calls pass standard JWT headers.
*   **SSE Subscriptions:** The real-time notification listener handles `COMMAND_APPROVAL` events using `EventSource` channels.
*   **Command Verification:** Denied commands are blocked on the container shell.
*   **Logo Rendering:** Organizational branding images are resolved securely from the backend.
