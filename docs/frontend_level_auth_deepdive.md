# Frontend Authentication Deep Dive

## Supported Identities

Mutex frontend supports four product identities:

- `ADMIN`: separate platform-admin client/store/login.
- `TENANT_ADMIN`: company account created by an admin and activated through onboarding.
- `RECRUITER`: password account created by the recruiter’s tenant admin.
- `CANDIDATE`: limited project-specific identity issued only after recruiter invitation and email OTP.

There is no public learner role, self-service signup, learner password login, or public challenge catalog.

## Pages and Routes

| Route | Component | Behavior |
|---|---|---|
| `/login?role=recruiter` | `Login` | Default company-email/password recruiter login |
| `/login?role=tenant-admin` | `Login` | Direct tenant-admin company login |
| `/interview/:projectId` | `InterviewEntry` | Candidate invitation email/OTP flow |
| `/tenant-admin/onboard?token=...` | `TenantAdminOnboarding` | Token-bound initial password setup |
| `/admin/login` | `AdminLogin` | Isolated platform-admin login |

The landing page sends company users to recruiter login and tells candidates to use the link supplied by their recruiter.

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

1. `POST /api/auth/send-candidate-otp?email=...&projectId=...`
2. `POST /api/auth/login/candidate?email=...&otp=...&projectId=...`

The backend verifies active `ProjectAccess` before sending an OTP and again before issuing the candidate JWT.

### Tenant Onboarding

`POST /api/tenant-admin/public/onboard` with the onboarding token and new password.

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
- `SessionLifecycle` clears state when its stored expiry is reached, including safe scheduling for the 30-day interval.
- Successful login uses React Router history replacement. Browser Back cannot return to the completed login form; if it reaches `/` or `/login`, the active-session redirect sends the user home.
- Dashboard Mutex brand controls route directly to `/recruiter`, `/tenant-admin`, or `/admin`.

## Clients and Interceptors

`src/services/api.ts`:

- Uses `VITE_API_BASE_URL`, defaulting to `http://localhost:8080`.
- Adds the ordinary Bearer token.
- Rejects/removes the direct token mirror when the hydrated session is missing or expired.
- Clears ordinary auth and redirects after `401`.

`src/services/adminAuthService.ts`:

- Adds the isolated admin token.
- Calls `adminLogout` and redirects to `/admin/login` after `401`.
- Its hardcoded backend origin is known debt.

## Identity Types

`src/types/index.ts` defines `CandidateUser`, `RecruiterUser`, `TenantAdminUser`, and the `User` union. Admin identity remains in the admin store/service domain.

Candidate identity is synthetic and project-scoped:

- `id` and `email` use the verified candidate email.
- `role` is `CANDIDATE`.
- It does not create a reusable public learner account.

## Account Menu

Recruiter, tenant-admin, and platform-admin dashboards render `WorkspaceShell`, whose top-right initials open:

- Identity summary.
- Edit-profile action.
- Sign-out action.

Recruiters update through `/api/auth/me`; tenant admins through `/api/tenant-admin/me`; platform admins through their admin-user update endpoint. Candidate IDE does not expose a general account/profile dashboard.

## Security Rules

- Frontend route state never replaces backend authorization.
- Candidate OTP and session creation remain bound to the invited email/project pair.
- Passwords and JWTs must not enter logs, docs, analytics, URLs, or UI error messages.
- Provider credentials are unrelated to auth credentials and must remain behind secured recruiter endpoints. Recruiter-entered AI Settings drafts are project-scoped in tab-only `sessionStorage`; the ordinary `authStore` logout and invalid/expired rehydration paths clear every such draft alongside the session token.
- Onboarding-purpose tokens must never authorize tenant business APIs.
- Client persistence never extends past JWT `exp`; logout, expiry, or a backend `401` clears the applicable session.
- There is currently no refresh-token rotation or server-side logout denylist.
- WebSocket and SSE auth/ownership gaps documented in anchors require coordinated backend/frontend fixes.
