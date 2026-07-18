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
