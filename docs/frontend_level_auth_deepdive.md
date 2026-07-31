# Frontend Authentication Deep Dive

## Supported Identities

Mutex frontend supports four product identities:

- `ADMIN`: separate platform-admin client/store/login.
- `TENANT_ADMIN`: company account created by an admin and activated through onboarding.
- `RECRUITER`: company account invited by the tenant admin and activated by
  choosing a password from the limited onboarding link.
- `CANDIDATE`: limited project-specific identity issued only after recruiter invitation and email OTP.

There is no public learner role, self-service signup, learner password login, or public challenge catalog.

## Pages and Routes

| Route | Component | Behavior |
|---|---|---|
| `/login?role=recruiter` on a tenant subdomain | `Login` | Default company-email/password recruiter login with resolved organization branding |
| `/login?role=tenant-admin` on a tenant subdomain | `Login` | Direct tenant-admin company login with resolved organization branding |
| `/interview/:invitationToken` | `InterviewEntry` | Opaque invitation Start test/OTP flow; no email input |
| `/tenant-admin/onboard?token=...` | `TenantAdminOnboarding` | Token-bound initial password setup |
| `/recruiter/onboard?token=...` | `TenantAdminOnboarding` | Token-bound recruiter password setup |
| `/admin/login` | `AdminLogin` | Isolated platform-admin login |

The apex landing page separates product exploration from account access and
contains no sign-in action. `See how it works` opens the configured YouTube
demo, and `Explore the platform` navigates to the real explanatory sections.
Candidates are told to use the opaque link supplied by their recruiter;
recruiter and tenant-admin account access begins on the organization's tenant
subdomain. Role-specific account entry points are intentionally absent from
public landing content. The login-page
`Need an account? Contact us` link returns to the landing contact form.
See `frontend_level_landing_deepdive.md` for the complete public-page
information, accessibility, and responsive contract.

When a valid recruiter or tenant-admin session already exists, `/` and `/login` redirect to that role’s home. A valid admin session redirects `/admin/login` to `/admin`.

## REST Contracts

### Recruiter

`POST /api/auth/login/recruiter`

```json
{ "email": "recruiter@company.example", "password": "..." }
```

### Tenant Admin

`POST /api/auth/login/tenant-admin`

```json
{ "email": "owner@company.example", "password": "..." }
```

### Candidate

1. `POST /api/auth/candidate-invitations/{invitationToken}/otp`
2. `POST /api/auth/candidate-invitations/{invitationToken}/verify?otp=...`

The backend verifies active `ProjectAccess`, project availability, and any already-started fixed interview deadline before creating/emailing an OTP and again before verifying it. HTTP `410 Gone` means the invitation is no longer usable; `InterviewEntry` replaces the OTP form with the dedicated expired-link state.

Candidate email and project are not collected on the entry page and are not included in either request. A pre-token access row must first be upgraded by the recruiter’s explicit secure-link resend; refreshing a recruiter or candidate page never sends that migration email.

Candidate JWTs carry the backend-resolved tenant/project/access scope and can
outlive one invitation-page visit within their limited lifetime. After
successful token/OTP verification, `authStore` records the backend-returned
`candidateProjectId` only as a same-page setup-retry hint; the raw invitation
token is not persisted there. Workspace entry uses idempotent
`POST /api/candidate/projects` as the create/resume authority, and live access
records remain authoritative. `CANDIDATE_VERIFICATION_REQUIRED` clears stale
auth and returns to Start test.

### Account Onboarding

`POST /api/tenant-admin/public/onboard` with the onboarding token and new
password. The signed subject/email resolves either the pending tenant admin or
pending recruiter. The browser never submits a tenant ID, recruiter ID, or a
temporary password chosen by an administrator.

### Platform Admin

`POST /api/admin/auth/login` through the isolated admin client.

## Stores

### Ordinary auth

`src/store/authStore.ts` persists:

- `user`
- `token`
- `expiresAt`
- `isAuthenticated`

The persisted key is `mutex-auth`; the token is also mirrored to `mutex_token` for the main REST/real-time consumers.

Recruiter and tenant-admin state uses the lesser of the signed JWT expiry and a 30-day client TTL. Candidate state uses the lesser of JWT expiry and 24 hours, while project/session APIs enforce the assessment’s fixed deadline separately. Legacy persisted state without `expiresAt` is migrated from JWT `exp`; expired state is removed.

### Platform admin auth

`src/store/adminAuthStore.ts` persists admin identity/token/expiry independently under `mutex-admin-auth`, capped by the JWT and 30-day client TTL. Ordinary logout must not erase admin state, and admin logout must not mutate the ordinary store.

## Route and History Behavior

- `AccountProtectedRoute` requires the exact ordinary role for recruiter, tenant-admin, and candidate-workspace routes.
- `AdminProtectedRoute` requires an active isolated admin session.
- `AccountPublicOnlyRoute` prevents a valid recruiter/tenant session from seeing the welcome or login page.
- `AdminPublicOnlyRoute` prevents a valid admin session from seeing admin login.
- `SessionLifecycle` clears state when its stored expiry is reached, including safe scheduling for the 30-day interval. It also calls authenticated `GET /api/auth/session` on initial mount, every 20 seconds, and when the tab regains focus so an otherwise-idle page observes authoritative tenant deactivation.
- Successful login uses React Router history replacement. Browser Back cannot return to the completed login form; if it reaches `/` or `/login`, the active-session redirect sends the user home.
- Dashboard Mutex brand controls route directly to `/recruiter`, `/tenant-admin`, or `/admin`.

## Clients and Interceptors

`src/services/api.ts`:

- Uses the normalized `API_BASE_URL` exported by
  `src/services/apiConfig.ts`. The shared deployment configuration derives it
  from `VITE_ROOT_DOMAIN`, accepts `VITE_API_BASE_URL` only as an optional
  non-standard-layout override, and defaults local development to
  `http://localhost:8080`.
- Adds the ordinary Bearer token.
- Rejects/removes the direct token mirror when the hydrated session is missing or expired.
- Handles HTTP `403` code `TENANT_INACTIVE` before generic authentication
  handling: it clears ordinary auth and project-scoped AI drafts once, stores
  only safe display copy for the next navigation, and hard-redirects to
  `/access-unavailable`.
- Clears ordinary auth and redirects after `401`.

The candidate AI stream uses native Fetch rather than Axios. Its error decoder
recognizes the same `TENANT_INACTIVE` envelope and calls the shared forced
logout path before returning the stream error.

`src/services/adminAuthService.ts`:

- Adds the isolated admin token.
- Calls `adminLogout` and redirects to `/admin/login` after `401`.
- Uses the same centralized API origin as ordinary, candidate, Fetch, and
  WebSocket consumers.

Direct service-level localhost fallbacks are prohibited because they silently
split production traffic across different origins.

## Identity Types

`src/types/index.ts` defines `CandidateUser`, `RecruiterUser`, `TenantAdminUser`, and the `User` union. Admin identity remains in the admin store/service domain.

Persisted admin, tenant-admin, and recruiter response contracts carry both
`emailVerified` and `phoneVerified`. These map to the backend's canonical
Mongo verification fields and are status metadata, not client-controlled
authorization inputs. Candidate identity has email OTP state but no reusable
user collection or phone-verification field.

Candidate identity is synthetic and project-scoped:

- `id` and `email` use the verified candidate email.
- `role` is `CANDIDATE`.
- The backend token is invitation scoped with tenant/project/access claims;
  legacy unscoped candidate JWTs require fresh token-scoped OTP verification.
- It does not create a reusable public learner account.

## Account Menu

Recruiter, tenant-admin, and platform-admin dashboards render `WorkspaceShell`, whose top-right initials open:

- Identity summary.
- Edit-profile action.
- Sign-out action.

Recruiters update through `/api/auth/me`; tenant admins through
`/api/tenant-admin/me`; platform admins through their admin-user update
endpoint. Tenant-admin/recruiter login responses carry the persisted
`tenantId`, while the tenant profile endpoint composes the individual account
with its shared organization settings. Candidate IDE does not expose a general
account/profile dashboard.

## Responsive Authentication Contract

- Desktop tenant login uses the split story/form layout. At 768px and below,
  the story panel is hidden and `.login-mobile-brand` repeats the resolved
  organization logo and company name inside the form column.
- Login inputs are at least 48px high. Password eye controls, forgot/contact
  links, and the mobile organization control retain accessible names, visible
  keyboard focus, and at least 44×44px touch targets.
- Recruiter, tenant-admin, and platform-admin password visibility controls are
  ordinary focusable buttons; they must not use negative tab order.
- The public/auth route audit covers 320, 375, 768, and 1440 CSS pixels with no
  document-level horizontal overflow or visible sub-40px interaction target.

## Security Rules

- Frontend route state never replaces backend authorization.
- Candidate OTP and session creation remain bound to the invited email/project pair.
- Passwords and JWTs must not enter logs, docs, analytics, URLs, or UI error messages.
- Provider credentials are unrelated to auth credentials and must remain behind secured recruiter endpoints. Recruiter-entered AI Settings drafts are project-scoped in tab-only `sessionStorage`; the ordinary `authStore` logout and invalid/expired rehydration paths clear every such draft alongside the session token.
- Onboarding-purpose tokens must never authorize tenant business APIs.
- Client persistence never extends past JWT `exp`; logout, expiry, or a backend `401` clears the applicable session.
- Tenant deactivation is an authoritative global logout for tenant admins,
  recruiters, and candidates. REST uses stable `TENANT_INACTIVE`; terminal and
  screen WebSockets use close code `4008`. Both paths converge on the dedicated
  contact-administrator page and do not reconnect.
- There is currently no refresh-token rotation or server-side logout denylist.
- WebSocket and SSE auth/ownership gaps documented in anchors require coordinated backend/frontend fixes.
