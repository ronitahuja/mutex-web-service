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

## IMPORTANT RULE
Primary buttons MUST remain orange (using `.btn-primary` / `bg-orange-600`). Do NOT change to green, red, or arbitrary colors.
