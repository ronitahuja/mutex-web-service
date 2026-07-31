# UI-Level Module Deep Dive: tenant-admin

The **Tenant Admin** module provides organizational administrators the controls to manage their company profiles, company logo branding, and recruiter teams. It operates using standard API wrappers and hooks into the unified authentication store.

Recruiter accounts are loaded through backend `PageResponse` metadata.
Search, email-verification filtering, sorting, page size, and navigation are
server-controlled through the shared `DataTable`/`useServerTable` contract;
the dashboard never downloads the whole tenant recruiter directory.

---

## 1. Directory Structure & File Map

The frontend files for the Tenant Admin module are mapped below:

```
frontend/
└── src/
    ├── pages/
    │   └── tenant-admin/
    │       ├── TenantAdminDashboard.tsx   # Workplace layout for managing recruiters and company profile
    │       └── TenantAdminOnboarding.tsx  # Shared tenant-admin/recruiter activation form
    └── services/
        └── tenantAdminService.ts          # API Client wrapper for tenant admin endpoints
```

---

## 2. API Integration Points & Services

All communications with the backend are handled through the `tenantAdminService` wrapper:

### Page: `TenantAdminDashboard`
- **Sequence:** 1
  - **Call:** `GET /api/tenant-admin/me`
  - **Request:** None (Implicit Bearer Token authorization header)
  - **Response:**
    ```json
    {
      "id": "string (UUID)",
      "tenantId": "string (shared organization UUID)",
      "name": "string (tenant administrator display name)",
      "email": "string",
      "phone": "string",
      "companyName": "string",
      "companyLogoKey": "string (path key to logo)",
      "themeColor": "string (allowlisted tenant accent hex)",
      "numberOfAdmins": "number (active tenant administrators)",
      "tenantActive": "boolean (shared tenant access state)",
      "activatedAt": "nullable ISO timestamp (distinguishes pending from explicitly inactive)",
      "emailVerified": "boolean",
      "phoneVerified": "boolean",
      "createdBy": "string (creator account id or SYSTEM)",
      "createdAt": "string (ISO8601)",
      "updatedAt": "string (ISO8601)"
    }
    ```
- **Sequence:** 2
  - **Call:** `GET /api/tenant-admin/recruiters`
  - **Request:** None (Implicit Bearer Token authorization header)
  - **Response:**
    ```json
    [
      {
        "id": "string (UUID)",
        "tenantId": "string (shared organization UUID)",
        "name": "string",
        "companyEmail": "string",
        "createdBy": "string (tenant administrator id or SYSTEM)",
        "companyWebsite": "string (optional)",
        "emailVerified": "boolean",
        "phoneVerified": "boolean",
        "createdAt": "string (ISO8601)",
        "updatedAt": "string (ISO8601)"
      }
    ]
    ```
- **Sequence:** 3
  - **Call:** `POST /api/tenant-admin/recruiters`
  - **Request:**
    ```json
    {
      "name": "string",
      "companyEmail": "string"
    }
    ```
  - **Behavior:** Creates a pending, unverified recruiter and sends a limited
    onboarding link. The tenant admin never chooses or handles a temporary
    password.
  - **Response:**
    ```json
    {
      "id": "string (UUID)",
      "tenantId": "string (shared organization UUID)",
      "name": "string",
      "companyEmail": "string",
      "createdBy": "string (tenant administrator id or SYSTEM)",
      "companyWebsite": "string (optional)",
      "emailVerified": "boolean",
      "phoneVerified": "boolean",
      "createdAt": "string (ISO8601)",
      "updatedAt": "string (ISO8601)"
    }
    ```
- **Sequence:** 4
  - **Call:** `PUT /api/tenant-admin/branding`
  - **Request:** Multipart `companyName`, allowlisted `themeColor`, and an
    optional replacement `file`. A stored logo satisfies the requirement when
    no replacement is supplied.
  - **Response:** Updated sanitized tenant profile.
- **Sequence:** 5
  - **Call:** `PUT /api/tenant-admin/me`
  - **Request:** `{ "name": "updated personal display name" }`
  - **Behavior:** Updates only the authenticated tenant-admin account name.
    It does not modify company name, logo, theme, tenant ID, or another admin.
  - **Response:** Updated sanitized tenant profile with shared settings
    resolved by the account's persisted `tenantId`.
- **Sequence:** 6
  - **Call:** `DELETE /api/tenant-admin/recruiters/{id}`
  - **Request:** URL Path parameter `id` (string)
  - **Response:** Empty success payload (void)

### Page: `TenantAdminOnboarding`
- **Sequence:** 1
  - **Call:** `POST /api/tenant-admin/public/onboard`
  - **Request:**
    ```json
    {
      "token": "string (onboarding token from email link)",
      "password": "string"
    }
    ```
  - **Response:**
    ```json
    {
      "status": "string (e.g. ok)",
      "message": "string (Password set successfully. You can now login.)"
    }
    ```
  - **Behavior:** The same password-activation API serves both
    `/tenant-admin/onboard` and `/recruiter/onboard`; the page route selects
    account-specific copy and the correct login destination.

---

## 3. UI Component Breakdown

### `TenantAdminDashboard`
The control panel interface mapping recruiters and company information.
*   **Header Nav:** Passes the company name, a validated logo URL, and the allowlisted `themeColor` into `WorkspaceShell`. The logo resolves through `/api/public/logos/{filename}`; a missing or failed image falls back to the canonical Mutex mark while the company name remains visible. The top-right account trigger shows the individual tenant administrator's display name on desktop and retains the compact initials treatment on small screens.
*   **Edit Profile:** The account menu edits only the current tenant
    administrator's personal name through `/api/tenant-admin/me`. Multiple
    admins in one tenant retain independent names.
*   **Tenant Settings:** A dedicated sidebar item and the account menu both open the shared organization modal. Tenant admins can change company name, company logo, and tenant theme; the authenticated tenant ID is never supplied by the browser. The returned tenant profile immediately updates the shell and persisted account state. The backend resolves the unique shared `tenant_settings` row using the current admin account's `tenantId`, so all tenant admins and recruiters in that organization render the same result.
*   **Recruiters Grid/Table:** Renders names, emails, activation status (Active vs. Pending activation), creation dates, and delete actions.
*   **Empty State:** Displays a placeholder building graphic and an action button to invite the first recruiter when none are registered.
*   **Add Recruiter Modal:** Collects only name and company email. Submission sends an activation invitation; no temporary-password field exists.

### `TenantAdminOnboarding`
An invitation card form.
*   **Link Verification:** Checks the presence of the `token` URL query parameter. Renders an error block immediately if the token is invalid or missing.
*   **Password Form:** Captures new password credentials and cross-checks them against confirm password input.
*   **Action Button:** Handles API transaction loaders and redirects to the matching tenant-admin or recruiter login upon success.

---

## 4. State Management & Hooks

*   **Session Management:** Uses Zustand `useAuthStore` with persisted `expiresAt`. Tenant sessions are capped by the 30-day JWT/client TTL, survive reload and browser Back, and clear on logout, expiry, or backend rejection.
*   **Navigation:** `/tenant-admin` requires the `TENANT_ADMIN` role; public root/login redirect back to it while the session is valid. The tenant-branded home control routes directly to `/tenant-admin`.
*   **URL Query Hooks:** Uses React Router's `useSearchParams` hook inside `TenantAdminOnboarding` to extract the `token` parameter from URL queries (`?token=...`).
*   **Local State Management:**
    *   `profile`: Stores the individual account plus resolved shared tenant
        settings retrieved from `/api/tenant-admin/me`.
    *   `recruiters`: Stores the array of recruiters under management.
    *   `showAddRecruiter`: Toggles modal overlay rendering.
    *   `recForm`: Captures inputs for recruiter creation.
    *   `savingRec` & `loading`: Drives form and page transaction loaders.

---

## 5. Styling, Layout & Assets

*   **Company Logo Assets:** `getTenantLogoUrl` accepts only the filename portion of an allowed image key and resolves `/api/public/logos/{filename}` against the configured API base URL. The tenant update timestamp is appended as a cache version after replacement. `WorkspaceShell` preserves aspect ratio and falls back to `BrandLogo` if the key is absent or the image cannot load.
*   **Tenant Theme:** `tenantTheme.ts` maps the persisted allowlisted color to semantic primary, hover, container, outline, focus, and dark-sidebar tokens. Tenant-admin and recruiter shell controls, tables, dialogs, and account surfaces consume the same tenant tokens; platform-admin retains the Mutex orange defaults.
*   **Layout:** Enforces modular page headers (`ad-nav`), central workspaces (`ad-body`), and the shared responsive `DataTable`. Recruiter accounts provide text search plus Active/Pending activation filtering.
*   **Modal Styling:** Modals are layered using fixed overlays (`ad-modal-overlay`) and container components (`ad-modal`) with dark border grids and close shortcuts.

---

## 6. Security, Routing & Navigation

*   **Routing Layout:**
    *   `/tenant-admin`: Private dashboard access. Must send authorization headers.
    *   `/tenant-admin/onboard`: Public endpoint. Accessible by any guest carrying a valid onboarding token.
    *   `/recruiter/onboard`: Public recruiter activation page using the same limited-token password form.
*   **Token Isolation:** Authentication headers are managed by the main Axios client instances inside `api.ts`.
*   **Security Restrictions:** The browser never chooses a tenant ID. The
    backend derives it from the authenticated tenant-admin account and prevents
    admins from modifying recruiters belonging to another tenant.
