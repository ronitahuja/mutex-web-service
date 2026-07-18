# Project Requirements Document (PRD)

## Platform Overview
Mutex is a B2B and B2C vibecoding interview platform.

## Target Audience
- **B2B**: Companies using recruiter dashboards to conduct live coding interviews.
- **B2C**: Individual developers practicing coding challenges in a real IDE environment.

## 4-Tier Role Hierarchy
1. **Admin**: Superadmin/platform owner. Manages templates and tenant admins.
2. **Tenant Admin**: Company account managers. Onboards recruiters and manages company settings.
3. **User/Recruiter**: Interviewers/company recruiters. Creates projects, shares with candidates, and monitors sessions.
4. **Candidate/Practice User**: Interviewees. Accesses projects via OTP and practices in the IDE.

## Core Features
- **VS Code-like IDE**: Includes Monaco editor, xterm terminal, and file tree.
- **Docker-based Live Code Execution**: Real-time terminal for executing code.
- **AI Copilot Chat**: Multi-LLM support (OpenAI, Claude, Gemini).
- **Screen Recording/Proctoring**: For monitoring candidates during interviews.
- **OTP-based Candidate Access**: Secure access for interviewees.
- **Project Template Management**: Admin features for managing project templates.
- **Recruiter Project Sharing**: Share projects easily with candidates.
- **Test Case Execution**: Run test cases against user code.
- **Landing Page & Auth Flows**: Complete user onboarding and authentication experience.

## Frontend-Specific Requirements
- Responsive design
- Tailwind-based design system
- Zustand for auth persistence
- React Query for data fetching
- Configurable backend origin through `VITE_API_BASE_URL` for local and deployed environments
- Consistent REST, SSE, preview, and WebSocket connectivity to the Spring Boot service
- Clear loading, error, and reconnection feedback for backend-dependent experiences
- Consistent authenticated dashboard navigation through a shared responsive sidebar/top-bar shell
- A consistent, accessible account menu with profile editing and sign-out for every authenticated dashboard role

## Local Full-Stack Requirements

- The frontend must run locally through Vite without requiring its own Docker Compose stack.
- The sibling backend must be treated as available at `http://localhost:8080` in the standard local workflow.
- The backend's `./run.sh` owns Spring Boot startup and Dockerized Redis/Kafka/ZooKeeper readiness.
- Frontend development must not start, stop, or redefine backend dependency containers.
- A developer must be able to start the complete system with two terminals: backend `./run.sh`, then frontend `npm run dev`.

## Local Integration Acceptance Criteria

- Shared Axios requests authenticate through the existing interceptor and reach the local backend origin.
- API modules and real-time hooks use shared/configurable origins rather than introducing new hardcoded URLs.
- The IDE can establish its terminal WebSocket against the locally running backend.
- AI streaming, screen recording, preview proxying, and recruiter notifications retain their backend connection paths.
- Changing the backend origin is considered complete only when every consumer—including admin authentication—is updated and verified.

## Dashboard Arrangement Acceptance Criteria

- Practice, recruiter, tenant-admin, and platform-admin dashboards share the same high-level shell hierarchy.
- Role-specific navigation and counts remain functional from the sidebar.
- Existing primary actions remain available from the sticky top bar or their original in-content empty states.
- Desktop navigation collapses into an accessible mobile drawer below the shell breakpoint.
- Mutex visual identity remains unchanged; adopting the arrangement must not import Centralis colors, fonts, assets, or theme behavior.
- Full-screen coding/interview experiences and public authentication flows remain outside the dashboard shell.

## Dashboard Account Acceptance Criteria

- Clicking the top-right initials opens an account menu containing current identity details, role, Edit profile, and Sign out.
- The menu works with pointer and keyboard interaction and dismisses on Escape or an outside click.
- Editing a display name persists to the correct backend account record and updates the visible name/initials without requiring a new login.
- Login email is displayed but not editable in the compact profile flow.
- Sign out clears the correct role-specific auth store and redirects away from the protected dashboard.

## Last Updated

2026-07-19
