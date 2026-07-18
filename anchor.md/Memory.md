# Frontend Memory

> **Critical directive:** Read every file in this `anchor.md/` directory at the start of each frontend session. Use this file as the handoff summary and the other files as the architecture, design, product, roadmap, and rule contracts. After every completed task, update **Current Progress**, **Next Steps**, **Known Issues**, and **Last Updated**, plus any other affected anchor document.

## Project Context

- **Project**: Mutex React web client for the B2B/B2C vibecoding interview platform.
- **Active branch**: `main`.
- **Stack**: React 19, TypeScript 6, Vite 8, Tailwind CSS, Zustand, TanStack React Query, Monaco Editor, and xterm.js.
- **Architecture**: Service-layer API access, Zustand for client state, React Query for server state, JWT persistence, and a VS Code-style interview/editor experience.

## Backend and Local Development Context

- The backend repository is the sibling directory `../mutex-backend-service`.
- Backend development now uses `../mutex-backend-service/run.sh`: Spring Boot runs locally on the laptop while Redis, Kafka, and ZooKeeper run in Docker.
- The frontend expects the backend at `http://localhost:8080` by default. Most integrations use `VITE_API_BASE_URL` with that fallback.
- The backend owns infrastructure startup. Do not add Redis, Kafka, or ZooKeeper startup logic to the frontend service.
- Keep the normal local backend on port `8080`; changing it requires updating the frontend API/WebSocket configuration, and `src/services/adminAuthService.ts` currently has a hardcoded `http://localhost:8080` base URL.

## Full Local Startup

Terminal 1:

```bash
cd /Users/ronit/Startup/Mutex/mutex-backend-service
./run.sh
```

Terminal 2:

```bash
cd /Users/ronit/Startup/Mutex/mutex-web-service
npm run dev
```

- Run `npm install` first only when frontend dependencies are missing or have changed.
- If the frontend cannot reach the API, confirm the backend is listening on `8080` before editing frontend URLs.
- If `8080` is occupied, inspect the listener and stop a stale Mutex backend process as appropriate; do not casually move the backend to a different port.
- Never record credentials or values from either service's `.env` files in anchor documentation.

## Current Progress

- Initial frontend anchor documentation is available for architecture, product, design, phases, and development rules.
- Local full-stack startup context is now documented: frontend via Vite, backend locally via `run.sh`, and backend infrastructure via Docker.
- No frontend runtime code was changed as part of the backend startup-workflow task.
- Refreshed every document under both services' `anchor.md/` directories with current architecture, requirements, rules, roadmap, and startup context.
- Added `WorkspaceShell.tsx`, based on Centralis's sidebar/topbar/content hierarchy but styled entirely with the existing Mutex dark/gray/orange theme.
- Migrated the practice, recruiter, tenant-admin, and platform-admin dashboards to the shared responsive shell; public auth pages, onboarding, editor/interview workspaces, and specialized settings/editors were intentionally left structurally unchanged.
- Removed the redundant role/workspace card beneath the sidebar logo for every role; the top bar remains the single source of page and role context.
- Converted the top-right initials into a responsive account menu for all four dashboard roles. It shows account identity and role, supports outside-click/Escape dismissal, and provides working Edit profile and Sign out actions.
- Added the shared edit-profile dialog to `WorkspaceShell`; name changes persist through the correct role API and immediately update the appropriate Zustand/dashboard state. Login email is intentionally read-only.
- Extended frontend user typing and auth stores for tenant-admin identity plus in-session profile refreshes.
- Verified the arrangement changes with a successful `npm run build`; Vite still reports the existing large-chunk advisory.

## Next Steps

- Preserve the `VITE_API_BASE_URL` abstraction in new API and WebSocket integrations.
- Reuse `WorkspaceShell` for new authenticated management dashboards and preserve the layout/theme separation documented in `Design.md`.
- Keep future account actions real and role-aware; use a dedicated security flow before allowing email or password changes.
- Consider removing the hardcoded backend URL from `adminAuthService.ts` in a dedicated task.
- Complete screen-proctoring integration.
- Implement real-time code synchronization.
- Build the analytics dashboard and add dark mode.

## Known Issues

- `src/services/adminAuthService.ts` hardcodes `http://localhost:8080`, so changing the backend port through `VITE_API_BASE_URL` does not currently update every frontend request.
- The production bundle is approximately 937 kB before gzip and triggers Vite's chunk-size advisory; route-level code splitting remains future work.

## Last Updated

2026-07-19
