# Frontend Design Standards

## Tailwind Configuration
- v3 default config
- Content paths: `["./index.html", "./src/**/*.{js,ts,jsx,tsx}"]`
- No custom theme extensions

## Design System (components.css @layer components)
- **Color palette**:
  - Primary: `orange-600`
  - Background: `gray-50`
  - Text: `gray-900`
  - Danger: `red-600`
  - Accent: `amber-500`
- **Buttons**:
  - `.btn-primary` (`bg-orange-600 hover:bg-orange-700`)
  - `.btn-secondary`
  - `.btn-ghost`
  - `.btn-danger`
  - Sizes: `.btn-sm`, `.btn-md`, `.btn-lg`
- **Inputs**:
  - `.input-field` (`border-gray-300`, `focus:border-orange-500/ring-orange-500`)
- **Auth cards**:
  - `.auth-card` (white bg, rounded-2xl, shadow-xl, orange gradient top border)
- **VS Code layout**:
  - CSS grid-based IDE layout classes

## Typography
- System font stack (font-sans via Tailwind default)

## Icons
- `lucide-react` library exclusively

## Notifications
- `react-hot-toast`, position top-center

## Theming
- No dark mode currently (bg-gray-50/text-gray-900 light theme only)

## UI Component Library
- Custom-built in `components/ui/` (Badge, Button, Input, Modal, Spinner, Tabs, Tooltip)
- NOT using shadcn/MUI/Ant

## Backend-Connected Experience

- API loading, empty, error, and reconnecting states must use the existing design-system components and notification patterns.
- Do not hide backend connectivity failures by changing URLs ad hoc; diagnose whether the local backend is available at `http://localhost:8080`.
- New API-facing components must call the `services/` layer rather than constructing backend URLs directly.
- New real-time features must reuse the established WebSocket hooks/patterns and derive their backend origin from shared configuration.
- Error messages shown to users must remain actionable without exposing environment values, stack traces, tokens, or infrastructure internals.

## Full-Stack Development Design Constraint

- The normal visual-development setup is Vite locally plus the sibling backend on `localhost:8080`.
- Backend dependency containers are not part of the frontend UX or repository and must not be represented as frontend-owned configuration.
- Preserve responsive behavior and the orange primary-action system when adding status, retry, or connection controls.

## Page Arrangement Contract

- Authenticated dashboards use a persistent workspace sidebar, sticky contextual top bar, and one centered content canvas.
- Navigation that previously lived in separate dashboard headers belongs in the shared sidebar; primary page actions belong in the contextual top bar.
- Do not place a separate role/workspace identity card below the Mutex sidebar brand; the top-bar eyebrow and title already provide that context.
- Preserve each page's existing cards, filters, tables, modals, wording, spacing scale, and feature behavior inside the content canvas.
- Centralis is a structural reference only. Do not copy its teal/gold colors, Playfair typography, dark-mode implementation, illustrations, command palette, or product-specific content.
- Keep Mutex's dark navigation surface, orange active/accent color, gray page background, existing font stack, and current component classes.
- Public auth/marketing pages and dense task workspaces such as the IDE may use arrangements optimized for their purpose rather than the dashboard shell.

## Account Menu Contract

- Every dashboard shell shows the signed-in initials as a real button in the top-right corner, not a decorative avatar.
- The dropdown shows the current name, login email, role label, Edit profile, and Sign out using the existing Mutex gray/orange visual language.
- Menus must expose `aria-haspopup`, `aria-expanded`, menu roles, Escape dismissal, outside-click dismissal, and visible keyboard focus.
- Edit profile uses the shared modal, validates a trimmed display name between 2 and 120 characters, persists it before closing, and leaves email read-only.
- Sign out must call the role page's real logout handler and redirect to the appropriate public/login route. Do not add placeholder account or settings actions.

## IMPORTANT RULE
Primary buttons MUST remain orange (using `.btn-primary` / `bg-orange-600`). Do NOT change to green, red, or arbitrary colors.

## Last Updated

2026-07-19
