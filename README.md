# Mutex Web Service

The React frontend for Mutex, an invite-only technical interview platform for
candidates, recruiters, tenant administrators, and platform administrators.

## Stack

- React 19 and TypeScript 6
- Vite 8
- React Router, TanStack React Query, Zustand, and Axios
- Monaco, xterm, WebSocket/WebRTC/SSE integrations
- React Markdown with GitHub-Flavored Markdown support for candidate AI replies
- Custom Material 3-informed Mutex design system
- Route-level lazy loading for role and workspace bundles

## Local development

Start the backend on the standard `http://localhost:8080` origin, then run:

```bash
npm install
npm run dev
```

The public frontend is served at `http://localhost:5173`. Tenant development
uses a DNS-label subdomain such as `http://acme.localhost:5173`; create or edit
the matching tenant subdomain in the platform Tenants page first.

For a standard production build, provide the public root domain once:

```bash
VITE_ROOT_DOMAIN=cort-ai.in \
npm run build
```

The frontend derives `https://api.cort-ai.in`, `wss://api.cort-ai.in`, and the
tenant root `cort-ai.in` from that value. `VITE_API_BASE_URL` and
`VITE_TENANT_ROOT_DOMAINS` remain optional overrides for non-standard host
layouts. Vercel must receive `VITE_ROOT_DOMAIN` as a build-time environment
variable and be redeployed after it changes.

Copy `.env.example` and set the exact Mutex YouTube demo plus X, YouTube, and
LinkedIn profile URLs before deployment. The public landing page validates
these as HTTPS links to their expected hosts. Its contact form submits to the
backend `POST /api/public/contact` contract.

## Quality checks

```bash
npm run lint
npm run build
```

`verify-recruiter-ui.mjs` is the production-preview browser regression suite.
It verifies recruiter workflows at 1440×1000 and 390×844, including navigation,
project settings, candidate invitations, responsive action controls, skills,
MCP registration, Action Model server/tool selection, secret non-persistence,
and document-level overflow.

## UI conventions

- Mutex orange is the primary-action and brand color.
- Dashboard surfaces use the established dark sidebar, light canvas, and white
  cards.
- Application data grids use the shared typed `DataTable` component. It
  provides search, sorting, pagination, loading/empty states, semantic desktop
  tables, and mobile cards with dedicated action footers.
- Page-level horizontal scrolling is not permitted. Narrow-screen scrolling is
  reserved for intentionally scrollable controls such as project and editor
  tab strips.
- Reusable UI belongs in `src/components/ui`; shared styling belongs in
  `src/components.css` and `src/index.css`.
- Candidate AI replies support headings, lists, links, blockquotes, fenced and
  inline code, task lists, and responsive tables. Raw HTML and automatic remote
  image loading remain disabled.
- Candidate AI conversations are persistent threads. The history drawer opens
  saved chats, New chat starts an independent thread, and multi-model selection
  lives inside the composer instead of the panel header.
- The public landing page uses truthful product sections with no sign-in
  entry point, a configured YouTube demo journey, AI-era evaluation messaging, a real
  contact form, and a complete responsive social footer.
  See `docs/frontend_level_landing_deepdive.md`.

See `anchor.md/` for the current architecture, product, design, delivery, and
engineering contracts.
