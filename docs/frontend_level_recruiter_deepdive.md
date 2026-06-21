# Frontend-Level Module Deep Dive: `recruiter`

The **Recruiter** module handles the interface for company admins and recruiters. This includes creating and managing coding challenges (Projects), inviting candidates, reviewing submissions, viewing live screen recordings, and managing LLM restrictiveness per candidate.

---

## Page: RecruiterDashboard
The main landing dashboard for a logged-in recruiter. Lists all projects created by the recruiter and allows them to generate new projects via AI or manual upload.

- **Sequence:** 1 (Fetch Projects)
- **Call:** `GET /api/recruiter/projects`
- **Request:** None
- **Response:** `Project[]`

- **Sequence:** 2 (Create Project - Manual)
- **Call:** `POST /api/recruiter/projects`
- **Request:** `Partial<Project>`
- **Response:** `Project`

- **Sequence:** 3 (Upload Project via Zip)
- **Call:** `POST /api/recruiter/projects/upload`
- **Request:** `FormData` (name, description, file: Blob)
- **Response:** `Project`

- **Sequence:** 4 (Generate Project with AI)
- **Call:** `POST /api/recruiter/projects/generate`
- **Request:** 
  ```json
  {
    "name": "string",
    "description": "string",
    "prompt": "string"
  }
  ```
- **Response:** `Project`

---

## Page: ProjectSettings
Detailed configuration view for a specific project. Allows recruiters to edit project details, modify file tree, add test cases, invite candidates, adjust AI strictness, and review candidate videos.

### Project & File Management

- **Sequence:** 1 (Fetch Project Details)
- **Call:** `GET /api/recruiter/projects/{projectId}`
- **Request:** None
- **Response:** `Project`

- **Sequence:** 2 (Update Project)
- **Call:** `PUT /api/recruiter/projects/{projectId}`
- **Request:** `Partial<Project>`
- **Response:** `Project`

- **Sequence:** 3 (Archive Project)
- **Call:** `PUT /api/recruiter/projects/{projectId}/archive`
- **Request:** None
- **Response:** `void`

- **Sequence:** 4 (Delete Project)
- **Call:** `DELETE /api/recruiter/projects/{projectId}`
- **Request:** None
- **Response:** `void`

- **Sequence:** 5 (Get File Tree)
- **Call:** `GET /api/recruiter/projects/{projectId}/files-tree`
- **Request:** None
- **Response:** `string[]`

- **Sequence:** 6 (Get File Content)
- **Call:** `GET /api/recruiter/projects/{projectId}/file-content`
- **Request:** Query Parameters: `path={string}`
- **Response:** `string`

- **Sequence:** 7 (Upload Files Zip)
- **Call:** `POST /api/recruiter/projects/{projectId}/upload`
- **Request:** `FormData` (file: Blob)
- **Response:** `string` (S3 Key)

- **Sequence:** 8 (Update File)
- **Call:** `PUT /api/recruiter/projects/{projectId}/files`
- **Request:** Query Parameters: `path={string}`
  ```json
  {
    "content": "string"
  }
  ```
- **Response:** `void`

- **Sequence:** 9 (Delete File)
- **Call:** `DELETE /api/recruiter/projects/{projectId}/files`
- **Request:** Query Parameters: `path={string}`
- **Response:** `void`

### Test Cases

- **Sequence:** 1 (Save Test Case)
- **Call:** `PUT /api/recruiter/projects/{projectId}/testcases/{tcId}`
- **Request:** `object` (Test Case data)
- **Response:** `Project`

- **Sequence:** 2 (Delete Test Case)
- **Call:** `DELETE /api/recruiter/projects/{projectId}/testcases/{tcId}`
- **Request:** None
- **Response:** `Project`

### Candidates & Access

- **Sequence:** 1 (Get Candidates)
- **Call:** `GET /api/recruiter/projects/{projectId}/access`
- **Request:** None
- **Response:** `ProjectAccess[]`

- **Sequence:** 2 (Invite Candidates)
- **Call:** `POST /api/recruiter/projects/{projectId}/share`
- **Request:** 
  ```json
  {
    "emails": ["string"]
  }
  ```
- **Response:** `ProjectAccess`

- **Sequence:** 3 (Revoke Access)
- **Call:** `PUT /api/recruiter/projects/{projectId}/access/{email}/revoke`
- **Request:** None
- **Response:** `void`

- **Sequence:** 4 (Get Share Link)
- **Call:** `GET /api/recruiter/projects/{projectId}/share-link`
- **Request:** None
- **Response:** `{ link: string }`

### Candidate Settings & Recordings

- **Sequence:** 1 (Get Candidate LLM Settings)
- **Call:** `GET /api/recruiter/projects/{projectId}/settings/llm/{email}`
- **Request:** None
- **Response:** `UserLLMSettings`

- **Sequence:** 2 (Save Candidate LLM Settings)
- **Call:** `PUT /api/recruiter/projects/{projectId}/settings/llm/{email}`
- **Request:** `UserLLMSettings`
- **Response:** `void`

- **Sequence:** 3 (Get Candidates with Recordings)
- **Call:** `GET /api/recruiter/projects/{projectId}/video-recordings/candidates`
- **Request:** None
- **Response:** `string[]`

- **Sequence:** 4 (Get Candidate Recordings)
- **Call:** `GET /api/recruiter/projects/{projectId}/video-recordings/candidates/{email}`
- **Request:** None
- **Response:** `any[]` (Array of recording sessions)

- **Sequence:** 5 (Get Recording View URL)
- **Call:** `GET /api/recruiter/recordings/view-url`
- **Request:** Query Parameters: `recordingS3Key={string}`
- **Response:** `{ url: string }`

### AI Settings Tab
*   **Page**: ProjectSettings.tsx
*   **Sequence**: 6
*   **Call**: PUT /api/recruiter/projects/{projectId}
*   **Request**: llmOptions array containing provider, model, apiKey, systemPrompt, skillS3Key, and mcpConfig.
*   **Response**: Updated project entity.
### Terminal Command Approvals

- **Sequence:** 1 (Subscribe to Notifications)
- **Call:** `GET /api/terminal/notifications/{projectId}`
- **Request:** Server-Sent Events (SSE) connection
- **Response:** Stream of `COMMAND_APPROVAL_REQUEST` events containing `command` and `sessionId`.

- **Sequence:** 2 (Approve/Reject Command)
- **Call:** `POST /api/terminal/{sessionId}/approve-command`
- **Request:** Query Parameters: `approved={boolean}`
- **Response:** `void`
