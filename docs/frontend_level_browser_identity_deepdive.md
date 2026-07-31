# Frontend Browser Identity Deep Dive

## Scope

This document owns the browser-facing Mutex identity: document title, favicon selection, touch/install icons, manifest metadata, and their relationship to the canonical product logo. Tenant organization branding never changes the browser title or favicon.

## Canonical Source and Generated Assets

- `src/assets/logo.png` is the only visual source for browser icons and visible Mutex product marks.
- `scripts/generate-favicon.mjs` derives the browser icon set without modifying the source PNG.
- `src/assets/mutex-favicon-32x32.png` is the sole active browser-tab source.
- `public/mutex-favicon-16x16.png`, `public/mutex-favicon-32x32.png`, and `public/favicon.ico` are compatibility artifacts only and must not appear as active head candidates.
- Apple touch and manifest icons are install/bookmark metadata, not browser-tab candidates.

## Static Bootstrap Contract

`index.html` provides identity before React starts:

- Title: `Mutex — Real-world coding, proven talent`.
- Application name: `Mutex`.
- Theme color: Mutex orange `#f97316`.
- Exactly one browser-tab declaration: `/src/assets/mutex-favicon-32x32.png`.
- Vite rewrites it to `/assets/mutex-favicon-32x32-*.png` in production.

Do not add a second `rel="icon"` or `rel="shortcut icon"` declaration.

## Runtime Route Normalization

`src/components/BrowserIdentity.tsx` is mounted inside `BrowserRouter`.

- It restores the canonical title.
- It removes competing runtime icon links and appends the Vite-managed generated favicon.
- Admin, recruiter, tenant-admin, candidate, and public routes use the unmodified fingerprinted asset URL.
- `/login` appends the stable `revision=2026-07-28-login` query to that same correct generated asset. This gives the login route a fresh browser-cache identity without changing its pixels or changing the already-correct admin favicon.
- The effect depends on `pathname`, so client-side navigation reapplies the correct route identity.

Do not use the full 1024×1024 product logo as the tab icon. Do not add route-specific alternate artwork.

## Change Workflow

When the canonical logo intentionally changes:

1. Confirm `src/assets/logo.png` is the approved source.
2. Run `node scripts/generate-favicon.mjs`.
3. Inspect `src/assets/mutex-favicon-32x32.png` visually.
4. Build the frontend.
5. Confirm `dist/index.html` contains exactly one fingerprinted favicon declaration.
6. Confirm source, public compatibility, and optimized 32px icon hashes match.
7. Verify `/login` uses the revisioned URL while `/admin/login` keeps the plain fingerprinted URL.
8. Update affected anchors and this deep dive.

## Verification Baseline

- `npm run lint` passes.
- `npm run build` passes.
- `git diff --check` passes.
- Source and optimized HTML contain one favicon candidate.
- The optimized JavaScript contains the login-only revision token.
- The generated source/public/optimized favicon bytes match.

Last updated: 2026-07-28
