# Frontend Development Rules

> **Mandatory:** These rules apply to every frontend task. User instructions define desired scope; these rules preserve established architecture, design, security, and handoff quality. If a rule must change, update this file deliberately and explain why.

## 1. Session Startup and Scope

- Read all files under `anchor.md/` before acting.
- Read sibling backend anchors for API/runtime/full-stack tasks.
- Inspect `git status` before editing; preserve unrelated/user-owned changes.
- Make the smallest coherent change that completes the request.
- Do not turn an arrangement request into a visual redesign.
- Do not implement planned roadmap items without a user request.
- Do not create fake actions/routes/APIs to make UI appear complete.

## 2. Approved Technology

- React, React DOM, TypeScript, Vite.
- React Router DOM.
- TanStack React Query.
- Zustand.
- Axios.
- Tailwind CSS/PostCSS/Autoprefixer.
- Monaco Editor.
- xterm and existing addons.
- Lucide React.
- React Hot Toast.
- React Markdown.
- JSZip/date-fns/jsonwebtoken only where current code requires them.
- Browser WebSocket/WebRTC/EventSource/Fetch APIs.

- Do not add shadcn, MUI, Ant Design, another state manager, CSS-in-JS system, component framework, or new dependency without explicit approval and justification.

## 3. Repository and File Organization

- Pages stay grouped by role/domain under `src/pages`.
- Shared reusable components belong under `src/components`; primitive controls under `src/components/ui`.
- API calls belong in `src/services`, never directly in page components except existing real-time/manual-fetch debt being deliberately refactored.
- Shared client state belongs in Zustand only when cross-component/persistent ownership is justified.
- Server state belongs in React Query where practical.
- Types belong in `src/types` or next to a tightly scoped service/component when not globally shared.
- Reusable visual patterns belong in `components.css`; avoid adding more inline styles.

## 4. TypeScript and React

- Functional components only.
- Define typed props/interfaces.
- Avoid new `any`; use unknown plus narrowing or exact response types.
- Do not suppress compiler/lint errors without a documented reason.
- Keep hook dependencies correct; do not rely on stale closures.
- Cleanup event listeners, timers, EventSource, WebSocket, WebRTC, MediaRecorder, terminal, Fetch abort controllers, and subscriptions.
- Avoid state duplication and derived-state drift.
- Keep large features decomposed when touching them substantially, but do not refactor unrelated code.

## 5. Routing and Navigation

- Register routes in `App.tsx` before linking/navigating to them.
- Use `ProtectedRoute`/`AdminProtectedRoute` for protected UX, while preserving backend authorization.
- Enforce role-aware redirection for wrong-role sessions.
- Unknown paths redirect safely.
- No dead menu items or placeholder destinations.
- Preserve specialized full-screen layouts for IDE/settings/editor pages unless explicitly redesigned.

## 6. Authentication and Client Security

- Ordinary JWT state uses `authStore`; admin JWT state uses `adminAuthStore`.
- Never mix admin and ordinary tokens.
- Main API calls use shared `api.ts`; admin calls use admin client until an intentional consolidation.
- Never log/render tokens, passwords, OTPs, API keys, secrets, or `.env` values.
- Do not store additional sensitive data in localStorage.
- On logout/401, clear the correct store/direct token key and redirect correctly.
- Frontend guards are not security boundaries; backend must enforce role and ownership.
- Email/password updates require a verified security flow; current profile dialog is name-only.

## 7. API Contract Rules

- Before changing a service, inspect matching backend controller, method, DTO, security matcher, response envelope, and ownership logic.
- Match HTTP method, exact path, path/query parameter names, JSON/form-data shape, content type, and wrapped/raw response.
- Use the shared Axios origin (`VITE_API_BASE_URL` fallback) for new ordinary REST calls.
- Do not copy the hardcoded admin origin; fix it only as a coordinated task.
- Use `encodeURIComponent` for user-controlled path/query values such as email/file path.
- Keep upload endpoints as FormData with correct field names.
- Do not hallucinate endpoints. Known service drift must be fixed across both repositories.
- Errors shown to users must be actionable and must not expose internal stack/infrastructure details.

## 8. Server State and Mutations

- Use stable React Query keys.
- Invalidate/refetch relevant queries after mutation.
- Disable repeated submission while mutation is active.
- Prefer optimistic updates only when rollback behavior is defined.
- Maintain explicit loading, empty, error, success, and stale/reconnect states.
- Avoid swallowing errors into empty arrays unless the UX deliberately distinguishes unavailable from truly empty.

## 9. Visual Design (Non-Negotiable)

- Read and follow `Design.md` completely.
- Mutex orange is the only primary brand/action color.
- Dashboard sidebar remains charcoal; canvas remains light; cards/menus/dialogs remain white with gray borders.
- IDE remains its separate VS Code-like dark workspace.
- Primary buttons stay orange. Red=destructive/error, green=success, amber=warning.
- Use Lucide icons.
- Preserve existing typography, spacing, radii, borders, shadows, and motion.
- Arrangement-only changes preserve theme and page behavior.
- `src/assets/logo.png` is the canonical Mutex product mark; render it through `BrandLogo.tsx` in React brand locations.
- Keep document title `Mutex — Real-world coding, proven talent`, installed/application name `Mutex`, and browser theme color on Mutex orange.
- Generate favicon/shortcut/Apple touch/manifest icons only from `src/assets/logo.png` via `scripts/generate-favicon.mjs`; do not substitute another icon format or visual source merely to work around browser caching.
- Preserve lowercase visible `mutex` wordmark and title-case browser/product metadata.
- Do not replace the product mark with Lucide `Code2`; reserve that icon for coding/project feature semantics.
- Do not distort, recolor, redraw, stretch, or layer another symbol over the supplied logo.
- Keep a white background on `.mutex-brand-logo` and all product-mark wrappers; never use an orange gradient behind the transparent PNG.
- When the canonical logo intentionally changes, regenerate the complete public icon set and verify public/build/live bytes. Change icon filenames or an explicit version only when a deliberate cache transition is required.
- A stale browser favicon does not prove the served asset is wrong. Inspect the target browser cache/network/application state before modifying the canonical logo chain, and never claim visual resolution without target-browser confirmation.
- Delete legacy/static assets only when cleanup is explicitly in scope, repository-wide reference search proves they are unused, and the production build passes. Do not restore the removed Vite favicon/starter/debug assets without a verified product requirement.
- Do not copy Centralis or any reference site's visual identity.
- Dark mode/theming requires an explicit product task.

## 10. Workspace Shell Rules

- Standard authenticated dashboards reuse `WorkspaceShell`.
- Sidebar order: brand → navigation → profile.
- Never add a duplicate role/workspace card under the logo.
- Put role/page context in top-bar eyebrow/title.
- Put page primary action in `topbarActions`.
- Keep top-right account trigger working for every role.
- Edit profile calls real API; sign out calls real role logout.
- Preserve 980px drawer and 640px compact behavior unless explicitly redesigned and verified across all callers.

## 11. Accessibility and Interaction

- Use semantic button/link/form elements.
- Provide `aria-label`/title for icon-only controls.
- Keep visible keyboard focus.
- Menus expose expanded/menu semantics and close on Escape/outside click.
- Dialogs expose dialog semantics, labelled title, modal state, Escape/backdrop safety.
- Do not use color alone for state.
- Loading/disabled controls must be perceivable and non-interactive.
- Preserve core actions on mobile.

## 12. Forms and Validation

- Validate required fields before request.
- Mirror backend validation without pretending client validation is authoritative.
- Trim user-facing names/text where backend does.
- Show field/global errors with existing patterns.
- Preserve password manager/autocomplete semantics.
- Require confirmation for destructive operations proportional to impact.
- File inputs restrict accepted type where known and backend still validates.

## 13. Real-Time and Media

- Derive backend origin consistently; use `ws`/`wss` according to page protocol.
- Do not open duplicate WebSocket/EventSource connections through unstable effects.
- Cleanup connections and reconnect timers.
- Avoid unbounded reconnect loops without user-visible state/backoff consideration.
- WebRTC/media capture requires clear permission/failure handling.
- Stop media tracks/recorders on cleanup.
- Never assume WebSocket query token is authenticated without verifying backend handler/security.
- Never assume the Axios Bearer interceptor applies to native `EventSource`; it does not. Protected SSE needs an explicitly coordinated cookie, short-lived stream ticket, or Fetch-stream transport.
- Treat terminal, screen-sharing, notification, and preview identifiers as routing data only; the backend must authenticate and authorize the exact project/session.

## 14. Error, Logging, and Privacy

- Use toast for transient user feedback and inline errors for form/dialog-specific failure.
- Do not show raw stack traces or internal exception text unless sanitized.
- Avoid production `console.log`; existing diagnostics are debt.
- Never include real emails, recordings, tokens, credentials, or secret config in docs/tests/screenshots.

## 15. Performance

- Avoid unnecessary rerenders, repeated network calls, large synchronous work on render, and duplicate polling.
- Prefer route/component lazy loading for dedicated optimization work.
- Preserve editor/terminal responsiveness.
- Clean up object URLs/media resources.
- Bundle size advisory must be reported until resolved.

## 16. Verification

- Run focused checks during implementation.
- Run `npm run build` for cross-cutting TypeScript/UI/service/config changes.
- Run focused ESLint for changed files; run full lint when addressing lint baseline.
- Add/run tests when a test system exists or a task introduces one.
- For backend-connected changes, verify matching backend compile/tests/endpoints.
- Never copy backend Atlas/Aiven credentials, Redis URIs, Kafka passwords, `KAFKA_CA_CERT_BASE64`, or launcher-generated CA files into frontend source, environment, public assets, logs, anchors, or build output.
- Run `git diff --check` before commit.
- Never claim tests/lint passed if they did not.

## 17. Git and Documentation

- Preserve unrelated changes.
- Do not use destructive Git commands without explicit request.
- Keep commits service-specific and descriptive.
- Update affected anchors after every task.
- Memory must state current progress, next priorities, known issues, and verification.
- Architecture must match actual code paths/routes/contracts.
- Design must match actual visual implementation and intent.
- PRD/Phases must distinguish implemented from planned.
- Never put secrets or personal data in anchors/commits.

## 18. Absolute Prohibitions

- No fake APIs/routes/actions.
- No unapproved dependencies.
- No arbitrary theme/color changes.
- No primary button color other than orange.
- No copying another product's visual identity.
- No token/credential exposure.
- No frontend ownership of backend infrastructure.
- No silent port changes.
- No unrelated process termination.
- No declaration of completion without proportional verification.

## Last Updated

2026-07-19
