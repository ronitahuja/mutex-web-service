# Development Roadmap

## Product Phases

- [COMPLETED] Phase 1 - Foundation: Vite + React + TypeScript setup, Tailwind/shared CSS design system, routing, auth flows (login/signup)
- [COMPLETED] Phase 2 - Core IDE: Monaco editor, xterm terminal, file tree, VS Code layout clone, Docker terminal WebSocket hook
- [COMPLETED] Phase 3 - AI Integration: AI chat panel, LLM config modal, multi-provider support (OpenAI/Claude/Gemini), code indexing UI
- [COMPLETED] Phase 4 - Recruiter Platform: Recruiter dashboard, project settings, candidate OTP modal, screen recording modal, project sharing, recruiter chat panel
- [COMPLETED] Phase 5 - Admin & Tenant: Admin dashboard, admin login, template editor, tenant admin dashboard, tenant admin onboarding, admin protected routes
- [COMPLETED] Phase 6 - Practice Platform: Practice dashboard, project cards, filter bar, interview entry, session timer
- [IN PROGRESS] Phase 7 - Screen Proctoring: useScreenCapture hook exists with WebRTC but needs full integration with recruiter view
- [PLANNED] Phase 8 - Real-time Code Sync: Live collaborative editing between recruiter and candidate views
- [PLANNED] Phase 9 - Analytics Dashboard: Candidate performance charts, session replays, scoring UI
- [PLANNED — EXPLICIT PRODUCT TASK REQUIRED] Phase 10 - Dark Mode & Theming: Do not alter the current theme opportunistically; a future approved task must define dark/light and tenant-theme behavior as a complete system.
- [PLANNED] Phase 11 - Mobile Responsiveness: Full responsive layouts for tablet/mobile candidate experience

## Developer Workflow Milestones

- [COMPLETED] **Full-Stack Startup Contract**: Documented backend-first startup using the sibling backend's `./run.sh`, followed by frontend `npm run dev`.
- [COMPLETED] **Runtime Ownership Boundary**: Established that Spring Boot runs locally and backend-owned Redis/Kafka/ZooKeeper run in Docker; the frontend owns no infrastructure containers.
- [COMPLETED] **Local API Baseline**: Recorded `http://localhost:8080` as the current REST/SSE/WebSocket origin and `VITE_API_BASE_URL` as the intended configuration boundary.
- [COMPLETED] **Anchor Handoff Refresh**: Updated every backend and frontend anchor document for future task startup context.
- [PLANNED] **API Origin Consolidation**: Remove remaining hardcoded backend origins, beginning with `adminAuthService.ts`, and verify all real-time consumers.
- [COMPLETED] **Authenticated Dashboard Arrangement**: Added a reusable Centralis-inspired workspace shell and migrated practice, recruiter, tenant-admin, and platform-admin dashboards without changing the Mutex theme.
- [COMPLETED] **Dashboard Account Controls**: Added a shared accessible account dropdown, persisted display-name editing, immediate auth-state refresh, and role-correct sign-out across all dashboard roles.

## Current Focus

1. Continue Phase 7 screen-proctoring integration without bypassing the service and hook architecture.
2. Preserve local compatibility with the backend on port `8080`.
3. Consolidate API origins only as a dedicated, fully verified cross-cutting task.
4. Reuse `WorkspaceShell` for future management dashboards instead of creating another independent navbar/sidebar implementation.

## Last Updated

2026-07-19
