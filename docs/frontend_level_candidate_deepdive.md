# Candidate Interview Frontend Deep Dive

## Scope

Candidates do not have a Mutex account catalog, public signup, password login, or general dashboard. A recruiter grants access to one owned project and sends `/interview/:invitationToken`. The token identifies the database access mapping; the page never asks for candidate email. The candidate clicks Start test, verifies the OTP delivered to the mapped address, and enters an invite-scoped IDE session. The invitation preflight also returns the project owner's current tenant company name, logo key, and allowlisted theme color, so both the entry card and authenticated workspace use that organization's branding.

## Routes

| Route | Purpose | Authorization |
|---|---|---|
| `/interview/:invitationToken` | Start test and verify the candidate OTP | Public opaque-token transport; backend resolves an active, unexpired email/project access mapping |
| `/candidate/project/:id` | Full-screen candidate IDE | Candidate JWT plus backend ownership, active-access, invitation-start, and deadline checks |

Unknown routes redirect to `/`.

## Entry Flow

`src/pages/candidate/InterviewEntry.tsx`:

1. Reads the opaque invitation token from the recruiter-shared URL and calls read-only `GET /api/auth/candidate-invitations/{token}`. This verifies deadline and live project-index readiness without sending an OTP, and returns tenant branding derived by the backend from the invitation's project owner.
2. Shows Start test with no email field only when preflight succeeds; clicking it posts only the token to `POST /api/auth/candidate-invitations/{token}/otp`.
3. Posts only token/OTP to `POST /api/auth/candidate-invitations/{token}/verify`.
4. Stores the returned `CANDIDATE` identity, mapped project ID,
   invitation-scoped JWT, tenant ID, company name, logo key, and theme color in
   `authStore`.
5. Calls idempotent `POST /api/candidate/projects`, which is the backend authority for both resuming the same invitation and replacing an earlier invitation's active session.
6. Navigates to `/candidate/project/:sessionId`.

The backend hashes the token and resolves its active access row; email and
project are never client inputs. It resolves the owning tenant before OTP
creation or verification. An inactive tenant returns stable
`TENANT_INACTIVE`, clears any ordinary session, and opens the dedicated
contact-administrator page without spending an OTP. Invalid/revoked links or
an already-started invitation beyond its fixed deadline return HTTP `410 Gone`;
`InterviewEntry` then replaces Start/OTP/retry controls with
`Interview link expired` and recruiter-contact guidance.

Preflight returns normal availability data; `ready: false` replaces all Start/OTP controls with `Interview setup unavailable` and tells the candidate to contact the recruiter. Later protected attempt endpoints can return stable code `CANDIDATE_PROJECT_NOT_READY`, which renders the same terminal state for an already-authenticated old session. `EditorPage` disables retry, focus refetch, and its 30-second interval for this state, so the backend is not repeatedly called or logged.

The workspace URL is not an authentication link. `InterviewEntry` remembers
the validly shaped opaque invitation token in tab-scoped `sessionStorage`.
When the 24-hour candidate JWT expires or an authenticated workspace request
returns `401`, the candidate route returns to that `/interview/:token` entry
and requires a fresh OTP without exposing email or project lookup inputs. The
token is never copied into long-lived `localStorage`. If a candidate opens a
bare `/candidate/project/:sessionId` URL in another browser/tab with no
invitation context, the route shows a verification-required explanation
instead of silently redirecting to the public home page. The candidate must
then use the original secure email invitation.

## Tenant branding

`InterviewEntry` renders the tenant company name/logo and maps its allowlisted
theme to candidate-scoped CSS variables. The Start test/Verify actions, focus
states, setup-unavailable notice, and entry icon use those variables.

After OTP verification, the same branding is persisted with the candidate
identity. `EditorPage` therefore retains the tenant logo, company name, primary
buttons, active accents, AI chat accents, and themed setup state across an
editor refresh. On mount and window focus, the editor also refreshes
`GET /api/auth/me`; this replaces stale pre-branding candidate browser state
with the tenant's current company/logo/theme without requiring another OTP.
Missing or invalid branding safely falls back to the canonical Mutex logo and
default orange theme. The browser never chooses a tenant or sends branding as
authorization input.

Old project-ID invitation URLs cannot resolve a single candidate and are intentionally rejected. Recruiters see the corresponding unjoined row as `Link update required` and can explicitly send its replacement secure link.

OTP verification and workspace setup are separate recovery stages. Once step 4 succeeds, `InterviewEntry` recognizes the persisted candidate identity. If session creation fails transiently, the page shows `Retry project setup`; that action repeats only steps 5–6 with the candidate JWT and never attempts to reuse the consumed OTP. The same recovery survives a page refresh.

A persisted candidate JWT carries the server-resolved tenant/project/access
scope but still does not replace live access/session/deadline checks.
Successful token/OTP verification records `candidateProjectId` only as a
same-page setup-retry hint. Legacy unscoped tokens or stale identity that
reaches unverified access are cleared and return to Start test.

## Screen recording lifecycle

`EditorPage` enables `useScreenCapture` when the candidate container is ready, but the hook never calls `getDisplayMedia` from a mount/effect path. Browser permission is requested only after the candidate explicitly selects Share or Resume, and the IDE remains blocked until an entire-screen grant produces a currently live `MediaStream`. Success writes a candidate-session marker to `localStorage` only for wording. A full refresh or browser-level stop necessarily destroys the granted display stream, so the gate returns as `Resume screen sharing` and waits for another explicit click; it never opens the chooser automatically. While the stream exists, MediaRecorder uploads uniquely named chunks every five seconds regardless of whether a recruiter opens the live viewer.

The candidate signaling WebSocket reads the candidate JWT from the current
tab's Zustand auth state instead of the cross-tab `mutex_token` mirror.
Offer/answer/ICE processing is serialized and remote ICE is queued until an
answer is installed, preventing a fast candidate/recruiter negotiation from
dropping candidates before `remoteDescription` exists.

Chunk uploads are serialized so metadata order is stable. Stopping screen share
or leaving the editor flushes final MediaRecorder data; already-uploaded chunks
remain stored if completion cannot finish during abrupt browser shutdown.
Ordinary Submit leaves capture and signalling active so candidates can continue
working and submit again. Confirmed Finish Test and timer-zero completion stop
capture and wait for queued uploads. Timer zero then calls the dedicated
idempotent timeout endpoint, whose backend repeats recording finalization
defensively before stopping the runtime and saving completion at the fixed
deadline. Recruiters never navigate storage chunks: after the attempt ends the
ordered parts are assembled behind one complete-video player.

## Candidate Session API

`src/services/projectService.ts` owns:

- `GET /api/candidate/projects`
- `POST /api/candidate/projects`
- `GET /api/candidate/projects/{id}`
- `GET/PUT /api/candidate/projects/{id}/files/content`
- `GET /api/candidate/projects/{id}/tree`
- `POST /api/candidate/projects/{id}/submit`
- `POST /api/candidate/projects/{id}/finish`
- `POST /api/candidate/projects/{id}/timeout`
- `PUT /api/candidate/projects/{id}/timer`

There is no public-template listing or empty-project creation.

## IDE Composition

`src/pages/candidate/editor/EditorPage.tsx` coordinates:

- `FileExplorer` and `CodeEditor` for source navigation/editing.
- The built-in README tab for instructions.
- `Terminal` for the Docker-backed shell.
- `AiChat` and `CandidateChat` for allowed assistance and recruiter communication.
- Preview, screen capture, repeatable submission, explicit Finish Test, and
  test-result flows.
- `Timer`, initialized from server-calculated `remainingSeconds`.

`Timer` converts the latest server-calculated remaining duration into a local
absolute deadline and derives every rendered tick from `Date.now()`. It must
not decrement once per interval callback because browsers throttle background
tabs and sleeping devices. The project query refreshes the authoritative
remaining duration every 30 seconds, including in the background and when the
window regains focus.

At zero remaining time, the editor immediately switches to the full-page
`Time's Up` state, pauses its local elapsed clock, flushes/finalizes screen
capture, and calls the authenticated timeout endpoint exactly once. The page
shows finalizing, confirmed deadline completion, or unconfirmed fallback
copy and never reopens editor controls. The backend accepts only an at/past
deadline owned session, stops/removes its containers, and records submission
at `expiresAt`. An HTTP `410 Gone` or terminal close code `4001` triggers the
same visual transition even when React Query still has cached project data.
HTTP `403 Forbidden` is a separate access/verification/revocation state and
displays the backend's safe message rather than being mislabeled as deadline
expiry.

## State

- `authStore`: candidate identity and JWT.
- React Query: session metadata and file-tree server state.
- `editorStore`: current/open files, contents, dirty state.
- `timerStore`: legacy elapsed state used by the editor; the visible deadline clock is based on `remainingSeconds`.
- Page-local state: panel visibility, preview port, submission modal, capture connection, and chat events.

## Candidate AI Chat

`AiChat` sends the selected model option and candidate prompt through
`aiService` to authenticated `POST /api/chat/{sessionId}/message`. This route
is a POST SSE stream, not a JSON response and not `GET /stream`.

`aiService` uses Fetch so it can attach the candidate Bearer token and read the
response body incrementally. It parses named and multiline `data:` events,
decodes each JSON `{ "content": "..." }` chunk without trimming meaningful
spaces/newlines, builds the assistant message from actual chunks, unwraps
history from the backend `ApiResponse<ChatSession>` envelope, and treats an
empty completed stream as an error. Provider/backend failures appear as
sanitized assistant error text instead of an undefined or blank message.

Both candidate and assistant bubbles render through the shared
`MarkdownMessage` component. It uses `react-markdown` with `remark-gfm`, so
headings, emphasis, lists, task lists, blockquotes, links, fenced code, inline
code, and GFM tables render semantically. Tables and code blocks scroll inside
the bubble on narrow screens instead of widening the page. External links open
in a new tab with `noopener noreferrer`; raw HTML stays disabled, and remote
images become explicit links rather than loading automatically.

The Markdown renderer is lazy-loaded separately from the candidate editor.
While that chunk is loading, the exact streamed text remains visible as
whitespace-preserving plain text. This keeps the editor bundle below the build
advisory threshold without hiding a completed response.

AI conversation state is server-backed rather than tied to the mounted panel.
`AiChat` lists `GET /api/chat/{sessionId}/sessions`, opens an owned thread with
`GET /api/chat/{sessionId}/sessions/{chatSessionId}`, and creates a new thread
with `POST /api/chat/{sessionId}/sessions`. Message requests include that
`chatSessionId`, so each thread retains its own bounded history in Mongo.
Closing the right panel hides rather than unmounts `AiChat`, preserving an
in-flight stream and local composer state; reopening also has server history as
the refresh/reload source of truth.

The panel uses a compact history side sheet and a dedicated New chat action.
When a recruiter configured multiple models, the selected model is a labelled
dropdown in the composer footer; one model renders as a read-only label. The
header is reserved for history, thread identity, New chat, and Close. AI chunks
are appended to the visible assistant message as they arrive.

## Security Boundary

Frontend visibility is not authorization. Every candidate session call must remain protected by:

- JWT role `CANDIDATE`.
- Session `userId` equal to the JWT candidate email.
- Active and OTP-verified `ProjectAccess`.
- Matching invitation start for the session.
- Current time before the fixed `expiresAt`, except for the ownership-scoped
  idempotent timeout completion call at/after that deadline.

The terminal WebSocket must accept only candidate project sessions whose deadline is still in the future. Preview/WebSocket authentication remains a separate hardening area documented in the anchors.

Tenant deactivation is also terminal. REST returns `TENANT_INACTIVE`; terminal
and screen signalling close with private code `4008`. The client immediately
stops reconnecting, clears candidate auth, and shows
`/access-unavailable` with safe contact-administrator guidance.

`Terminal` keeps one socket for the mounted session. Ready/preview callbacks are ref-backed so timer/editor renders do not reconnect it. Transient closes display a retry message and schedule one five-second reconnect. Definitive policy/access/not-found/expired close codes never reconnect; expiry notifies `EditorPage` to show `Time's Up`. Unmount clears the timer, input subscription, xterm instance, and socket. The backend coalesces concurrent setup subscribers into one provisioning operation as an additional guard.

## Responsive workspace and submission results

The candidate workspace preserves its desktop IDE layout while adapting to
phones and tablets. On narrow screens the activity rail becomes a fixed bottom
bar, the explorer and AI/chat surfaces become bounded overlays, the top bar
wraps compactly, and terminal tabs remain intentionally scrollable without
creating document-level overflow. Interactive controls use mobile-sized touch
targets and respect reduced-motion preferences.

Project loading and access-error fallbacks use the shared
`.candidate-project-state` surface: `100dvh` minimum height, bounded padding,
centered content, and anywhere-wrapping copy. This keeps fallback screens
usable on 320px phones and short landscape viewports without clipped messages
or page-level horizontal overflow.

The separate recruiter conversation launcher is fixed on the left above the
activity bar rather than on the AI panel side. Its compact geometry stays
inside the phone viewport and no longer overlaps the right-side AI assistant.

Submission test results use the shared typed `DataTable`. Desktop users receive
semantic sortable rows with test-name search and a Passed/Failed filter; narrow
screens receive equivalent result cards. Pass, fail, expected, actual, and
duration information remains readable without a fixed-width table or
page-level horizontal scrolling.

Submit runs tests and opens this dismissible result surface without closing
the editor, terminal, AI, recruiter chat, or capture. Finish Test is a separate
adjacent action; its dialog shows remaining time and requires acknowledgement.
After confirmation the browser finalizes capture, calls `/finish`, clears
candidate authentication, and replaces the route with the public
`/interview/completed` tenant-branded thank-you page. Sanitized company/logo/
theme values are retained only in same-tab session storage for completion-page
refresh, and the global `401` interceptor does not redirect this route to an
employee login.

## Server pagination

Candidate project sessions are server-paginated. Interview and AI histories
load bounded newest-first pages and prepend older pages in chronological
display order. The editor file explorer uses an infinite query with 100-path
pages and an explicit `Load more files` control; dotenv and generated runtime
paths remain filtered at both service and backend boundaries.
