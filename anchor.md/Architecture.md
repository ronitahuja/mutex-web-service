# Codebase Architecture

## Build System
- Vite 8.0.12
- React 19.2.6
- TypeScript 6.0.2

## Directory Structure
```
src/
├── assets/              (hero.png, react.svg, icons.svg)
├── components/
│   ├── Layout/          (Navbar.tsx, ProtectedRoute.tsx)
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
├── components.css       (2599 lines of @layer components design system)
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

## Real-time Capabilities
- **WebSocket Hooks**: `useTerminal`, `useScreenCapture`, `useWebSocket`

## Component Hierarchy
- Layout components
- UI primitives (`components/ui/`)
- Feature components (`components/`)
- Page components (`pages/`)

## Data Flow
Component → Service → Axios → Backend API → Response → React Query cache

## Auth Flow
Login → JWT → Zustand persist → localStorage → Axios interceptor → Bearer token
