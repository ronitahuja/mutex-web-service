# UI-Level Module Deep Dive: practice

The **Practice** module constitutes the core workspace environment where developers and candidates select code challenges, write code inside Monaco-based editors, interact with live Dockerized terminals, stream real-time LLM hints, and submit codebases for test evaluation.

---

## 1. Directory Structure & File Map

The frontend files for the Practice module are mapped below:

```
frontend/
└── src/
    └── pages/
        └── practice/
            ├── Dashboard.tsx        # Select and launch code challenge templates
            ├── InterviewEntry.tsx   # Identity and environment check before code exams
            └── editor/
                ├── AiChat.tsx       # Sidebar streaming recruiter-assigned LLM answers
                ├── CodeEditor.tsx   # Monaco Editor instance mapping tab selections
                ├── EditorPage.tsx   # Workplace coordinator splitting files/terminals/chats
                ├── FileExplorer.tsx # Interactive directory tree for open sessions
                ├── ReadmePanel.tsx  # Formatted Markdown panel for project requirements
                ├── SubmitModal.tsx  # Confirmation modal showing execution progress
                ├── Terminal.tsx     # WebSockets console using Xterm.js for container stdout
                └── Timer.tsx        # Heartbeat tracker mapping active seconds
```

---

## 2. API Integration Points & Services

API endpoints are integrated within the pages of the candidate/practice module:

### Page: `Dashboard`
- **Sequence:** 1
  - **Call:** `GET /api/templates`
  - **Request:** Query parameters: `category` (optional), `language` (optional), `difficulty` (optional), `search` (optional)
  - **Response:** `Project[]` (array of available challenge templates)
- **Sequence:** 2
  - **Call:** `GET /api/practice/projects`
  - **Request:** None (Implicit Bearer Token authorization header)
  - **Response:** `ProjectSession[]` (array of active candidate work sessions)
- **Sequence:** 3
  - **Call:** `POST /api/practice/projects`
  - **Request:**
    ```json
    {
      "projectId": "string (UUID, optional)",
      "name": "string (optional)",
      "description": "string (optional)"
    }
    ```
  - **Response:** `ProjectSession` (the created or loaded session object)

### Page: `InterviewEntry`
- **Sequence:** 1
  - **Call:** `GET /api/practice/projects/{projectId}`
  - **Request:** URL Path parameter `projectId` (string)
  - **Response:** `ProjectSession`
- **Sequence:** 2
  - **Call:** `POST /api/recruiter/recordings/upload-url` (used for WebRTC recording uploads)
  - **Request:** Query parameters: `projectId` (string), `email` (string)
  - **Response:**
    ```json
    {
      "url": "string (presigned upload URL)"
    }
    ```
- **Sequence:** 3
  - **Call:** `POST /api/recruiter/recordings/complete`
  - **Request:** Query parameters: `projectId` (string), `email` (string)
  - **Response:** Empty success payload (void)

### Page: `EditorPage`
- **Sequence:** 1
  - **Call:** `GET /api/practice/projects/{projectId}`
  - **Request:** URL Path parameter `projectId` (string)
  - **Response:** `ProjectSession`
- **Sequence:** 2
  - **Call:** `GET /api/practice/projects/{projectId}/tree`
  - **Request:** URL Path parameter `projectId` (string)
  - **Response:** `string[]` (flat array of file paths in the active workspace)
- **Sequence:** 3
  - **Call:** `GET /api/practice/projects/{projectId}/files/content`
  - **Request:** Query parameter `path` (string)
  - **Response:** String (raw file content)
- **Sequence:** 4
  - **Call:** `PUT /api/practice/projects/{projectId}/files/content`
  - **Request:** Query parameter `path` (string) and JSON payload `{ "content": "string" }`
  - **Response:** Empty success payload (void)
- **Sequence:** 5
  - **Call:** `PUT /api/practice/projects/{projectId}/timer`
  - **Request:**
    ```json
    {
      "elapsedSeconds": 123
    }
    ```
  - **Response:** Empty success payload (void)
- **Sequence:** 6
  - **Call:** `POST /api/practice/projects/{projectId}/submit`
  - **Request:** None
  - **Response:**
    ```json
    {
      "success": "boolean",
      "stdout": "string",
      "testResults": "object"
    }
    ```
- **Sequence:** 7
  - **Call:** `GET /api/chat/{projectId}/history`
  - **Request:** URL Path parameter `projectId` (string)
  - **Response:** `ApiResponse<ChatSession>` (containing chat message history)
- **Sequence:** 8
  - **Call:** `POST /api/chat/{projectId}/message`
  - **Request:**
    ```json
    {
      "message": "string",
      "currentFilePath": "string (optional)",
      "model": "string (optional)",
      "llmOptionId": "string (optional)"
    }
    ```
  - **Response:** Stream of Server-Sent Events (produces text chunks of the AI's response)
- **Sequence:** 9
  - **Call:** `WS /ws/terminal/{projectId}` (WebSocket connection)
  - **Request:** WebSocket connection handshake (passes Bearer token in query string `?token=...`)
  - **Response:** Bidirectional stream of terminal shell input/output
- **Sequence:** 10
  - **Call:** `GET /api/preview/{sessionId}/{port}/**`
  - **Request:** Request path representing proxied web app page/assets
  - **Response:** HTML page/assets with custom CORS & iframe embedding headers

---

## 3. UI Component Breakdown

### `Dashboard`
Challenge catalog displaying available templates. Renders tabs, search filters, difficulty cards, and resume prompts.

### `InterviewEntry`
Renders requirements checkboxes, verification steps, and sets up WebRTC screen recordings.

### `EditorPage`
IDE Layout:
*   **Left Pane:** File Explorer tree and file operation controls.
*   **Middle Pane (Split):** Top holds Monaco Editor tabs; bottom houses the Xterm.js Terminal console and iframe Web Previewer.
*   **Right Pane:** Toggles between instructions (Readme) and AI Chat panels.

### `CodeEditor`
Instantiates a Monaco Editor instance. Tracks language highlighting, indentation settings, and handles unsaved content state updates.

### `Terminal`
Displays shell terminal output using `xterm` and `xterm-addon-fit`. Coordinates bidirectional terminal socket transfers.

---

## 4. State Management & Hooks

*   **Zustand Editor Store (`useEditorStore`):**
    *   Manages `{ activeFile: string | null, openTabs: string[], unsavedChanges: Record<string, boolean> }`.
*   **Zustand Timer Store (`useTimerStore`):**
    *   Monitors elapsed challenge duration.
*   **Local State Management:**
    *   `messages` array for AI and interviewer conversations.
    *   `loading` flags disabling save/submit triggers.
    *   `fileTree` representing directories.

---

## 5. Styling, Layout & Assets

*   **Visual theme:** Dark mode layout mimicking desktop IDEs (using background colors `#1e1e1e` and `#252526`).
*   **Split Panels:** Resizable panel areas separated by styling dividers (`splitpane-separator`).
*   **Monaco Themes:** Custom VS-Dark theme styles integrated.
*   **Icons:** Implements `Terminal`, `FileSearch`, `FlaskConical`, `Globe`, `Bot`, and `PlayCircle` from Lucide React.

---

## 6. Security, Routing & Navigation

*   **WebSocket Authentication:** Passes JWT credentials as query parameters during connection establishment (`?token=...`), parsed by the backend security layer.
*   **Environment Validation:** `InterviewEntry` checks identity and environment before allowing candidates to start.
*   **WebRTC Screen Recording:** Records candidate screens and uploads WebRTC chunks using presigned URLs (`/api/recruiter/recordings/upload-url` and `/api/recruiter/recordings/complete`).
