# UI-Level Module Deep Dive: tenant-admin

The **Tenant Admin** module provides organizational administrators the controls to manage their company profiles, company logo branding, and recruiter teams. It operates using standard API wrappers and hooks into the unified authentication store.

---

## 1. Directory Structure & File Map

The frontend files for the Tenant Admin module are mapped below:

```
frontend/
└── src/
    ├── pages/
    │   └── tenant-admin/
    │       ├── TenantAdminDashboard.tsx   # Workplace layout for managing recruiters and company profile
    │       └── TenantAdminOnboarding.tsx  # Onboarding/password reset form for tenant admin invite links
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
      "name": "string (optional)",
      "email": "string",
      "phone": "string",
      "companyName": "string",
      "companyLogoKey": "string (path key to logo)",
      "emailVerified": "boolean",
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
        "name": "string",
        "companyEmail": "string",
        "companyName": "string",
        "companyWebsite": "string",
        "emailVerified": "boolean",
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
      "companyEmail": "string",
      "password": "string"
    }
    ```
  - **Response:**
    ```json
    {
      "id": "string (UUID)",
      "name": "string",
      "companyEmail": "string",
      "companyName": "string",
      "companyWebsite": "string",
      "emailVerified": "boolean",
      "createdAt": "string (ISO8601)",
      "updatedAt": "string (ISO8601)"
    }
    ```
- **Sequence:** 4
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

---

## 3. UI Component Breakdown

### `TenantAdminDashboard`
The control panel interface mapping recruiters and company information.
*   **Header Nav:** Shows the company logo dynamically by resolving `/api/public/{logoKey}` and displays the company name.
*   **Recruiters Grid/Table:** Renders names, emails, verification badges (Verified vs. Unverified), creation dates, and delete actions.
*   **Empty State:** Displays a placeholder building graphic and an action button to invite the first recruiter when none are registered.
*   **Add Recruiter Modal:** Pop-up overlay layout enclosing input fields for name, email, and password.

### `TenantAdminOnboarding`
An invitation card form.
*   **Link Verification:** Checks the presence of the `token` URL query parameter. Renders an error block immediately if the token is invalid or missing.
*   **Password Form:** Captures new password credentials and cross-checks them against confirm password input.
*   **Action Button:** Handles API transaction loaders and redirects to `/login` upon success.

---

## 4. State Management & Hooks

*   **Session Management:** Uses Zustand `useAuthStore` with persisted `expiresAt`. Tenant sessions are capped by the 30-day JWT/client TTL, survive reload and browser Back, and clear on logout, expiry, or backend rejection.
*   **Navigation:** `/tenant-admin` requires the `TENANT_ADMIN` role; public root/login redirect back to it while the session is valid. The shared Mutex brand routes directly to `/tenant-admin`.
*   **URL Query Hooks:** Uses React Router's `useSearchParams` hook inside `TenantAdminOnboarding` to extract the `token` parameter from URL queries (`?token=...`).
*   **Local State Management:**
    *   `profile`: Stores the company details retrieved from `/api/tenant-admin/me`.
    *   `recruiters`: Stores the array of recruiters under management.
    *   `showAddRecruiter`: Toggles modal overlay rendering.
    *   `recForm`: Captures inputs for recruiter creation.
    *   `savingRec` & `loading`: Drives form and page transaction loaders.

---

## 5. Styling, Layout & Assets

*   **Company Logo Assets:** Resolved dynamically from the backend static asset mapping path `/api/public/{companyLogoKey}`. Falls back to a standard `Building2` icon from Lucide React if not set.
*   **Layout:** Enforces modular page headers (`ad-nav`), central workspaces (`ad-body`), and datatables (`ad-table-wrap`, `ad-table`).
*   **Modal Styling:** Modals are layered using fixed overlays (`ad-modal-overlay`) and container components (`ad-modal`) with dark border grids and close shortcuts.

---

## 6. Security, Routing & Navigation

*   **Routing Layout:**
    *   `/tenant-admin`: Private dashboard access. Must send authorization headers.
    *   `/tenant-admin/onboard`: Public endpoint. Accessible by any guest carrying a valid onboarding token.
*   **Token Isolation:** Authentication headers are managed by the main Axios client instances inside `api.ts`.
*   **Security Restrictions:** The backend enforces that `tenantId` parameters must match on all read/write recruiter requests, preventing tenant admins from modifying recruiters belonging to other tenant administrators.
