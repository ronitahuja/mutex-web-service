# Frontend-Level Module Deep Dive: `practice`

The **Practice** module encompasses the core developer experience for candidates and students. It provides the dashboard to view/start coding challenges and the in-browser IDE (`EditorPage`) for writing code, interacting with the terminal, and talking to the AI assistant.

---

## Page: PracticeDashboard
Displays available project templates and the user's ongoing challenge attempts. Allows the user to start a new project.

- **Sequence:** 1 (Fetch Templates)
- **Call:** `GET /api/templates`
- **Request:** Query Parameters: `category`, `language`, `difficulty`, `search`
- **Response:** `Project[]`

- **Sequence:** 2 (Fetch My Projects)
- **Call:** `GET /api/practice/projects`
- **Request:** None
- **Response:** `ProjectSession[]`

- **Sequence:** 5 (Upload WebRTC Recording URL)
- **Call:** `POST /api/recruiter/recordings/upload-url`
- **Request:** 
  ```json
  {
    "projectId": "string",
    "candidateEmail": "string"
  }
  ```
- **Response:** `string` (Presigned URL)

- **Sequence:** 6 (Mark Recording Complete)
- **Call:** `POST /api/recruiter/recordings/complete`
- **Request:** 
  ```json
  {
    "projectId": "string",
    "candidateEmail": "string",
    "videoUrl": "string"
  }
  ```
- **Response:** `void`

### Web Preview (Iframe Proxy)

- **Sequence:** 1 (Fetch Web Preview)
- **Call:** `GET /api/preview/{sessionId}/{port}/**`
- **Request:** `iframe` src request
- **Response:** Proxied HTML/CSS/JS content with `X-Frame-Options` stripped to allow embedding.

- **Sequence:** 3 (Start from Template)
- **Call:** `POST /api/practice/projects`
- **Request:** 
  ```json
  {
    "projectId": "string",
    "name": "Challenge Attempt"
  }
  ```
- **Response:** `ProjectSession`

- **Sequence:** 4 (Create Empty Project)
- **Call:** `POST /api/practice/projects`
- **Request:** 
  ```json
  {
    "name": "string",
    "description": "string"
  }
  ```
- **Response:** `ProjectSession`

---

## Page: InterviewEntry
An intermediate loader page where candidates verify their identity or environment before dropping into the actual editor.
- **Sequence:** 1
- **Call:** N/A (Mostly client-side routing to `EditorPage` upon valid token)
- **Request:** N/A
- **Response:** N/A

---

## Page: EditorPage
The main workspace IDE containing the file explorer, Monaco code editor, terminal emulator, and AI chat.

- **Sequence:** 1 (Fetch Project Session)
- **Call:** `GET /api/practice/projects/{projectId}`
- **Request:** None
- **Response:** `ProjectSession`

- **Sequence:** 2 (Fetch File Tree)
- **Call:** `GET /api/practice/projects/{projectId}/tree`
- **Request:** None
- **Response:** `string[]` (Array of file paths)

- **Sequence:** 3 (Fetch File Content)
- **Call:** `GET /api/practice/projects/{projectId}/files/content`
- **Request:** Query Parameters: `path={string}`
- **Response:** `string` (Raw file content)

- **Sequence:** 4 (Save File)
- **Call:** `PUT /api/practice/projects/{projectId}/files/content`
- **Request:** Query Parameters: `path={string}`
  ```json
  {
    "content": "string"
  }
  ```
- **Response:** `void` (200 OK)

- **Sequence:** 5 (Update Timer/Heartbeat)
- **Call:** `PUT /api/practice/projects/{projectId}/timer`
- **Request:** 
  ```json
  {
    "elapsedSeconds": number
  }
  ```
- **Response:** `void`

- **Sequence:** 6 (Submit Project for Evaluation)
- **Call:** `POST /api/practice/projects/{projectId}/submit`
- **Request:** None
- **Response:** `ExecutionResult`

### AI Chat Component (Within EditorPage)

- **Sequence:** 1 (Fetch Chat History)
- **Call:** `GET /api/chat/{projectId}/history`
- **Request:** None
- **Response:** `ChatMessage[]`

- **Sequence:** 2 (Send Message / Stream)
- **Call:** `SSE (Server-Sent Events) GET /api/chat/{projectId}/stream`
- **Request:** Query Parameters: `message={string}`. Authorization token is sent via standard HTTP `Authorization: Bearer {jwt}` header using custom fetch stream parsing (since native EventSource does not support headers).
- **Response:** Stream of text chunks ending with `[DONE]`

### Terminal WebSocket (Within EditorPage)
- **Sequence:** 1 (Connect to Docker Container)
- **Call:** `WS /ws/terminal/{projectId}`
- **Request:** WebSocket upgrade with Bearer Token
- **Response:** Bidirectional stream (stdin/stdout)

### Interview Chat (Recruiter-Candidate Communication)
- **Sequence:** 1 (Fetch Interview Chat History)
- **Call:** `GET /api/interview/chat/{projectId}/{candidateEmail}`
- **Request:** None
- **Response:** `InterviewChat[]`

- **Sequence:** 2 (Send Interview Message)
- **Call:** `POST /api/interview/chat`
- **Request:** 
  ```json
  {
    "projectId": "string",
    "candidateEmail": "string",
    "sender": "RECRUITER | CANDIDATE",
    "message": "string"
  }
  ```
- **Response:** `InterviewChat`

### Chat with Custom LLM Selection
*   **Page**: AiChat.tsx
*   **Sequence**: 3
*   **Call**: POST /api/chat/{projectId}/message
*   **Request**: message and selected llmOptionId.
*   **Response**: ChatMessage stream representing the AI's response using the custom LLM defined by the recruiter.
