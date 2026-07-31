# Frontend Landing Page Deep Dive

## Purpose

`/` is the public product explanation and contact surface for Mutex. It
must explain the current invite-only technical interview workflow without
inventing public signup, pricing, customer statistics, certifications, or
legal pages that the product does not provide.

The page has two distinct primary journeys:

- `See how it works`, `Watch the product demo`, and `Watch the workflow` open
  the configured YouTube demo in a new tab.
- `Explore the platform` and the section navigation move through the public
  explanation, while `Contact us` reaches the real contact form.

Candidates do not sign up from the landing page. They enter through the opaque
invitation link delivered by a recruiter. The public page deliberately does
not advertise or link to any account sign-in. Recruiters and tenant admins
enter through their organization's `<subdomain>.<root-domain>` frontend.

## Information Architecture

`src/pages/auth/LandingPage.tsx` renders one semantic page:

1. A keyboard skip link and sticky header with real in-page navigation.
2. A product-led hero with a representative coding-workspace visual.
3. A compact capability strip.
4. A platform section covering workspace, AI, review evidence, runtime
   preparation, tenant branding, and invitation control.
5. A four-step challenge-to-candidate workflow.
6. Separate hiring-team and candidate experience summaries, including
   AI-use analytics and evidence.
7. A transparent trust section describing current safeguards without making
   certification or absolute-security claims.
8. A demo/contact call to action.
9. A validated contact form with success/error feedback.
10. A footer with product anchors, configured social destinations, and
    invitation guidance.

Every hash link targets an element that exists on the page. Social and demo
URLs come from deployment configuration; the repository never invents an
official Mutex account or video identifier.

## Product Claims

Landing copy must remain aligned with implemented behavior:

- Recruiters create server-owned challenge drafts, upload starter code,
  configure tests and AI, and complete final Save before sharing.
- Background setup includes the MongoDB code index and the prepared Docker
  runtime. A challenge is not shareable until the backend readiness gates pass.
- Each candidate works in a deadline-bound workspace with editor, terminal,
  preview, tests, AI assistance, recruiter chat, and screen sharing.
- Candidate entry uses a unique invitation, Start test, and email OTP. The
  browser does not ask the candidate to type their email.
- Recruiters can review live or completed evidence and handle gated terminal
  command requests.
- Landing copy positions AI use as an evaluation signal: hiring teams assess
  how candidates ask, verify, and convert assistance into tested results.
- Tenant branding is resolved by the backend and applied to authenticated
  recruiter, tenant-admin, and candidate surfaces.
- The apex host renders public marketing. A recognized tenant subdomain sends
  `/` to `/login`; the apex `/login` returns to public marketing.

Do not advertise public candidate discovery, generic practice accounts,
automatic plagiarism detection, guaranteed isolation, formal compliance, or
features that remain future scope.

## Visual Contract

The landing page uses the established Mutex orange, charcoal, white, and gray
palette through scoped `.landing-next*` classes in `src/components.css`.
Material 3 principles guide semantic color roles, responsive containers,
restrained elevation, large touch targets, and visible keyboard focus without
changing the product brand.

The hero visual is built with HTML and CSS rather than a screenshot, so it
remains sharp, accessible, theme-consistent, and responsive. It is
representative product communication, not an interactive editor.

The seven Platform cards have an explicit anti-orphan layout contract:

- above 1100px, the grid has three equal tracks; `Real codebase challenges`
  and `AI on your terms` span two tracks, yielding `2+1`, `1+2`, and an equal
  `1+1+1` final row for analytics, live/recorded review, and Tenant-aware
  controls;
- at 1100px and below, the grid has two tracks, only the first card spans both,
  and every remaining card forms a balanced pair;
- at 560px and below, the grid has one track and every card resets to one span.

This keeps the two intentional feature cards visually prominent on laptops
without leaving Tenant-aware controls narrow and alone on the last row.

At tablet and phone widths:

- navigation and the demo action collapse without overflowing;
- hero, feature, workflow, role, and trust grids stack;
- call-to-action groups wrap or become full width;
- the product visual preserves readable code and terminal content inside its
  own bounded surface;
- footer columns stack without document-level horizontal scrolling;
- contact fields stack to one column and preserve touch-safe controls.

## Accessibility

- The page has one `main`, semantic `header`, `nav`, `section`, and `footer`
  regions.
- The skip link becomes visible on focus.
- Navigation and calls to action are links when they navigate.
- Touch targets are at least 42–44 pixels high, with larger primary controls.
- `:focus-visible` states remain visible.
- Decorative status dots and visual ornaments are hidden from assistive
  technology where appropriate.
- Heading order and link labels describe their destination without requiring
  surrounding visual context.
- Reduced-motion preferences disable non-essential smooth behavior.

## Runtime Configuration

All REST, Fetch, and WebSocket consumers derive their origin from
`src/services/apiConfig.ts`:

- `VITE_ROOT_DOMAIN` is the standard single source for the public API and
  tenant hosts.
- `VITE_API_BASE_URL` is an optional non-standard-layout override and is
  trimmed and normalized once.
- local development defaults to `http://localhost:8080`;
- WebSocket consumers derive `ws://` or `wss://` from the same value.
- `VITE_TENANT_ROOT_DOMAINS` is an optional override; otherwise the frontend
  derives `<root-domain>,localhost` from `VITE_ROOT_DOMAIN`.
- `a.localhost:5173` is the local Tenant A shape.

Standard production builds must set `VITE_ROOT_DOMAIN`; the public TLS backend
and tenant roots are derived from it. Individual services must not add their
own localhost fallback or hardcoded production URL.

Public destinations are configured in `.env.example`:

- `VITE_DEMO_VIDEO_URL` must be an HTTPS `youtube.com` or `youtu.be` URL.
- `VITE_SOCIAL_X_URL`, `VITE_SOCIAL_YOUTUBE_URL`, and
  `VITE_SOCIAL_LINKEDIN_URL` accept only the corresponding HTTPS host.
- Invalid or missing values fall back to the platform home page, never to a
  fabricated Mutex handle.

The contact form sends `POST /api/public/contact` through a dedicated
unauthenticated client. It collects name, work email, company, and a bounded
message; a hidden honeypot field assists server-side abuse filtering. It does
not store contact content in browser storage.

Name, work email, company, and message are all visibly marked with a
theme-colored `*`, use native `required` plus `aria-required`, and carry the
same maximum lengths enforced independently by the Java request contract.

## Validation

The durable landing-page gate is:

```bash
npm run lint
npm run build
```

Also inspect the production preview at 320, 375, 768, and 1440 CSS pixels,
confirm zero document overflow, verify every hash target exists, and exercise
the demo/contact/social destinations. At 1024 and 1366 pixels, inspect the
Platform card placement specifically against the two- and three-track contract
above.

Last updated: 2026-07-31

The 2026-07-31 device pass also raised direct landing navigation, footer, and
social interactions to the 44px touch floor. Browser geometry inspection found
no visible sub-40px target or document overflow on the audited public/auth
routes.

The 2026-07-28 security pass upgraded the current production tree to patched
Axios/form-data and Monaco/DOMPurify releases and upgraded Vite/PostCSS plus
their affected transitive utility. `npm audit --omit=dev` retains only the
React Router server/RSC-action advisory. This frontend uses `BrowserRouter` as
a client-only Vite SPA and has no RSC/framework action route; 7.18.1 was the
latest available release. Keep monitoring rather than downgrading into older
open-redirect, XSS, constructor-injection, and route-matching advisories.
