# Frontend Design Standards

> **Mandatory visual handoff:** Read this entire file before changing any frontend layout or styling. The existing Mutex theme is a product constraint. A request to rearrange a page does not authorize changing colors, typography, component styling, or theme behavior.

## Sources of Truth

- `src/components.css` is the implementation source of truth for shared visual styles and feature-specific CSS.
- `tailwind.config.js` uses Tailwind's default palette with no custom theme extension.
- `src/components/Layout/WorkspaceShell.tsx` defines the authenticated dashboard hierarchy and account interaction.
- `src/assets/logo.png` is the canonical product mark; `src/components/BrandLogo.tsx` is the canonical React renderer.
- `index.html` owns browser name/favicon/manifest metadata, while `scripts/generate-favicon.mjs` owns reproducible browser-icon derivatives. Both must remain aligned with the canonical asset and product name.
- This document records the stable design intent. If implementation and documentation intentionally change, update both in the same task.

## Brand and Theme Identity

- Mutex uses a light application theme with a dark charcoal navigation surface and orange brand/action accents.
- The authenticated dashboard is not a dark-mode interface: its page canvas is light, content surfaces are white, and only the persistent sidebar is dark.
- The coding IDE is intentionally a separate VS Code-like dark workspace. Do not apply its dark palette to dashboards or apply the dashboard palette to the IDE.
- Centralis was used only as a reference for sidebar/topbar/content arrangement. Never copy Centralis teal/gold colors, Playfair typography, illustrations, assets, command palette, dark-mode system, or product content.
- Do not introduce a new palette, gradients unrelated to the existing orange brand, tenant colors, or arbitrary hardcoded primary-button colors unless the user explicitly requests a theme redesign.

## Canonical Color Roles

### Orange brand and actions

- `#f97316` — main Mutex orange: primary actions, active navigation indicator, focus border/ring, links, icons, and key accents.
- `#ea580c` — stronger orange: brand gradient endpoint and stronger primary-button treatment.
- `#c2410c` — dark orange hover state where the existing admin controls use it.
- `#fb923c` — light orange: avatar/brand gradient endpoint and active sidebar text.
- `#fff7ed` — very light orange interaction background for selected/hovered account controls.
- `#fed7aa` — light orange focus/hover border.
- Standard Tailwind primary buttons remain `orange-600` with `orange-700` hover and `orange-500` focus ring.

### Neutral foundation

- `#111827` — charcoal sidebar, strongest headings, and primary text.
- `#1f2937` — sidebar border and sidebar-item hover surface.
- `#374151` / `#4b5563` — strong secondary text and controls.
- `#6b7280` — ordinary secondary text, descriptions, and inactive icons.
- `#9ca3af` — muted labels, metadata, placeholders, and inactive sidebar text.
- `#d1d5db` — stronger form/control borders.
- `#e5e7eb` — standard borders and separators.
- `#f3f4f6` — subtle fills, dividers, disabled/read-only context, and row separators.
- `#f7f8fa` — authenticated workspace page canvas.
- `#f9fafb` — table headers, secondary panels, and read-only fields.
- `#ffffff` — cards, menus, dialogs, top bar, and form surfaces.

### Semantic states

- Danger: `#dc2626` or `#ef4444` on `#fef2f2`; destructive actions alone may use red.
- Success/easy/online: `#16a34a` or `#22c55e` on `#dcfce7` where an existing status needs it.
- Warning/medium/draft: `#d97706` or `#92400e` on `#fef3c7`.
- Admin-only purple accents such as `#a78bfa` are limited to the existing admin identity/seed treatment; they are not general primary colors.
- IDE blue such as `#0078d4` belongs only to the VS Code-like editor/copilot workspace.

## Non-Negotiable Color Rules

- Primary buttons must stay orange. Do not make primary actions green, blue, purple, red, teal, or black.
- Red is reserved for destructive/error actions; green is reserved for success/status; amber is reserved for warning/status.
- White cards on the light gray canvas use gray borders rather than colored outlines.
- Hover/focus states should tint the existing role color; they must not introduce another brand color.
- Reuse existing utilities/classes and CSS values. Do not scatter new hardcoded hex codes when an established class or role already exists.

## Typography

- Dashboard/auth font stack: `'Inter', 'Segoe UI', system-ui, sans-serif`; Tailwind's default sans stack remains acceptable in shared primitives.
- IDE/editor UI may use `'Segoe UI'`, system fonts, and the established monospace stacks (`Cascadia Code`, `Consolas`, `JetBrains Mono`, `Fira Code`) for code/path content.
- Brand wordmark: compact, bold/extra-bold, lowercase `mutex`.
- Dashboard page titles are strong and compact; body text is neutral and readable; small navigation/eyebrow labels may use uppercase with restrained letter spacing.
- Do not add decorative serif/display fonts or import another product's typography.

## Shape, Spacing, Borders, and Elevation

- Use a compact 4/8px-oriented spacing rhythm. Common gaps/padding are 4, 8, 12, 16, 20, 24, and 28px.
- Standard controls use roughly 8–10px radii; cards/tables use 12px; account menus use 13px; dialogs/auth cards use 14–16px.
- Standard surface border: 1px solid `#e5e7eb`; form borders may use `#d1d5db`.
- Cards and tables are primarily separated by borders and spacing, not heavy shadows.
- Menus/dialogs may use restrained layered shadows because they float above content.
- Focus treatment uses orange border plus a soft translucent orange ring; keyboard focus must remain visible.
- Motion should be subtle and fast, normally about 120–220ms. Avoid decorative or slow animation.

### Canonical floating shadows and layers

- Account menu shadow: `0 18px 45px rgba(17, 24, 39, .16), 0 3px 10px rgba(17, 24, 39, .08)`.
- Profile dialog shadow: `0 24px 70px rgba(17, 24, 39, .28)`.
- Auth orange-brand elements may use the existing soft orange shadow around `rgba(249,115,22,.3)`; ordinary dashboard cards should not.
- Sidebar is the base fixed navigation layer. Desktop top bar uses `z-index: 50`; mobile sidebar uses `60`; mobile scrim uses `59`; account menu uses `90`; shared account/dialog overlay uses `120`.
- Project-settings drawers/feature modals may use their established higher local layers (for example `200`) but must not be hidden behind the shell.
- Add a new z-index only after checking these layer roles; never solve an overlay bug with arbitrary extremely large numbers.

## Buttons and Controls

- Shared primitives: `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`, and `.btn-sm/.btn-md/.btn-lg`.
- Feature primary controls such as `.rd-create-btn`, `.ad-create-btn`, `.lc-premium-btn`, and `.lf-submit` preserve their existing orange treatment.
- Primary buttons use white text, medium/semibold weight, and an orange background or the established orange gradient.
- Secondary/cancel buttons use white or gray surfaces with neutral borders/text.
- Icon-only buttons require an accessible label/title and visible hover/focus state.
- Disabled controls reduce opacity and must not appear interactive.

## Inputs and Forms

- Standard input surface is white with gray border, dark text, muted placeholder, and orange focus border/ring.
- Inputs normally use 8–10px radius and compact 40–44px height equivalents.
- Labels are concise, neutral, and placed above inputs; helper/error copy sits below the field.
- Read-only fields use a subtle gray surface and must be visually distinct from editable inputs.
- Validation errors use the established red semantic colors; do not expose raw server traces or environment details.

### AI settings provider selector

- `LlmConfigModal` keeps the standard white form surface, gray borders, and orange selected/focus treatment; provider integrations never introduce their own brand palette into Mutex.
- Provider choices currently include OpenAI, OpenRouter, Anthropic, Google Gemini, and Custom.
- The selector uses two columns on narrow screens and three columns at the modal breakpoint so five providers remain balanced without changing modal width.
- Provider API-key and secret inputs are masked by default. Each has a right-aligned accessible eye control that explicitly reveals or hides only the current tab's recruiter-entered draft; closing the modal or switching providers returns secret fields to masked display. OpenRouter retains the recognizable `sk-or-v1-...` placeholder.
- Credential, endpoint, model, capability, input/output allowance, MCP JSON, selected-tool, and existing-skills drafts are independent per provider and current project. Same-tab refresh restores them from session storage; logout, account-session expiry/rejection, or closing the browser tab removes access to those drafts. No credential draft is written to long-lived local storage, and browser `File` objects are never serialized.
- The expanded workflow uses the large modal size: provider/credentials first, searchable model selection, compact capabilities, conditional action tools, a responsive two-column allowance grid, skills ZIP, then footer actions.
- Action Model reveals an orange-tinted MCP/tools panel using the existing Mutex palette: `orange-50`-family background, orange border/focus accents, monospaced JSON input, a secondary Discover Tools action, sanitized inline error, and white checkbox rows for discovered tool names/descriptions. Text Generation alone keeps this entire panel hidden.
- Candidate input/output allowances use distinct numeric fields instead of one ambiguous range. Each field states that the allowance is cumulative for the challenge and shows the selected model's corresponding maximum. The grid collapses to one column on narrow screens.
- Skills configuration uses a dashed neutral upload surface and orange upload icon. It may display the active file name or an “Existing skills ZIP” state, but never a client-local path or backend storage key.
- Model discovery and Test Connection are real backend calls. Loading, failure, model-empty, and success feedback use the established Mutex form/toast language and colors.
- An explicit Test Connection failure prefers the backend's sanitized provider-specific message, such as invalid key, insufficient credits, permission, rate limit, or availability. It falls back to the established generic connection copy and never renders a raw trace or provider response body.
- Automatic discovery uses the same trimmed API-key value as Test Connection. It remains toast-free while typing, but a final failure or empty catalog appears as concise inline red status below the model field so the recruiter can use Test Connection to retry.
- Dynamically fetched models use a searchable dropdown rather than a long native select. The trigger matches standard Mutex inputs; the popup uses a white surface, neutral border/shadow, orange selected state, an immediately focused search field, a bounded scroll region, truncated long IDs with full-value tooltips, and an explicit no-match state.

## Cards, Tables, and Empty States

- Dashboard cards/tables use white surfaces, `#e5e7eb` borders, and approximately 12px radius.
- Table headers use a subtle `#f9fafb` fill, small semibold labels, and restrained uppercase letter spacing where already present.
- Row hover uses a very light neutral fill; selected/active navigation uses the orange tint.
- Empty states should reuse existing icons, typography, and the same orange primary action—not invent another visual system.
- Preserve existing page-specific cards, filters, tables, modals, wording, and feature behavior when a task changes arrangement only.

## Authenticated Workspace Shell

- Shared component: `components/Layout/WorkspaceShell.tsx`.
- Desktop sidebar: fixed left, 260px wide, dark `#111827`, 18px/14px internal padding.
- Sidebar order is always Mutex brand → navigation sections → signed-in profile. Never add a duplicate role/workspace card beneath the logo.
- The sidebar Mutex brand is the authenticated home control: recruiter → `/recruiter`, tenant admin → `/tenant-admin`, platform admin → `/admin`. It must never route a signed-in dashboard user to the public welcome page.
- Desktop top bar: sticky, 70px high, white/translucent surface, 28px horizontal padding, gray bottom border.
- Content canvas: centered, maximum width 1500px, with `26px 28px 48px` padding.
- Role/page context belongs in the top-bar eyebrow/title; role-specific primary actions belong in `topbarActions`.
- Recruiter, tenant-admin, and platform-admin dashboards use this shell. Public auth/marketing, onboarding, interview entry, candidate IDE, and project settings retain specialized layouts.

### Shell micro-specification

- Brand control is a semantic home button: canonical PNG on a white 32px square, 9px icon/text gap, 9px mark radius, and lowercase 18px/800 wordmark with `-.02em` tracking.
- Navigation group labels are 10px bold uppercase with restrained tracking and muted gray. Navigation rows use 13px text, 8px radius, and 14px horizontal padding.
- Active navigation uses light orange text plus a 3px × 20px orange indicator at the sidebar's left content edge; optional counts use compact neutral pill badges.
- Sidebar footer identity uses a 34px circular orange-gradient initials avatar, a 12px single-line name, a 10.5px single-line email, and a 32px icon-only sign-out control.
- Top-bar eyebrow is 10px/700 uppercase with `.08em` tracking; page title is 17px strong text with ellipsis rather than wrapping into the action area.
- Top-right account trigger uses a 36px square initials tile with 9px radius and orange gradient. It must remain a button with visible hover/focus styling.
- Long names/emails/page titles are ellipsized; they must not expand the sidebar or displace top-bar actions.

## Responsive Behavior

- At `980px` and below, the fixed sidebar becomes an off-canvas drawer with menu button and dark scrim; main content uses the full width.
- `.mw-nav` owns vertical overflow with `min-height: 0`, `overflow-y: auto`, contained overscroll, and a restrained charcoal scrollbar. The brand header and signed-in profile footer stay fixed while navigation scrolls, so `Projects`, `Manage Skills`, and `Manage MCP Tools` remain reachable on short screens.
- At `640px` and below, the top bar becomes 64px high, horizontal padding becomes 16px, the eyebrow is hidden, content padding becomes `20px 16px 36px`, and the account menu is viewport-positioned.
- Preserve access to navigation, top-bar actions, account menu, and sign-out on smaller screens.
- Do not solve responsive problems by removing core actions or changing the theme.

## Account Menu and Dialog

- The top-right initials are a real account-menu button, never a decorative-only avatar.
- Account menu width is 286px on desktop and is constrained to the mobile viewport.
- Menu shows current name, login email, role label, Edit profile, and Sign out. Do not add fake settings/profile destinations.
- Menu exposes `aria-haspopup`, `aria-expanded`, menu roles, visible focus, outside-click dismissal, and Escape dismissal.
- Edit profile uses the shared dialog (maximum width 480px), validates a trimmed 2–120 character display name, persists before closing, and keeps login email read-only.
- Sign out calls the owning role's real logout handler and route redirect.

### Account interaction measurements

- Account summary avatar is 38px square with 10px radius; profile dialog identity avatar is 40px square with 10px radius.
- Menu identity name is 13px; email is 11px; role label is approximately 10.5px. Menu actions use 12px labels with an 8px row radius.
- Dialog outer radius is 16px. The header icon is 40px square/11px radius on `#fff7ed`; title is 17px and supporting copy is 12px.
- Dialog identity summary uses 12px padding, 11px radius, `#f9fafb` background, and `#f3f4f6` border.
- Editable name field is 42px high, 9px radius, 12px horizontal padding. Orange focus ring is `0 0 0 3px rgba(249,115,22,.12)`.
- Save action is 38px high with 8px radius. Disable it while saving; retain the entered value and show the compact red inline error if persistence fails.
- Opening the menu/dialog does not create duplicate profile data. Closing, Escape, outside click, successful save, and logout must leave focus/state predictable.

## Public Authentication Layout

- Login uses the established professional split layout: a 45% dark charcoal brand/story panel and flexible light form panel.
- Desktop brand panel uses `48px 56px` padding, a maximum 360px inner column, a subtle 40px orange-tinted grid, 36px headline, and translucent 16px-radius stats panel.
- Form panel uses `#f9fafb`, `48px 40px` padding, and a maximum 400px form column.
- The brand and submit controls use the existing orange gradient; input focus remains orange.
- Role switch uses gray container, 4px inset padding, 10px outer radius, and a white active tab with restrained shadow.
- At `768px` and below, the decorative left panel is hidden and the form panel uses `32px 20px` padding.
- Role switching changes content/behavior, not the core theme.
- Tenant-admin access remains a direct-role login flow rather than introducing another public navigation treatment without product approval.

## IDE Exception

- The IDE intentionally uses VS Code-like dark surfaces (`#1e1e1e` family), editor-specific grays, monospace typography, and limited IDE blue (`#0078d4`).
- Keep IDE density, panels, terminal, editor, file tree, and copilot treatment separate from dashboard layout rules.
- Do not recolor the IDE orange globally; orange remains the Mutex brand/accent, while editor controls retain their established workspace semantics.

### Terminal palette

- Terminal background `#1e1e1e`, foreground `#d4d4d4`, selection `#264f78`.
- Cursor currently uses `#00B8A3`; this is an IDE terminal-semantic exception, not a dashboard brand color.
- ANSI colors follow the configured xterm palette: red `#f44747`, green `#6a9955`, yellow `#dcdcaa`, blue `#569cd6`, magenta `#c678dd`, cyan `#4ec9b0`, bright neutral `#ffffff`.
- Terminal typography is 13px monospace with 1.4 line height, blinking cursor, and 1000-line scrollback.

## Feature Style Families

- `.mw-*` — shared authenticated workspace shell, navigation, account menu, and profile dialog.
- `.login-*` / `.lf-*` — public role login and tenant onboarding split layout/forms.
- `.adl-*` — separate platform-admin login treatment; maintains charcoal/orange foundation with limited admin purple identity accent.
- `.rd-*` — recruiter dashboard content.
- `.ps-*` — recruiter project-settings content, drawers, forms, file/test/candidate sections.
- `.ad-*` — admin and tenant-admin data tables, stats, forms, and modals.
- `.vscode-*` — candidate IDE application chrome and panels.
- `.copilot-*` — IDE AI panel/chat controls; IDE blue is permitted only here/editor-adjacent surfaces.
- Shared `.btn-*`, `.input-*`, `.modal-*`, `.badge-*`, `.auth-*` classes are reusable primitives.
- Reuse the existing family for the feature being changed. Do not create a second parallel namespace/design system for the same page.

## Role Dashboard Content Patterns

- Recruiter dashboard uses white statistics cards and a bordered projects table; New Project remains the orange top-bar primary action. Its sidebar order is exactly `Projects`, `Manage Skills`, `Manage MCP Tools`.
- Recruiter library pages reuse `WorkspaceShell`, `.rr-*` classes, the orange/neutral palette, white bordered surfaces, searchable entries, an explicit empty state, project usage counts, and a Mutex-styled confirmation dialog for cascade removal.
- Project `Skills & MCP` settings use two white `.ps-resource-group` cards with independent checkboxes, per-group selected pills, a combined tab count, and orange links back to the management pages. Resources are unselected by default.
- At 760px and below, resource cards stack into one column and the project tab strip is horizontally scrollable above full-width Next/Activate controls. At approximately 390×844, neither the library nor project settings may create document-level horizontal overflow.
- Tenant-admin dashboard reuses the admin table/modal vocabulary but remains tenant-scoped in content and permissions.
- Platform-admin dashboard uses only platform-admin and tenant-admin account-management tabs in the shared sidebar, with white table/stat surfaces and existing orange primary/semantic destructive states. Both account counts are loaded on page entry so an unvisited tab never displays a settled false zero. Do not add recruiter navigation, counts, forms, or actions there; recruiter management belongs to the tenant-admin dashboard.
- Dashboard data tables use horizontal density suitable for management workflows. On narrow screens, preserve access to actions and consider a deliberate responsive table treatment rather than shrinking text below readable sizes.

## State Presentation Matrix

- Loading: skeleton where available or concise muted loading block; disable action that initiated loading.
- Empty: icon + short title + helpful explanation + orange action when creation is permitted.
- Error: toast for page/mutation failure; inline red message for field/dialog-scoped errors.
- Success: toast and immediate state/query refresh; do not require reload for simple mutations.
- Active/selected: orange text/indicator or soft orange background.
- Disabled: reduced opacity and non-interactive cursor/pointer behavior.
- Read-only: gray-tinted field surface, neutral text, helper explanation where needed.
- Destructive: red icon/text/soft background and confirmation proportional to impact.
- Reconnecting/offline: retain layout and show explicit status; do not silently pretend live connection is available.

## Icons, Feedback, and Accessibility

- Use `lucide-react` exclusively for UI icons unless reusing an existing product asset.
- Use `react-hot-toast` for transient success/error feedback, currently positioned top-center.
- Interactive elements require semantic buttons/links, accessible names, keyboard access, visible focus, and appropriate disabled/loading states.
- Dialogs require `role="dialog"`, `aria-modal`, a labelled title, Escape handling, and safe backdrop behavior.
- Never represent a working action with a decorative element or add clickable controls with no implementation.

## Brand Assets and Initials

- Canonical brand image: `src/assets/logo.png`, 1024×1024 RGBA PNG. Do not redraw, recolor, substitute, or distort it during unrelated work.
- Canonical renderer: `src/components/BrandLogo.tsx`. Reuse it for React brand locations instead of repeating image imports/markup.
- In-app logo rendering and browser metadata are separate consumers: recruiter/sidebar React markup must use `BrandLogo` and its Vite-bundled `assets/logo-*.png`; it must never point to `mutex-favicon-*.png`, `favicon.ico`, Apple touch, or manifest icon outputs.
- Canonical browser identity: document title `Mutex — Real-world coding, proven talent`; installed/application name `Mutex`; browser theme color `#f97316`; visible UI wordmark lowercase `mutex`.
- Browser icons must be derived only from `src/assets/logo.png`. The current generated set is 16×16 and 32×32 Mutex-specific PNG favicons, a multi-size ICO, a 180×180 Apple touch icon, and 192×192/512×512 installed-app icons referenced by `site.webmanifest`.
- `scripts/generate-favicon.mjs` is the canonical generation path. It validates the source PNG, leaves it untouched, composites transparent regions on white, resizes through macOS `/usr/bin/sips`, and builds the ICO from PNG payloads at 16, 32, 48, 64, 128, and 256 pixels.
- `index.html` declares exactly one versioned 32px PNG for browser tabs. `BrowserIdentity.tsx` remains mounted inside `BrowserRouter` and normalizes that exact same canonical URL once when the application document mounts.
- Do not add another active 16px, ICO, SVG, emoji, Lucide, letter-tile, or unrelated favicon candidate. Generated 16px/ICO files may remain as reproducible compatibility artifacts but must not compete in the document head.
- Active brand placements are landing navigation/footer, recruiter/tenant login, tenant onboarding and invalid-link view, platform-admin login, authenticated workspace sidebar, and candidate IDE top bar.
- The image fills its square wrapper with `object-fit: cover`, inherits wrapper radius, is non-draggable, and is decorative (`alt=""`) whenever the visible wordmark supplies the accessible name.
- Every product-logo image and wrapper uses a white backing. The PNG's transparent areas must resolve to white on landing, login, admin, sidebar, onboarding, and IDE surfaces; never restore an orange gradient behind the logo because that makes the mark appear as a solid orange tile.
- Standard sizes: 36px landing/main-navigation mark, 22px landing-footer mark, 40px split-auth mark, 36px admin mark, 32px shared-workspace mark, and 16px IDE mark.
- Brand wrappers clip overflow and preserve their established radius. The supplied image already contains the Mutex orange/glow treatment; do not place another icon or orange fill behind it.
- Visible brand wordmark remains lowercase `mutex`; browser/tab/product metadata uses title case `Mutex`.
- Lucide `Code2` remains valid for coding/project feature semantics, but it must not be used as a substitute product logo.
- User identity uses generated initials, not uploaded profile photography. Derive stable uppercase initials from the display name with a safe fallback, and keep the same initials in sidebar, top bar, menu, and profile dialog.
- Tenant logos are organization data served by the backend; preserve aspect ratio, constrain dimensions, provide a fallback, and never expose a host filesystem path.
- The obsolete Vite `public/favicon.svg` and unused starter/debug assets were removed after a repository-wide reference audit and successful production build. Do not restore them or substitute them for the generated Mutex icon set.
- Browser favicon caches can remain stale independently of application HTML. Preserve one shared versioned icon URL across every route/tab, increment the version only when deliberately forcing a refreshed canonical asset, never append role/route suffixes, and never redesign or substitute the mark to work around caching.

## UI Component Strategy

- Reuse custom primitives in `components/ui/` (Badge, Button, Input, Modal, Spinner, Tabs, Tooltip) and existing feature classes.
- Do not introduce shadcn, MUI, Ant Design, another component system, or a new UI dependency without explicit approval.
- Use functional React components and typed props. Put reusable styles in `components.css`; avoid CSS-in-JS and new inline styling.

## Backend-Connected Experience

- API loading, empty, error, and reconnecting states use existing design-system components and notification patterns.
- API-facing components call the `services/` layer rather than constructing backend URLs directly.
- New real-time features reuse established WebSocket hooks/patterns and shared backend configuration.
- If the frontend cannot reach the API, diagnose the backend at `http://localhost:8080`; do not change the visual experience or URLs ad hoc.
- Error copy must be actionable without exposing stack traces, tokens, credentials, or infrastructure internals.

## Final Preservation Checklist

Before completing any frontend visual task, verify:

- Mutex orange remains the only primary-action/brand accent.
- Dashboard sidebar remains dark; canvas remains light; cards remain white.
- Typography, radii, borders, spacing, and icons match existing patterns.
- Arrangement-only work did not alter theme or page behavior.
- All roles retain responsive navigation and account controls.
- No fake route/action, new palette, or unapproved UI dependency was introduced.

## Last Updated

2026-07-24
