# Development Rules

## Approved Dependencies
- React 19.2.6
- TypeScript 6.0.2
- Vite 8.0.12 (@vitejs/plugin-react 6.0.1)
- TailwindCSS 3.4.19 (PostCSS 8.5.15, Autoprefixer 10.5.0)
- Zustand 5.0.14
- React Router DOM 7.16.0
- TanStack React Query 5.100.14
- Axios 1.16.1
- Monaco Editor (@monaco-editor/react 4.7.0)
- xterm 5.3.0 (+ xterm-addon-fit, xterm-addon-web-links)
- lucide-react 1.17.0
- react-hot-toast 2.6.0
- react-markdown 10.1.0
- ws 8.21.0
- jszip 3.10.1
- date-fns 4.4.0
- jsonwebtoken 9.0.3
- ESLint 10.3.0

## Styling Rules
- Use Tailwind utility classes.
- For reusable patterns, add to `components.css` `@layer components`.
- Never use inline styles or CSS-in-JS.
- Preserve the Mutex theme when using another repository as a layout reference; structure may be adapted, but colors, typography, assets, and theme behavior must not be copied unless explicitly requested.

## Component Rules
- Functional components only.
- TypeScript interfaces for all props.
- Use `lucide-react` for icons.

## State Management
- **Zustand** for global client state.
- **React Query** for server state.
- Local `useState` for component state.

## API Rules
- All API calls go through the `services/` layer using the shared Axios instance.
- Never call axios directly from components.
- New REST, SSE, preview, and WebSocket code must derive its backend origin from shared configuration; do not add new hardcoded `localhost` URLs.
- The standard local backend origin is `http://localhost:8080`.
- Treat the existing hardcoded URL in `adminAuthService.ts` as known debt to fix in a dedicated task, not a pattern to copy.

## Auth Rules
- Always check auth state via `useAuthStore`.
- Protected routes must use `ProtectedRoute` or `AdminProtectedRoute` wrappers.
- Persist learner/recruiter/tenant-admin identity changes back into `authStore`; persist platform-admin identity changes into `adminAuthStore` so shell identity remains current.

## Naming Conventions
- PascalCase for components.
- camelCase for hooks/services/stores.
- kebab-case for CSS classes.

## File Organization
- Pages grouped by domain (in `pages/`).
- Components split between shared (`components/`) and feature-specific (colocated in `pages/`).
- Authenticated management dashboards must reuse `components/Layout/WorkspaceShell.tsx` for sidebar/top-bar/content arrangement.

## Layout Scope Rules

- Use `WorkspaceShell` for standard authenticated dashboards and management views.
- Keep public landing/authentication flows and dense full-screen workspaces outside the shell unless a task explicitly redesigns those flows.
- Put role navigation in shell navigation sections and the primary current-page action in `topbarActions`.
- Keep the shared sidebar ordered as brand → navigation → user profile. Do not add a redundant role/workspace card beneath the Mutex logo.
- Do not create fake navigation destinations. Sidebar items must either switch existing local page state or navigate to a valid route.
- Preserve existing page content components and behavior when changing arrangement only.
- Keep the top-right account trigger functional for every shell consumer. Edit profile must call a real service-layer API, and Sign out must use the owning role's logout behavior.
- Do not make login email editable inside the display-name dialog or add non-functional account-menu destinations.

## Local Full-Stack Rules

- Start the sibling backend first with `../mutex-backend-service/run.sh`, then start this service with `npm run dev`.
- Do not add Docker Compose files or Redis/Kafka/ZooKeeper lifecycle logic to the frontend repository; infrastructure belongs to the backend.
- Keep local frontend integrations compatible with backend port `8080` unless the task explicitly updates and verifies every consumer.
- When the frontend cannot reach the backend, inspect backend availability before changing URLs, Vite configuration, or application code.
- Never stop an unidentified process merely because it occupies a development port.

## Session and Verification Rules

- At the beginning of a frontend task, read all files in `anchor.md/`, inspect `git status`, and preserve unrelated working-tree changes.
- After a completed task, update `anchor.md/Memory.md` and any affected architecture, design, PRD, phase, or rule document.
- Run the narrowest relevant checks during implementation; use `npm run build` for cross-cutting TypeScript or configuration changes and `npm run lint` when lint scope is relevant.
- For backend-connected changes, verify the backend is running locally before concluding the frontend implementation is faulty.
- Never expose tokens, `.env` values, API keys, database credentials, or user data in documentation, logs, tests, or final summaries.

## THE DIRECTIVE
"Never introduce new unapproved libraries or hallucinate APIs; maintain strict consistency with the existing design patterns."

## Last Updated

2026-07-19
