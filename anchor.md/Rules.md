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

## Auth Rules
- Always check auth state via `useAuthStore`.
- Protected routes must use `ProtectedRoute` or `AdminProtectedRoute` wrappers.

## Naming Conventions
- PascalCase for components.
- camelCase for hooks/services/stores.
- kebab-case for CSS classes.

## File Organization
- Pages grouped by domain (in `pages/`).
- Components split between shared (`components/`) and feature-specific (colocated in `pages/`).

## THE DIRECTIVE
"Never introduce new unapproved libraries or hallucinate APIs; maintain strict consistency with the existing design patterns."
