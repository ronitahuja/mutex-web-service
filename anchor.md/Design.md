# Frontend Design Standards

> **Mandatory visual handoff:** Read this entire file before changing any frontend layout or styling. The existing Mutex theme is a product constraint. A request to rearrange a page does not authorize changing colors, typography, component styling, or theme behavior.

## Sources of Truth

- `src/components.css` is the implementation source of truth for shared visual styles and feature-specific CSS.
- `tailwind.config.js` uses Tailwind's default palette with no custom theme extension.
- `src/components/Layout/WorkspaceShell.tsx` defines the authenticated dashboard hierarchy and account interaction.
- `src/assets/logo.png` is the canonical product mark; `src/components/BrandLogo.tsx` is the canonical React renderer.
- `index.html` owns browser name/favicon/manifest metadata, while `scripts/generate-favicon.mjs` derives browser icons from the canonical logo and `BrowserIdentity.tsx` normalizes route cache identity.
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
- Standard surface border: 1px solid `#e5e7eb`. Editable form controls use a
  uniform 1.5px neutral border; focus changes that same border and its soft
  3px ring to the active tenant accent. Semantic validation errors remain red.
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
- Provider API-key and secret inputs are masked by default but explicitly identified as non-login credentials so browser password managers do not offer password updates after model selection. Secure text masking is used when supported, with a password-input fallback. Each field has a right-aligned accessible eye control that explicitly reveals or hides only the current tab's recruiter-entered draft; closing the modal or switching providers returns secret fields to masked display. OpenRouter retains the recognizable `sk-or-v1-...` placeholder.
- Credential, endpoint, model, exclusive capability mode, input/output allowance, system-prompt, registered MCP server ID/selected-tool, and existing-skills drafts are independent per provider and current project. Same-tab refresh restores them from session storage; raw MCP connection JSON/environment values never enter draft storage and are not re-entered in challenge settings because the backend registration is referenced by ID. Logout, account-session expiry/rejection, or closing the browser tab removes access to the remaining drafts. No credential draft is written to long-lived local storage, and browser `File` objects are never serialized.
- The expanded workflow uses the large modal size: provider/credentials first, searchable model selection, a two-card single-choice mode group, conditional action tools, a responsive two-column allowance grid, skills ZIP, then footer actions.
- Text Generation and Action Model render as accessible radio cards in a two-column grid that stacks on small screens. The selected card uses orange border/pale-orange fill; unselected cards remain white with neutral borders. Each includes a concise description, and guidance states that Action Model includes normal text generation. Checkbox styling is forbidden here because the modes are mutually exclusive.
- Selecting Action Model opens an `xl` server/tool dialog. Its responsive master-detail layout places searchable backend-registered server cards on the left and the clicked server's verified tool cards on the right; below 760px the panes stack. Selected tools use tenant semantic primary/container/outline tokens. The dialog confirms that the server's encrypted environment is ready and never renders value inputs. The underlying AI dialog uses a compact connected-server, selected-count, tool-name summary and a Change tools action. Text Generation keeps this panel hidden.
- Candidate input/output allowances sit in one `Candidate session token budget` surface and use distinct keyboard-friendly digit-entry fields instead of native number steppers. Selecting a model fills both fields with that model's input/output maxima by default; the recruiter may type lower budgets, and reopening saved settings preserves those explicit choices. Focus selects the current value for quick replacement; paste strips numeric separators, blur normalizes into the selected model's `1..maximum` range, and Enter commits. Each field explains which session usage it covers and shows its model-specific maximum. The 48px controls retain orange focus treatment, accessible descriptions/errors, and collapse from two columns to one on narrow screens.
- The optional recruiter system prompt is a full-width multiline field with a live `0 / 8,000` character count and plain-language precedence guidance. It is for challenge-specific assistant behavior and guardrails, not platform-secret overrides, and it is never presented in candidate model settings.
- Every AI-model card has separate 44px Edit and Delete icon actions with accessible labels. Edit first loads the actual API key through the authenticated, project-owner-scoped credential endpoint, then reuses the configuration modal, identifies itself as `Edit AI model`, and prepopulates the key in the same masked-by-default, eye-revealable field used during Add. General project responses and candidate APIs never contain the key. Editing updates the existing option instead of duplicating it, and add/edit drafts are independently scoped.
- Skills configuration uses a dashed neutral upload surface and orange upload icon. It may display the active file name or an “Existing skills ZIP” state, but never a client-local path or backend storage key.
- Backend archive contracts use canonical R2-neutral `projectArchiveKey` and `skillArchiveKey` fields. Do not reintroduce AWS/S3-named aliases or expose either key to candidates.
- Model discovery and Test Connection are real backend calls. Loading, failure, model-empty, and success feedback use the established Mutex form/toast language and colors.

### Candidate AI chat

- The IDE AI panel keeps its existing dark Copilot treatment and loading indicator while an authenticated Fetch POST consumes structured SSE assistant chunks. Decode the event's JSON `content` field and preserve its whitespace exactly so streamed words, lists, and paragraphs remain readable.
- A successful response must render actual assistant text. Empty streams and sanitized backend/provider errors become an assistant error bubble; the UI must never append an undefined or blank message merely because the HTTP status was 200.
- Candidate prompts and provider output remain inside the chat surface and must not be copied into browser diagnostics or backend lifecycle logs.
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
- Sidebar order is always brand → navigation sections → signed-in profile. Recruiter and tenant-admin workspaces use the authenticated tenant company name, uploaded logo, and allowlisted accent; platform-admin uses Mutex. The canonical Mutex mark is only the missing/broken-tenant-logo fallback. Never add a duplicate role/workspace card beneath it.
- The sidebar brand is the authenticated home control: recruiter → `/recruiter`, tenant admin → `/tenant-admin`, platform admin → `/admin`. It must never route a signed-in dashboard user to the public welcome page.
- Desktop top bar: sticky, 70px high, white/translucent surface, 28px horizontal padding, gray bottom border.
- Content canvas: centered, maximum width 1500px, with `26px 28px 48px` padding.
- Role/page context belongs in the top-bar eyebrow/title; role-specific primary actions belong in `topbarActions`.
- Recruiter, tenant-admin, and platform-admin dashboards use this shell. Public auth/marketing, onboarding, interview entry, candidate IDE, and project settings retain specialized layouts.
- Interview entry uses explicit availability-check, Start test, OTP, preparing/retry, setup-unavailable, expired, and completed states. It never renders an email field. The read-only preflight sends no OTP; normal `ready: false` data and protected-operation `CANDIDATE_PROJECT_NOT_READY` both replace Start/OTP/retry controls with recruiter-contact guidance.

### Shell micro-specification

- Brand control is a semantic home button with an approximately 48px touch target: image on a white 32px square, 9px icon/text gap, 9px mark radius, and 18px/800 name with `-.02em` tracking. Tenant logos use `object-fit: contain`; long tenant names ellipsize within the sidebar and retain their full value in the title/accessibility label.
- Navigation group labels are 10px bold uppercase with restrained tracking and muted gray. Navigation rows use 13px text, 8px radius, and 14px horizontal padding.
- Active navigation uses the workspace semantic primary-light text plus a
  3px × 20px primary indicator at the sidebar's left content edge; this is
  Mutex orange by default and the allowlisted tenant accent in a recruiter or
  tenant-admin workspace. Optional counts use compact neutral pill badges.
- Sidebar footer identity uses a 34px circular semantic-primary gradient
  initials avatar, a 12px single-line name, a 10.5px single-line email, and a
  32px icon-only sign-out control.
- Top-bar eyebrow is 10px/700 uppercase with `.08em` tracking; page title is 17px strong text with ellipsis rather than wrapping into the action area.
- Top-right account trigger uses a 36px square initials tile with 9px radius
  and the workspace semantic-primary gradient. The tenant-admin desktop
  trigger also shows the individual administrator's truncated display name;
  compact layouts retain initials only. It must remain a button with visible
  hover/focus styling.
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
- Menu shows current name, login email, role label, Edit profile, and Sign out.
  It does not duplicate Organization/Tenant settings. Tenant-admin Edit profile
  changes only the current person's name; shared settings remain available
  through the dedicated Tenant settings sidebar entry. Recruiters receive no
  organization-settings action. Do not add fake settings/profile destinations.
- Menu exposes `aria-haspopup`, `aria-expanded`, menu roles, visible focus, outside-click dismissal, and Escape dismissal.
- Edit profile uses the shared dialog (maximum width 480px), validates a trimmed 2–120 character display name, persists before closing, and keeps login email read-only.
- Tenant-admin Organization settings reuse the platform tenant dialog language
  and open only from the dedicated sidebar entry. Tenant-admin name, email, and
  phone are fixed context, while only tenant company name, company logo, and
  allowlisted theme are editable; saving updates the shared tenant brand for
  every tenant admin and recruiter in that tenant.
- Sign out calls the owning role's real logout handler and route redirect.

Platform-admin tenant lifecycle actions belong in the dedicated Tenants data
table. Show an explicit status chip, but do not expose the backend
`numberOfAdmins` value as a table column. Use that count only to label the
tenant-admin remove action and warn when the selected account is the tenant's
only administrator. Keep tenant Edit/activate/deactivate and administrator
Edit/remove as separate accessible icon actions with labels and full touch
targets. Add Tenant Admin uses a searchable existing-tenant dropdown; it never
collects organization branding.
Destructive confirmations must name the organization and explain the
last-admin consequence before calling the backend. New tenants remain pending
through password onboarding and become active after the first successful
tenant-admin login; explicit platform deactivation remains authoritative.

### Account interaction measurements

- Account summary avatar is 38px square with 10px radius; profile dialog identity avatar is 40px square with 10px radius.
- Menu identity name is 13px; email is 11px; role label is approximately 10.5px. Menu actions use 12px labels with an 8px row radius.
- Dialog outer radius is 16px. The header icon is 40px square/11px radius on `#fff7ed`; title is 17px and supporting copy is 12px.
- Dialog identity summary uses 12px padding, 11px radius, `#f9fafb` background, and `#f3f4f6` border.
- Editable name field is 42px high, 9px radius, 12px horizontal padding. Orange focus ring is `0 0 0 3px rgba(249,115,22,.12)`.
- Save action is 38px high with 8px radius. Disable it while saving; retain the entered value and show the compact red inline error if persistence fails.
- Opening the menu/dialog does not create duplicate profile data. Closing, Escape, outside click, successful save, and logout must leave focus/state predictable.
- Reloading an authenticated form restores its safe unfinished values and, for
  modal/drawer forms, the editing surface that owned them. Password/OTP fields,
  secret environment values, and file inputs intentionally reopen empty.

## Public Authentication Layout

- Login uses the established professional split layout: a 45% dark charcoal brand/story panel and flexible light form panel.
- Desktop brand panel uses `48px 56px` padding, a maximum 360px inner column, a subtle 40px orange-tinted grid, 36px headline, and translucent 16px-radius stats panel.
- Form panel uses `#f9fafb`, `48px 40px` padding, and a maximum 400px form column.
- The brand and submit controls use the existing orange gradient; input focus remains orange.
- Role switch uses gray container, 4px inset padding, 10px outer radius, and a white active tab with restrained shadow.
- At `768px` and below, the decorative left panel is hidden and the form panel uses `32px 20px` padding.
- When that desktop story panel is hidden, the form column must retain the
  resolved organization logo and company name in `.login-mobile-brand`; mobile
  tenant login must never become visually anonymous.
- Login text fields are at least 48px high. Password visibility, forgot/contact,
  and organization-brand controls retain keyboard focusability, an accessible
  name, and at least a 44×44px touch target.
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

- Recruiter dashboard uses white statistics cards and a bordered projects table; New Project uses the tenant semantic primary action. Its sidebar order is exactly `Projects`, `Manage Skills`, `Manage MCP Tools`.
- During incomplete project setup, `.ps-indexing-progress-bar` sticks directly below the project header. It is the single setup notice across source-required, embedding/indexing, final-Save-required, Docker-image-building, and failed stages, and disappears only when the usable index and required published runtime mapping are ready.
- The setup bar uses tenant container/outline/accent colors, stage-appropriate icon/copy/pill, and `aria-live`; it remains compact on desktop, hides its secondary pill on narrow screens, and must not introduce horizontal overflow at approximately 390×844.
- Only final-Save runtime publication may use the fixed `.ps-indexing-blocker` dialog, focus ownership, inert background, and scroll lock.
- Recruiter library pages reuse `WorkspaceShell`, `.rr-*` classes, the tenant semantic accent with neutral surfaces, white bordered surfaces, searchable entries, an explicit empty state, project usage counts, edit/remove card actions, and a consistently styled confirmation dialog for cascade removal.
- The Manage Skills form begins with a pale-orange dashed ZIP drop control containing the archive state, file count, and Upload/Replace action. Parsed slug/name/description fields remain standard Mutex inputs; SKILL.md instructions use a taller monospace textarea; the included-file manifest uses compact editable monospace path rows with individual remove actions.
- Skill package errors are inline red text below the ZIP control. Reading state dims the upload control and prevents save. The save action remains disabled until name, description, slug, source ZIP name, and a manifest containing `SKILL.md` are present.
- Manage MCP Tools uses a two-section form, never a free-form metadata form. Section 1 configures the server label, allowlisted command select, one-argument-per-line textarea, environment rows, and connection test. Section 2 renders real discovered tools as selectable cards. Transport is fixed to stdio internally and is not shown as a redundant read-only control. There is no metadata-review section.
- The MCP security notice uses a pale green surface (`#f0fdf4` family), green border/icon, and explicit copy that connection values are encrypted for candidate tool execution and never returned to the browser. Server steps use neutral `#fafafa` cards with `#e5e7eb` borders and small orange icon tiles (`#ffedd5`/`#ea580c`), preserving the existing Mutex orange/white/charcoal theme.
- Environment values are password inputs by default with an eye/eye-off control; the icon toggles visibility without changing discovery state. Variable names are plain inputs, removal uses the existing restrained destructive treatment, and the form never echoes a value into saved cards or edit mode.
- The Test & Discover control is a bordered orange secondary action. Successful discovery shows a green `Verified` badge and white tool cards; selected tools use an orange border, pale-orange fill, and orange check tile. Errors are concise inline red text. Save remains impossible until discovery succeeds and at least one returned tool is selected; the action reports the current selected count.
- MCP catalog cards show the exact server-supplied tool name/description, server label, command/arguments, and a green `Live-discovered tool` status. The protocol name is not repeated as a slug above the same card heading. Project Settings repeats `server label · protocol tool name` below the server description so tools with the same name from different servers remain distinguishable.
- A legacy name/description-only MCP card uses amber `Verification required` copy. It remains editable but cannot be newly selected in Project Settings; the matching project row uses an amber surface and directs the recruiter to edit/test it.
- Do not render a separate Project Settings `Skills & MCP` tab. Skills and MCP
  management remain reachable from the left sidebar; AI Settings presents the
  challenge's compact configured-skills state and registered server/tool
  selection using existing white cards, borders, and tenant-accent actions.
- The Starter Files tab places one white bordered `Container Environment` card between upload and the file tree. It uses an orange shield tile, masked monospace textarea, accessible eye/eye-off control, compact configured-state pill, neutral security explanation, and restrained text actions for discard/removal. It stacks cleanly below 640px and never renders a saved secret value.
- The Candidates tab uses one standard email input plus a 40px bordered `+` submit control. There is no staged-email card or Invite All button. The control becomes a perceivable spinner while the one-email mutation is active, retains orange focus/hover treatment, and remains keyboard-submit accessible.
- Before share readiness, the candidate email input and `+` control are disabled and a compact status message explains that a usable code index and prepared runtime are required. `COMPLETED` without a positive `indexedChunkCount` is not visually ready.
- A pre-token candidate row uses an amber `Link update required` status and a labeled `Send secure link` action. The action shows an inline spinner while that one email is upgraded; list refresh itself remains passive.
- Candidate access rows use the shared bordered table with a horizontal overflow wrapper on narrow screens. Status is text plus semantic pill: neutral `Invited`, amber `Sending`, green `Joined`, or red `Delivery failed`/`Revoked`. Invited, Joined, and Completed At timestamps are separate non-wrapping columns; Completed At is populated only when the attempt is explicitly finished or completed at timeout. Delivery failure is also surfaced as an actionable error while retaining the email for retry.
- Candidate list loading is explicit, and an unavailable list renders a compact red inline error with Retry. It must never render “No candidates invited yet” merely because the access request failed.
- The candidate IDE is covered by one accessible, responsive full-screen proctoring gate whenever no live display stream exists. It says `Share your screen to start` before the first grant and `Resume screen sharing` after refresh or browser-level stop; only its explicit button may invoke the chooser. It never prompts automatically on mount/refresh, and recruiter viewer state never changes the gate or starts/stops MediaRecorder.
- Candidate monitoring and review stay in the Candidates table. The eye action briefly shows a spinner while refreshing current access/screen presence. A connected screen sender or backend-confirmed effective `ACTIVE` project session opens the dark modal labelled `LIVE` before recording metadata is considered. Candidate signalling reconnects unobtrusively while capture remains active. Only without live does playable completed footage open `RECORDING`; without either, `NO RECORDING` appears with a Video Off icon.
- Candidate row status remains server-owned and time-aware: `COMPLETED` renders after explicit Finish Test or the timer-zero completion path, while ordinary Submit leaves the row live and `EXPIRED` renders when an elapsed browser never completes the timeout call. Both ended states retain the eye action for recording/no-recording review; chat remains live-only.
- The candidate IDE keeps Submit and Finish Test as separate adjacent actions.
  Submit opens a dismissible result dialog with the latest passed/total test
  outcome and never presents completion copy. Finish Test uses a visually
  distinct secondary action and opens a confirmation dialog that states the
  remaining time and requires acknowledgement before enabling the final
  action.
- Closing a Submit result returns to the unchanged workspace. Editor,
  terminal, AI, recruiter chat, and screen sharing remain available for
  further work and another submission until the deadline or Finish Test.
- At countdown zero, immediately replace the workspace with Time's Up, pause the local clock, flush/finalize screen capture, and call the idempotent timeout endpoint once. Show finalizing, confirmed auto-submission, or unconfirmed fallback copy without reopening editor controls.
- The live monitor header includes a visible, labelled Full screen/Exit full screen control. It applies the browser Fullscreen API to the entire monitor dialog, preserving the video-and-chat split and pending command cards instead of invoking video-only fullscreen; viewport-fill remains the fallback. Pending command cards sit above chat with orange Approve and red-outline Reject actions; on narrow screens video and communication stack without hiding either.
- A pending terminal command also appears in a fixed, bounded Project Settings tray when neither chat surface is open. The tray uses a white bordered surface, warning icon, monospace command text, and the existing orange primary action; it must not cover the monitor or create mobile overflow.
- At 760px and below, resource cards, skill fields, MCP connection fields, and discovered-tool cards stack into one column and the project tab strip is horizontally scrollable above full-width Next/Activate controls. At approximately 390×844, the ZIP control wraps its action; file-path rows remain inside the viewport; MCP environment name/value/remove controls stack safely; and neither library form nor project settings may create document-level horizontal overflow.
- Tenant-admin dashboard reuses the admin table/modal vocabulary but remains tenant-scoped in content and permissions.
- Platform-admin dashboard uses only platform-admin and tenant-admin account-management tabs in the shared sidebar, with white table/stat surfaces and existing orange primary/semantic destructive states. Both account counts are loaded on page entry so an unvisited tab never displays a settled false zero. Do not add recruiter navigation, counts, forms, or actions there; recruiter management belongs to the tenant-admin dashboard.
- Dashboard data tables use horizontal density suitable for management workflows. On narrow screens, preserve access to actions and consider a deliberate responsive table treatment rather than shrinking text below readable sizes.

## State Presentation Matrix

- Loading: skeleton where available or concise muted loading block; disable action that initiated loading.
- Expired candidate invitation: `InterviewEntry` uses the existing centered authentication card, a neutral clock icon tile, the heading `Interview link expired`, concise invalid/revoked/fixed-time-expired copy, and a bordered recruiter-contact notice. HTTP `410 Gone` makes this state terminal for the page: hide Start test, OTP, and workspace-retry controls.
- Candidate invitation and workspace branding come from the invitation owner's current tenant settings. The entry card and editor top bar show the tenant company name and logo, while candidate primary actions, focus/active states, AI chat accents, and setup-unavailable surfaces use the allowlisted tenant theme. Persist the same branding with verified candidate auth so an editor refresh does not revert to Mutex styling; use the canonical Mutex/orange fallback only when tenant branding is absent or invalid.
- Candidate completion uses the same validated tenant logo, company name, and
  allowlisted accent on a calm public thank-you page. The message confirms
  receipt and tells the candidate that the recruiter will reach out; it must
  not expose employee login controls or redirect to recruiter authentication.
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
- In-app logo rendering and browser metadata share the canonical `src/assets/logo.png`; React locations use `BrandLogo`, while `index.html` owns the single tab-icon declaration.
- Canonical browser identity: document title `Mutex — Real-world coding, proven talent`; installed/application name `Mutex`; browser theme color `#f97316`; visible UI wordmark lowercase `mutex`.
- `index.html` declares exactly one Vite-managed browser-tab source: `src/assets/mutex-favicon-32x32.png`.
- `BrowserIdentity.tsx` uses that same asset. `/login` adds the stable `2026-07-28-login` revision query to refresh the stale login cache; other routes keep the plain fingerprinted URL.
- Do not add another active PNG, ICO, SVG, emoji, Lucide, letter-tile, public fallback, or unrelated favicon candidate.
- Active brand placements are landing navigation/footer, recruiter/tenant login, tenant onboarding and invalid-link view, platform-admin login, authenticated workspace sidebar, and candidate IDE top bar.
- The image fills its square wrapper with `object-fit: cover`, inherits wrapper radius, is non-draggable, and is decorative (`alt=""`) whenever the visible wordmark supplies the accessible name.
- Every product-logo image and wrapper uses a white backing. The PNG's transparent areas must resolve to white on landing, login, admin, sidebar, onboarding, and IDE surfaces; never restore an orange gradient behind the logo because that makes the mark appear as a solid orange tile.
- Standard sizes: 36px landing/main-navigation mark, 22px landing-footer mark, 40px split-auth mark, 36px admin mark, 32px shared-workspace mark, and 16px IDE mark.
- Brand wrappers clip overflow and preserve their established radius. The supplied image already contains the Mutex orange/glow treatment; do not place another icon or orange fill behind it.
- Visible brand wordmark remains lowercase `mutex`; browser/tab/product metadata uses title case `Mutex`.
- Lucide `Code2` remains valid for coding/project feature semantics, but it must not be used as a substitute product logo.
- User identity uses generated initials, not uploaded profile photography. Derive stable uppercase initials from the display name with a safe fallback, and keep the same initials in sidebar, top bar, menu, and profile dialog.
- Tenant logos are organization data served by the backend; preserve aspect ratio, constrain dimensions, provide a fallback, and never expose a host filesystem path.
- The obsolete Vite starter favicon and unused starter/debug assets were removed after a repository-wide reference audit. Do not restore them.
- Browser favicon caches can remain stale independently of application HTML. Preserve the generated Mutex favicon artwork; the login-only revision may change only when a verified stale login cache requires another refresh.

## UI Component Strategy

- Reuse custom primitives in `components/ui/` (Badge, Button, Input, Modal, Spinner, Tabs, Tooltip) and existing feature classes.
- Use `components/ui/DataTable.tsx` for every application dataset that requires
  columns. Do not create page-specific raw tables.
- Do not introduce shadcn, MUI, Ant Design, another component system, or a new UI dependency without explicit approval.
- Use functional React components and typed props. Put reusable styles in `components.css`; avoid CSS-in-JS and new inline styling.

### Responsive data-table contract

- Desktop data tables provide semantic headings, sortable controls, search,
  one or more relevant filters, combined-result counts, reset, pagination,
  loading, empty, and filtered-empty states.
- Status columns and filters name their domain explicitly: `Tenant status`,
  `Email status`, `Project status`, `Candidate status`, or `Test status`.
  Never expose an ambiguous standalone `Status` label.
- At 900px and below the same rows render as cards. Preserve every meaningful
  field; move action columns into a dedicated footer that wraps.
- Eye, trash, paging, close, and other compact mobile actions must remain inside
  the viewport and provide at least a 44×44px target.
- Never solve table density with document-level horizontal scrolling or a large
  fixed table minimum. Truncate only low-priority desktop display text and keep
  the full value accessible.
- Markdown tables rendered inside AI messages remain semantic Markdown content;
  they are not application datasets and are the only allowed raw table outside
  `DataTable.tsx`.
- Intentional horizontal scrolling is limited to controls whose order must stay
  linear, such as project settings tabs, editor file tabs, and terminal tabs.
- Modal dialogs trap focus, restore focus on close, close on Escape and safe
  backdrop interaction, lock background scrolling, and become bottom sheets
  where phone geometry requires it.
- Growing tables must use `serverPagination`; local pagination is reserved for
  already bounded in-memory data. Backend totals drive ranges/page counts and
  search/filter/sort changes reset to page zero.
- Long histories and file explorers use an explicit load-older/load-more
  affordance rather than rendering an unbounded response. Preserve
  chronological message display while the API pages newest-first.

## Backend-Connected Experience

- API loading, empty, error, and reconnecting states use existing design-system components and notification patterns.
- Terminal startup writes one `Connecting to container…` line. A genuine disconnect writes `Container connection lost. Retrying in 5 seconds…`; routine editor renders must not append connection messages or restart xterm.
- API-facing components call the `services/` layer rather than constructing backend URLs directly.
- New real-time features reuse established WebSocket hooks/patterns and shared backend configuration.
- If the frontend cannot reach the API, diagnose the backend at `http://localhost:8080`; do not change the visual experience or URLs ad hoc.
- Error copy must be actionable without exposing stack traces, tokens, credentials, or infrastructure internals.
- Project preparation UI represents upload/edit semantic indexing and final-Save Docker runtime preparation. Keep one sticky setup bar visible until both the usable current index and required READY image mapping exist, reserve the page blocker for `imageStatus === BUILDING`, and surface actionable stage guidance on FAILED without showing provider/daemon internals. Do not add a second readiness warning inside Candidates.

## Final Preservation Checklist

Before completing any frontend visual task, verify:

- Mutex orange remains the only primary-action/brand accent.
- Dashboard sidebar remains dark; canvas remains light; cards remain white.
- Typography, radii, borders, spacing, and icons match existing patterns.
- Arrangement-only work did not alter theme or page behavior.
- All roles retain responsive navigation and account controls.
- No fake route/action, new palette, or unapproved UI dependency was introduced.

## Last Updated

2026-07-31

- Recruiter workspace headers use one bell-shaped notification entry point.
  Its anchored Material-style surface shows unread state, message/approval
  type, project/candidate context, time, and persistent approval history.
  Pending approvals provide explicit Reject and Approve actions; resolved
  requests remain visibly completed instead of disappearing immediately.
- The notification trigger, close/read controls, and approval actions retain
  keyboard focus states and touch-safe targets. On phones the panel becomes a
  viewport-bounded overlay rather than overflowing the header.
- Candidate recruiter chat uses a numeric badge on the left-side launcher.
  Opening the chat clears and persists its read cursor. Incoming
  recruiter/candidate messages and approval requests use one restrained
  audible cue; outgoing messages do not self-notify.
- Project upload copy states that starter files were uploaded and code indexing started. It must not imply Docker preparation. Show `Activate`/`Deactivate` only on the last tab. On that tab, show `Save` for locally active challenges and `Save Draft` otherwise; that final action is the only wizard commit that may display runtime preparation and must not claim to repeat indexing.
- The test-case editor opens as a right-side drawer spanning the full viewport height. Its header and action footer remain visible while only the form body scrolls.
- Candidate expiry is a terminal full-page state, not an indefinitely reconnecting empty IDE. Show the established `Time's Up` treatment as soon as the local server-seeded deadline reaches zero or the backend returns expiry, and stop terminal/capture activity behind it.
- Legacy duplicate access/recording persistence must not change recruiter visual behavior: retain one candidate row and the existing single live/recording/no-recording eye experience.
- All tabular application surfaces share one production data-table language.
  Candidate actions are card footers on mobile; no recruiter, tenant, admin, or
  submission table may force page-level horizontal scrolling.
- AI chat uses semantic GitHub-Flavored Markdown. Typography stays compact,
  code and tables remain readable within bounded horizontal scrollers, links
  have visible keyboard focus, and remote images are never fetched implicitly.
- Candidate AI follows a calm assistant layout: a minimal thread header, an
  in-panel history side sheet, an explicit New chat action, progressive
  responses, and a rounded composer with model selection at its bottom edge.
  Do not place model controls in the top bar.
- AI composer focus uses a neutral outline border with no red/orange focus box.
  Keyboard focus remains visible on actual controls through a neutral inset
  ring. Recruiter chat stays left-anchored so the two chat surfaces cannot
  overlap.

## Public landing design contract (2026-07-28)

- Keep the public page product-led, spacious, and visually advanced while
  retaining Mutex orange as the only primary action/brand accent. Charcoal,
  white, and neutral gray remain the supporting palette.
- The landing header contains no sign-in action. `See how it works` opens
  the configured YouTube demo and `Explore the platform` remains an in-page
  product action; neither duplicates sign-in.
- Use real semantic sections for Platform, Workflow, Experiences, Trust, and
  Contact.
  Every navigation/footer link must target a shipped route or an existing
  section; never invent Pricing, Terms, Blog, certification, official social
  handles, customer statistics, or testimonial destinations.
- The Platform bento uses three equal tracks on laptop/desktop. The first and
  fourth feature cards span two tracks, producing `2+1`, `1+2`, then an equal
  `1+1+1` final row; `Tenant-aware controls` therefore sits beside analytics
  and live review instead of becoming a narrow orphan. At `1100px` and below,
  use two tracks with only the first feature spanning both; at `560px` and
  below, use one track and reset every card to a single span.
- The representative workspace may illustrate editor, terminal, AI, runtime,
  and evidence concepts, but must not masquerade as an interactive editor.
- Preserve a visible skip link, logical heading order, touch-safe controls,
  `:focus-visible` treatment, reduced-motion support, and zero document-level
  horizontal overflow down to 320 CSS pixels.
- The footer does not expose role-specific login links. It contains working
  product/contact anchors, configured X/YouTube/LinkedIn destinations, and
  invitation-only candidate guidance.
- Contact inputs use uniform outlined Material 3-inspired fields, visible
  focus, bounded lengths, accessible status feedback, a hidden honeypot, and
  a touch-safe submit control.
