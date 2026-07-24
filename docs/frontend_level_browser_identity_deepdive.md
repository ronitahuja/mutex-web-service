# Frontend Browser Identity Deep Dive

## Scope

This document owns the browser-facing Mutex identity: document title, favicon selection, touch/install icons, manifest metadata, and their relationship to the canonical product logo. It does not define in-page logo geometry; those rules remain in `anchor.md/Design.md` and `BrandLogo.tsx`.

## Canonical Source

- `src/assets/logo.png` is the only visual source for browser icons and visible Mutex product marks.
- `scripts/generate-favicon.mjs` derives the public icon set without modifying the source PNG.
- No SVG, emoji, Lucide icon, initials tile, or alternate image may replace the canonical mark.

Generated assets:

| File | Purpose |
|---|---|
| `public/mutex-favicon-32x32.png` | Sole active browser-tab favicon |
| `public/mutex-favicon-16x16.png` | Generated compatibility artifact; not an active head candidate |
| `public/favicon.ico` | Generated compatibility artifact; not an active head candidate |
| `public/apple-touch-icon.png` | Apple touch icon |
| `public/icon-192x192.png` | Installed-app manifest icon |
| `public/icon-512x512.png` | Installed-app manifest icon |
| `public/site.webmanifest` | Installed application metadata |

## Static Bootstrap Contract

`index.html` provides the identity before React boots:

- Title: `Mutex — Real-world coding, proven talent`.
- Application name: `Mutex`.
- Theme color: Mutex orange `#f97316`.
- Exactly one browser-tab icon declaration: the versioned 32×32 Mutex PNG.
- Apple touch icon and web manifest declarations remain separate because they are not competing tab favicons.

Do not add a second `rel="icon"` or `rel="shortcut icon"` declaration. Multiple valid candidates allowed browser tabs/routes to retain different cached choices even though the underlying files were generated from the same logo.

## Runtime Identity Enforcement

`src/components/BrowserIdentity.tsx` is mounted directly inside `BrowserRouter` in `App.tsx`.

Once when the application document mounts it:

1. Restores the canonical descriptive document title.
2. Removes existing runtime `icon` and `shortcut icon` links.
3. Appends one versioned 32×32 Mutex PNG favicon using the exact same URL as `index.html`.

Never append route names to the favicon query string. The former `-admin`, `-recruiter`, and other route suffixes created separate browser cache identities for the same image and allowed admin and recruiter tabs to retain different visible icons. All routes and tabs must use the identical `/mutex-favicon-32x32.png?v=mutex-logo-20260724-3` URL.

React `StrictMode` may run the effect twice during development. The effect is idempotent because it removes prior icon candidates before appending the single canonical link.

## Cache-Version Policy

`FAVICON_VERSION` in `BrowserIdentity.tsx` must match the version token used by the static favicon link in `index.html`.

Increment the token only when:

- The canonical generated favicon changes.
- A verified browser cache issue requires a deliberate new URL.
- The static and runtime values are changed together.

Do not rotate the value on unrelated builds. Do not add route names, timestamps, full pathnames, query strings, or user/session data to the shared favicon URL.

## Change Workflow

When the canonical logo intentionally changes:

1. Confirm `src/assets/logo.png` is the approved source.
2. Run `node scripts/generate-favicon.mjs`.
3. Inspect the 32px output visually.
4. Update the shared static/runtime favicon version if a cache refresh is required.
5. Build the frontend.
6. Confirm `public/mutex-favicon-32x32.png` and `dist/mutex-favicon-32x32.png` have identical hashes.
7. Inspect optimized output for exactly one static tab-icon declaration and the runtime synchronizer.
8. Update affected anchors and this deep dive.
9. Obtain target-browser confirmation before claiming the visible favicon is resolved.

## Verification Baseline

For the route-consistency fix:

- `npm run build` passes.
- Focused ESLint for `App.tsx` and `BrowserIdentity.tsx` passes.
- `git diff --check` passes.
- Optimized `dist/index.html` contains one versioned 32px favicon.
- Optimized JavaScript contains the one-time shared-URL synchronizer and no route-group favicon suffix logic.
- Public and optimized 32px favicon hashes are identical.

The browser’s displayed icon is browser-managed state. Code/build verification proves the served contract; user confirmation proves the visible target-browser result.
