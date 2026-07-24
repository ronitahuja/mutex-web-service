# Candidate Interview Frontend Deep Dive

## Scope

Candidates do not have a Mutex account catalog, public signup, password login, or general dashboard. A recruiter grants access to one owned project and sends `/interview/:projectId`. The candidate verifies the invited email with a project-specific OTP and enters an invite-scoped IDE session.

## Routes

| Route | Purpose | Authorization |
|---|---|---|
| `/interview/:projectId` | Request and verify the candidate OTP | Public transport endpoint; backend requires an active invitation for the email/project pair |
| `/candidate/project/:id` | Full-screen candidate IDE | Candidate JWT plus backend ownership, active-access, invitation-start, and deadline checks |

Unknown routes redirect to `/`.

## Entry Flow

`src/pages/candidate/InterviewEntry.tsx`:

1. Reads `projectId` from the recruiter-shared URL.
2. Posts email/project to `POST /api/auth/send-candidate-otp`.
3. Posts email/OTP/project to `POST /api/auth/login/candidate`.
4. Stores the returned `CANDIDATE` identity and JWT in `authStore`.
5. Lists candidate sessions through `GET /api/candidate/projects`.
6. Resumes the active session for that recruiter project or creates it with `POST /api/candidate/projects`.
7. Navigates to `/candidate/project/:sessionId`.

The backend rejects OTP sending/login when the email lacks active project access. A successful OTP login sets the invitation start once; its deadline is fixed to that start plus the recruiter's configured challenge duration.

## Candidate Session API

`src/services/projectService.ts` owns:

- `GET /api/candidate/projects`
- `POST /api/candidate/projects`
- `GET /api/candidate/projects/{id}`
- `GET/PUT /api/candidate/projects/{id}/files/content`
- `GET /api/candidate/projects/{id}/tree`
- `POST /api/candidate/projects/{id}/submit`
- `PUT /api/candidate/projects/{id}/timer`

There is no public-template listing or empty-project creation.

## IDE Composition

`src/pages/candidate/editor/EditorPage.tsx` coordinates:

- `FileExplorer` and `CodeEditor` for source navigation/editing.
- `ReadmePanel` for instructions.
- `Terminal` for the Docker-backed shell.
- `AiChat` and `CandidateChat` for allowed assistance and recruiter communication.
- Preview, screen capture, submission, and test-result flows.
- `Timer`, initialized from server-calculated `remainingSeconds`.

At zero remaining time, the page reloads. The backend then returns the expired state and independently stops/removes the workspace container through its deadline cleanup.

## State

- `authStore`: candidate identity and JWT.
- React Query: session metadata and file-tree server state.
- `editorStore`: current/open files, contents, dirty state.
- `timerStore`: legacy elapsed state used by the editor; the visible deadline clock is based on `remainingSeconds`.
- Page-local state: panel visibility, preview port, submission modal, capture connection, and chat events.

## Security Boundary

Frontend visibility is not authorization. Every candidate session call must remain protected by:

- JWT role `CANDIDATE`.
- Session `userId` equal to the JWT candidate email.
- Active and OTP-verified `ProjectAccess`.
- Matching invitation start for the session.
- Current time before the fixed `expiresAt`.

The terminal WebSocket must accept only candidate project sessions whose deadline is still in the future. Preview/WebSocket authentication remains a separate hardening area documented in the anchors.
