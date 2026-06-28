# UI-Level Module Deep Dive: admin

The **Admin** module provides super-user control over the entire Mutex platform. It runs on a separate API instance with distinct authentication interceptors to ensure total isolation from regular user sessions, and is backed by a secure router guard.

---

## 1. Directory Structure & File Map

The files corresponding to the admin module are mapped below:

```
frontend/
├── src/
│   ├── components/
│   │   └── AdminProtectedRoute.tsx   # Router guard ensuring active admin credentials
│   ├── pages/
│   │   └── admin/
│   │       ├── AdminDashboard.tsx     # Platform admin multi-panel control hub
│   │       └── AdminLogin.tsx         # Secure portal for admin authentication
│   ├── services/
│   │   ├── adminAuthService.ts        # Client wrapper & JWT handler for admin auth endpoints
│   │   └── adminService.ts            # Client wrapper for project, recruiter, and tenant admin management
│   └── store/
│       └── adminAuthStore.ts          # Zustand state store for admin sessions
```

---

## 2. API Integration Points & Services

API endpoints are integrated within the pages and sub-panels of the admin module:

### Page: `AdminLogin`
- **Sequence:** 1
  - **Call:** `POST /api/admin/auth/login`
  - **Request:**
    ```json
    {
      "email": "string",
      "password": "string"
    }
    ```
  - **Response:**
    ```json
    {
      "token": "string (JWT)",
      "id": "string (UUID)",
      "email": "string",
      "name": "string"
    }
    ```

### Page: `AdminDashboard`

#### Panel: Admins
- **Sequence:** 1
  - **Call:** `GET /api/admin/auth/users`
  - **Request:** None
  - **Response:**
    ```json
    [
      {
        "id": "string (UUID)",
        "email": "string",
        "name": "string",
        "createdBy": "string (UUID)",
        "createdAt": "string (ISO8601)"
      }
    ]
    ```
- **Sequence:** 2
  - **Call:** `POST /api/admin/auth/users`
  - **Request:**
    ```json
    {
      "email": "string",
      "password": "string",
      "name": "string"
    }
    ```
  - **Response:**
    ```json
    {
      "id": "string (UUID)",
      "email": "string",
      "name": "string",
      "createdBy": "string (UUID)",
      "createdAt": "string (ISO8601)"
    }
    ```
- **Sequence:** 3
  - **Call:** `DELETE /api/admin/auth/users/{id}`
  - **Request:** URL Path parameter `id` (string)
  - **Response:** Empty success payload (void)

#### Panel: Recruiters
- **Sequence:** 1
  - **Call:** `GET /api/admin/recruiters`
  - **Request:** None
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
        "createdAt": "string (ISO8601)"
      }
    ]
    ```
- **Sequence:** 2
  - **Call:** `POST /api/admin/recruiters`
  - **Request:**
    ```json
    {
      "name": "string",
      "companyEmail": "string",
      "password": "string",
      "companyName": "string",
      "companyWebsite": "string"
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
      "createdAt": "string (ISO8601)"
    }
    ```
- **Sequence:** 3
  - **Call:** `DELETE /api/admin/recruiters/{id}`
  - **Request:** URL Path parameter `id` (string)
  - **Response:** Empty success payload (void)

#### Panel: Tenant Admins
- **Sequence:** 1
  - **Call:** `GET /api/admin/tenant-admins`
  - **Request:** None
  - **Response:**
    ```json
    [
      {
        "id": "string (UUID)",
        "email": "string",
        "phone": "string",
        "companyName": "string",
        "companyLogoKey": "string",
        "emailVerified": "boolean",
        "createdAt": "string (ISO8601)"
      }
    ]
    ```
- **Sequence:** 2
  - **Call:** `POST /api/admin/tenant-admins`
  - **Request:** `FormData` containing `email` (string), `phone` (string), `companyName` (string), and `file` (binary logo image)
  - **Response:**
    ```json
    {
      "id": "string (UUID)",
      "email": "string",
      "phone": "string",
      "companyName": "string",
      "companyLogoKey": "string",
      "emailVerified": "boolean",
      "createdAt": "string (ISO8601)"
    }
    ```

#### Panel: Global Templates
- **Sequence:** 1
  - **Call:** `GET /api/admin/projects`
  - **Request:** None
  - **Response:** `Project[]` (array of all global templates)
- **Sequence:** 2
  - **Call:** `POST /api/admin/projects`
  - **Request:** `Partial<Project>`
  - **Response:** `Project`
- **Sequence:** 3
  - **Call:** `POST /api/admin/projects/generate`
  - **Request:**
    ```json
    {
      "description": "string",
      "dockerImage": "string (optional)",
      "difficulty": "string",
      "category": "string",
      "language": "string",
      "apiKey": "string (optional)",
      "model": "string (optional)"
    }
    ```
  - **Response:** `Project`
- **Sequence:** 4
  - **Call:** `PATCH /api/admin/projects/{id}/toggle`
  - **Request:** URL Path parameter `id` (string)
  - **Response:** `Project` (the updated project object)
- **Sequence:** 5
  - **Call:** `DELETE /api/admin/projects/{id}`
  - **Request:** URL Path parameter `id` (string)
  - **Response:** Empty success payload (void)

### Page: `TemplateEditor`
- **Sequence:** 1
  - **Call:** `GET /api/admin/projects/{id}`
  - **Request:** URL Path parameter `id` (string)
  - **Response:** `Project`
- **Sequence:** 2
  - **Call:** `GET /api/admin/projects/{id}/files-tree`
  - **Request:** URL Path parameter `id` (string)
  - **Response:** `string[]` (flat array of file paths)
- **Sequence:** 3
  - **Call:** `GET /api/admin/projects/{id}/file-content`
  - **Request:** Query parameter `path` (string)
  - **Response:** String (raw file content)
- **Sequence:** 4
  - **Call:** `POST /api/admin/projects/{id}/upload`
  - **Request:** `FormData` (containing `file` as the project ZIP archive)
  - **Response:**
    ```json
    {
      "key": "string (S3 key)"
    }
    ```
- **Sequence:** 5
  - **Call:** `PUT /api/admin/projects/{id}`
  - **Request:** `Partial<Project>`
  - **Response:** `Project`
- **Sequence:** 6
  - **Call:** `PUT /api/admin/projects/{projectId}/testcases/{tcId}`
  - **Request:** URL Path parameters `projectId` (string) and `tcId` (string), and test case payload JSON
  - **Response:** `Project`
- **Sequence:** 7
  - **Call:** `DELETE /api/admin/projects/{projectId}/testcases/{tcId}`
  - **Request:** URL Path parameters `projectId` (string) and `tcId` (string)
  - **Response:** `Project`

---

## 3. UI Component Breakdown

### `AdminLogin`
A clean card layout capturing login details.
*   **Inputs:** Email, Password.
*   **Interactivity:** Triggers the Zustand store login pipeline, setting loaders during transactions and displaying alert boxes on invalid responses.

### `AdminDashboard`
The global administrative interface utilizing tab-based panels.
*   **Recruiters Panel:** A datatable showing recruiter names, emails, companies, and timestamps, with actions to delete recruiters or launch a modal to add new ones.
*   **Tenant Admins Panel:** Lists organizational clients. Displays company logo previews, emails, phones, and company names, with a creation form using file inputs for the logo image.
*   **Admins Panel:** Lists active platform administrators, supporting creation and deletion capabilities.
*   **Global Templates Panel:** Grid showing challenge templates. Lists active flags, programming languages, difficulty ratings, and edit actions.

### `TemplateEditor`
A split-pane code configuration workspace.
*   **Sidebar File Tree:** Interacts with the files-tree API, listing folder paths hierarchically. Selecting a node triggers file-content download.
*   **Editor Panel:** Integrates a read-only instance of Monaco Editor or standard text editor displaying source code.
*   **Test Cases Modal:** Form to add/configure JSON test expectations.

---

## 4. State Management & Hooks

### Zustand Store: `adminAuthStore.ts`
Persists the admin's active session data inside `localStorage` under key `mutex-admin-auth`.
*   **State:**
    *   `token`: JWT authentication string.
    *   `user`: Object containing `id`, `email`, and `name`.
*   **Actions:**
    *   `login(email, password)`: Dispatches credentials to `adminAuthService.login`, registers the token to Axios defaults, updates state, and returns true.
    *   `logout()`: Deletes the local token, clears Axios authorization headers, and wipes states.
    *   `initialize()`: Reads local storage to reconstruct credentials on browser reload.

---

## 5. Styling, Layout & Assets

*   **Base Styling:** Incorporates custom CSS modules alongside Tailwind classes.
*   **Layout:** Enforces a rigid sidebar or header layout with contrasting headers and navigation grids.
*   **Modals:** Uses glassmorphic overlays and backdrop blurs to preserve UI context.

---

## 6. Security, Routing & Navigation

*   **Role Protection:** The admin module uses a separate route block guarded by `AdminProtectedRoute`.
*   **`AdminProtectedRoute` Component:**
    *   Inspects the `adminAuthStore` token value.
    *   If absent, redirects the browser immediately to `/admin/login`.
    *   If present, renders the dashboard routes using standard React Router `<Outlet />`.
*   **Axios Interceptors:** `adminAuthService` configures an isolated API client instance ensuring user JWT tokens do not leak into admin operations.
