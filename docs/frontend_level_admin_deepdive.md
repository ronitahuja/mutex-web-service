# Frontend Platform Administration Deep Dive

## Scope

The platform-admin frontend manages accounts and organizations only:

- Platform administrators.
- Tenant administrators.

Platform admins do not create or publish coding challenges. Recruiter-owned projects remain under recruiter dashboard/settings. There is no platform template editor or public challenge tab.

Recruiter management is also outside platform-admin scope. Tenant administrators onboard and manage recruiters within their own organization; recruiters invite candidates to their owned projects.

## Routes and Auth

| Route | Component | Protection |
|---|---|---|
| `/admin/login` | `AdminLogin` | Public login |
| `/admin` | `AdminDashboard` | `AdminProtectedRoute` and backend `ADMIN` policy |

Admin state is separate from recruiter/tenant/candidate auth:

- Store: `adminAuthStore`.
- REST client: `adminAuthService`.
- Persisted key: `mutex-admin-auth`.
- Session fields include `expiresAt`; active admin sessions are bounded by the 30-day JWT/client TTL.
- `/admin/login` redirects to `/admin` while that saved session remains valid.

## Dashboard

`src/pages/admin/AdminDashboard.tsx` renders `WorkspaceShell` and two account-management tabs:

On initial mount it requests both lists concurrently with `Promise.allSettled`. Each successful list updates its own state and each failure reports its own toast, so one failed endpoint does not discard the other result. This preload supplies both summary cards and sidebar badges immediately after direct entry or refresh; selecting a tab changes the visible table but is no longer required to obtain that tab's count.

### Admins

- List admin users.
- Add admin.
- Edit name/email and optionally password.
- Remove admin subject to backend policy.

### Tenant Admins

- List organization tenant admins.
- Add tenant admin with email, phone, company name, and logo.
- Edit tenant email/phone/company and optionally replace logo.

The dashboard contains no challenge list, publishing status, project delete modal, test management, upload, generation, or template-edit route.
It also contains no recruiter tab, recruiter statistic, recruiter form, or recruiter removal action.

## Service Contracts

`src/services/adminService.ts` owns:

- Platform-admin user CRUD under `/api/admin/auth/users`.
- Tenant-admin list/create/update under `/api/admin/tenant-admins`.

Project methods under `/api/admin/projects` do not exist and must not be restored unless the product direction explicitly changes.
Recruiter methods under `/api/admin/recruiters` also do not exist. Recruiter lifecycle calls belong to `tenantAdminService` under `/api/tenant-admin/recruiters`.

## Shared Account Menu

`WorkspaceShell` top-right initials open a real menu with identity summary, Edit profile, and Sign out. Admin profile edits use the admin-user update endpoint and refresh `adminAuthStore`.
The sidebar Mutex brand returns to `/admin`, while Sign out clears the isolated admin session and returns to admin login.

## Visual Contract

- Keep the Mutex charcoal sidebar, orange primary actions, light canvas, white cards/tables, and neutral borders/text.
- Admin login may retain its limited purple identity accent.
- Destructive account removal uses red only.
- Reuse `.ad-*` table/form/modal families and the shared shell.
- Do not introduce challenge-management visuals into the platform-admin dashboard.

## Security

- Frontend route protection is UX only; backend `ADMIN` authorization is authoritative.
- The platform-admin client must not call tenant-scoped recruiter APIs or reintroduce `/api/admin/recruiters`.
- Never expose password hashes or retain plaintext passwords after form submission.
- Tenant logos are backend-served organization data, not filesystem paths.
- Admin JWT state must not mix with ordinary auth state.
