# Codebase Architecture

## Build System
- Vite 8.0.12
- React 19.2.6
- TypeScript 6.0.2

## Repository and Local Runtime Topology

- The frontend runs locally through Vite with `npm run dev` from `mutex-web-service`.
- The sibling backend lives at `../mutex-backend-service` and starts with its root `./run.sh`.
- Spring Boot runs directly on the laptop at `http://localhost:8080`; Redis, Kafka, and ZooKeeper run in Docker and are owned entirely by the backend service.
- The frontend repository does not own Docker infrastructure and must not duplicate backend dependency startup.
- Start the backend first, then Vite, when a task needs the complete application.

```text
Browser ──> Vite dev server
   │
   ├── REST/SSE ─────> http://localhost:8080
   └── WebSockets ───> backend WebSocket endpoints on localhost:8080

Backend run.sh ──────> local Spring Boot + Dockerized Redis/Kafka/ZooKeeper
```

## Directory Structure
```
src/
├── assets/              (hero.png, react.svg, icons.svg)
├── components/
│   ├── Layout/          (Navbar.tsx, ProtectedRoute.tsx, WorkspaceShell.tsx)
│   ├── ui/              (Badge, Button, Input, Modal, Spinner, Tabs, Tooltip)
│   ├── chat/            (CandidateChat.tsx)
│   ├── AdminProtectedRoute.tsx
│   ├── FilterBar.tsx
│   ├── LlmConfigModal.tsx
│   ├── OtpModal.tsx
│   ├── ProjectCard.tsx
│   ├── ScreenRecordingModal.tsx
├── hooks/
│   ├── useScreenCapture.ts
│   ├── useTerminal.ts
│   ├── useWebSocket.ts
├── pages/
│   ├── admin/           (AdminDashboard, AdminLogin, TemplateEditor)
│   ├── auth/            (LandingPage, Login, SignupPractice)
│   ├── practice/        (Dashboard, InterviewEntry, editor/EditorPage)
│   ├── recruiter/       (Dashboard, ProjectSettings, RecruiterChatPanel)
│   ├── tenant-admin/    (TenantAdminDashboard, TenantAdminOnboarding)
├── services/
│   ├── api.ts           (Axios instance, interceptors)
│   ├── adminAuthService.ts
│   ├── adminService.ts
│   ├── aiService.ts
│   ├── authService.ts
│   ├── chatService.ts
│   ├── projectService.ts
│   ├── recruiterService.ts
│   ├── tenantAdminService.ts
├── store/
│   ├── authStore.ts     (user auth, JWT persistence)
│   ├── adminAuthStore.ts (admin auth)
│   ├── editorStore.ts   (Monaco editor state, file tree)
│   ├── timerStore.ts    (session elapsed time)
├── types/
│   ├── index.ts         (all TypeScript interfaces)
├── App.tsx              (main router)
├── App.css              (app-level styles)
├── index.css            (Tailwind directives + components.css import)
├── components.css       (shared primitives, workspace shell, auth, IDE, and feature styles)
├── main.tsx             (React entry point)
```

## Routing Architecture (App.tsx)
- `/` → LandingPage
- `/login` → Login
- `/signup/practice` → SignupPractice
- `/practice` → PracticeDashboard
- `/practice/project/:id` → EditorPage (core IDE)
- `/interview/:projectId` → InterviewEntry
- `/recruiter` → RecruiterDashboard
- `/recruiter/projects/:id/settings` → ProjectSettings
- `/tenant-admin` → TenantAdminDashboard
- `/tenant-admin/onboard` → TenantAdminOnboarding
- `/admin/login` → AdminLogin
- `/admin` → AdminDashboard (wrapped in AdminProtectedRoute)
- `/admin/templates/:id` → TemplateEditor (wrapped in AdminProtectedRoute)
- `*` → Navigate to `/` (catch-all)

## State Management
- **Zustand Stores**:
  - `authStore.ts`: User auth, JWT persistence to localStorage
  - `adminAuthStore.ts`: Separate admin JWT store
  - `editorStore.ts`: Current open file, file tree state for Monaco
  - `timerStore.ts`: Elapsed seconds during sessions
- **React Query**: For server state (projects, files, sessions)

## API Layer
- **Axios Instance**: Defined in `services/api.ts` with interceptors
- **Service Abstraction Pattern**: Modules like `adminService`, `authService`, etc., handle API calls.
- **Default Local Origin**: Most API consumers resolve `VITE_API_BASE_URL` and fall back to `http://localhost:8080`.
- **Known Exception**: `services/adminAuthService.ts` currently hardcodes `http://localhost:8080`; changing the environment variable alone does not relocate every request.

## Real-time Capabilities
- **WebSocket Hooks**: `useTerminal`, `useScreenCapture`, `useWebSocket`

## Component Hierarchy
- Layout components
- UI primitives (`components/ui/`)
- Feature components (`components/`)
- Page components (`pages/`)

## Authenticated Workspace Shell

- `components/Layout/WorkspaceShell.tsx` provides the shared authenticated dashboard arrangement.
- Its hierarchy is a fixed desktop sidebar, sticky contextual top bar, and constrained main content canvas, with a drawer/scrim sidebar on smaller screens.
- It accepts role-specific navigation sections, counts, top-bar actions, user identity, and logout behavior while remaining independent of page data fetching.
- Its top-right account trigger owns an accessible account dropdown, outside-click/Escape dismissal, the shared edit-profile dialog, and sign-out entry point. Role pages supply their own persisted update callback through `onUpdateProfile`.
- The sidebar hierarchy is intentionally compact: Mutex brand, navigation sections, then the signed-in profile. Role and current-page context live in the top bar rather than a duplicate workspace card beneath the logo.
- `PracticeDashboard`, `RecruiterDashboard`, `TenantAdminDashboard`, and `AdminDashboard` use this shell.
- Landing, login/signup, tenant onboarding, interview entry, the full-screen coding editor, project settings, and template editor retain their specialized layouts.
- The arrangement was informed by the sibling Centralis frontend, but no Centralis theme tokens, typography, visual assets, or feature content were copied.

## Data Flow
Component → Service → Axios → Backend API → Response → React Query cache

## Auth Flow
Login → JWT → Zustand persist → localStorage → Axios interceptor → Bearer token

## Account and Profile Flow

- Learner and recruiter display-name updates use `authService.updateProfile()` → authenticated `PUT /api/auth/me` → `authStore.updateUser()`.
- Tenant-admin display-name updates use `tenantAdminService.updateProfile()` → `PUT /api/tenant-admin/me`, then refresh both dashboard profile state and persisted auth state.
- Platform-admin display-name updates reuse `adminService.updateAdmin()` and refresh `adminAuthStore` through `updateAdminProfile()`.
- The account menu deliberately treats login email as read-only. Email/password changes require a dedicated account-security flow rather than the compact dashboard profile dialog.

## Cross-Service Configuration Contract

- Keep `VITE_API_BASE_URL` as the frontend-side configuration boundary for new REST, SSE, preview, and WebSocket integrations.
- Local development should keep the backend on port `8080` until all hardcoded consumers are removed in a dedicated change.
- If an API call fails locally, verify the backend process and port before editing frontend URLs or proxy configuration.
- Backend Docker infrastructure is an implementation detail of the sibling service; frontend code communicates only with the Spring Boot API/WebSocket surface.

## Last Updated

2026-07-19
