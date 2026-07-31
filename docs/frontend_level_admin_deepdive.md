# Frontend Platform Administration Deep Dive

## Scope

The platform-admin frontend manages accounts and organizations only:

- Platform administrators.
- Tenant organizations.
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

`src/pages/admin/AdminDashboard.tsx` renders `WorkspaceShell` and three
management tabs:

On initial mount it requests platform admins, tenants, and tenant admins
concurrently with `Promise.allSettled`. Each successful list updates its own
state and each failure reports its own toast, so one failed endpoint does not
discard the other results. This preload supplies all summary cards and sidebar
badges immediately after direct entry or refresh.

### Admins

- List admin users.
- Add admin.
- Edit name/email and optionally password.
- Remove admin subject to backend policy.

### Tenants

- List/search/filter the one `tenant_settings` record for each organization.
- Create a tenant with company name, logo, and allowlisted theme.
- Edit shared organization fields while retaining the persisted logo unless a
  replacement is selected.
- Activate/deactivate the whole tenant. Activation remains unavailable until
  at least one active tenant administrator exists.

### Tenant Admins

- List organization tenant-admin accounts.
- Add a tenant admin with individual name, email, and phone, then select an
  existing tenant through the searchable company/tenant-ID dropdown.
- Edit individual identity fields without changing tenant assignment or shared
  organization settings.
- Do not show `numberOfAdmins` as a column. Keep it in the response only so the
  remove action can label and warn when the row is the tenant's only active
  administrator.
- Platform-admin, tenant, and tenant-admin tables use the shared `DataTable` with text
  search and relevant status/verification filters.
- Platform-admin account, tenant, and tenant-admin edit/create dialogs retain
  safe unfinished text, selection, theme, and existing-logo references across
  reload and reopen the active dialog. Passwords and newly selected logo
  `File` objects are never serialized, so those inputs must be entered again.
- Shared `DataTable` search and filter inputs use pathname/table-scoped reload
  drafts, including server-paginated tables.
- Use nullable `activatedAt` to keep newly created tenants labeled pending
  through password onboarding; the first successful tenant-admin login
  activates the shared tenant.
- Remove one tenant-admin account. The confirmation explicitly warns when
  removing the only administrator will also deactivate the tenant.

The dashboard contains no challenge list, publishing status, project delete modal, test management, upload, generation, or template-edit route.
It also contains no recruiter tab, recruiter statistic, recruiter form, or recruiter removal action.

## Service Contracts

`src/services/adminService.ts` owns:

- Platform-admin user CRUD under `/api/admin/auth/users`.
- Tenant list/create/update under `/api/admin/tenants`.
- Tenant-admin list/create/update and soft removal under
  `/api/admin/tenant-admins`.
- Whole-tenant activation under
  `PATCH /api/admin/tenants/{tenantId}/status`.

Project methods under `/api/admin/projects` do not exist and must not be restored unless the product direction explicitly changes.
Recruiter methods under `/api/admin/recruiters` also do not exist. Recruiter lifecycle calls belong to `tenantAdminService` under `/api/tenant-admin/recruiters`.

## Shared Account Menu

`WorkspaceShell` top-right initials open a real menu with identity summary, Edit profile, and Sign out. Admin profile edits use the admin-user update endpoint and refresh `adminAuthStore`.
The sidebar Mutex brand returns to `/admin`, while Sign out clears the isolated admin session and returns to admin login.

## Visual Contract

- Keep the Mutex charcoal sidebar, orange primary actions, light canvas, white cards/tables, and neutral borders/text.
- Admin login may retain its limited purple identity accent.
- Destructive account removal uses red only.
- Tenant status and administrator count are text-backed; state is never
  communicated by color alone. Tenant action buttons retain 44px desktop and
  48px compact touch targets.
- The isolated admin-login password visibility control is a labelled,
  keyboard-focusable 44×44px button. It must remain in normal tab order at
  desktop, tablet, and phone widths.
- Reuse `.ad-*` table/form/modal families and the shared shell.
- Do not introduce challenge-management visuals into the platform-admin dashboard.

## Security

- Frontend route protection is UX only; backend `ADMIN` authorization is authoritative.
- The platform-admin client must not call tenant-scoped recruiter APIs or reintroduce `/api/admin/recruiters`.
- Never expose password hashes or retain plaintext passwords after form submission.
- Tenant logos are backend-served organization data, not filesystem paths.
- Admin JWT state must not mix with ordinary auth state.

## Server pagination

Admin, tenant, and tenant-admin tables use backend-owned `PageResponse`
metadata through `useServerTable`; only the active tab is requested. Search,
verification/lifecycle filters, sorting, and page-size changes execute on the
server and reset to page zero. The searchable tenant selector also pages its
options and supports incremental loading instead of downloading every tenant.
