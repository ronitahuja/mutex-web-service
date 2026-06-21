# Frontend-Level Module Deep Dive: `admin`

The **Admin** module provides super-user control over the entire Mutex platform. It runs on a separate API instance (`adminApi` via `adminAuthService.ts`) with distinct authentication interceptors to ensure total isolation from regular user sessions.

---

## Page: AdminLogin
The secure entry portal exclusively for platform administrators.

- **Sequence:** 1 (Admin Login)
- **Call:** `POST /api/admin/auth/login`
- **Request:** 
  ```json
  {
    "email": "admin@mutex.com",
    "password": "supersecurepassword"
  }
  ```
- **Response:** 
  ```json
  {
    "token": "admin.jwt.string",
    "id": "uuid",
    "email": "admin@mutex.com",
    "name": "Super Admin"
  }
  ```

---

## Page: AdminDashboard
The main operational hub for viewing/managing global recruiters, platform administrators, and global project templates.

### Recruiter Management
- **Sequence:** 1 (Fetch Recruiters)
- **Call:** `GET /api/admin/recruiters`
- **Request:** None
- **Response:** `AdminRecruiter[]`

- **Sequence:** 2 (Create Recruiter)
- **Call:** `POST /api/admin/recruiters`
- **Request:** 
  ```json
  {
    "name": "string",
    "companyEmail": "string",
    "password": "string",
    "companyName": "string",
    "companyWebsite": "string (optional)"
  }
  ```
- **Response:** `AdminRecruiter`

- **Sequence:** 3 (Delete Recruiter)
- **Call:** `DELETE /api/admin/recruiters/{id}`
- **Request:** None
- **Response:** `void`

### Tenant Admin Management
- **Sequence:** 1 (Fetch Tenant Admins)
- **Call:** `GET /api/admin/tenant-admins`
- **Request:** None
- **Response:** `TenantAdmin[]`

- **Sequence:** 2 (Create Tenant Admin)
- **Call:** `POST /api/admin/tenant-admins`
- **Request:** `FormData` (name, email, phone, companyName, logo: Blob)
- **Response:** `TenantAdmin`

### Admin Management
- **Sequence:** 1 (Fetch Admins)
- **Call:** `GET /api/admin/auth/users`
- **Request:** None
- **Response:** `{ id, email, name, createdBy, createdAt }[]`

- **Sequence:** 2 (Add Admin)
- **Call:** `POST /api/admin/auth/users`
- **Request:**
  ```json
  {
    "email": "string",
    "password": "string",
    "name": "string"
  }
  ```
- **Response:** `{ id, email, name, createdBy, createdAt }`

- **Sequence:** 3 (Remove Admin)
- **Call:** `DELETE /api/admin/auth/users/{id}`
- **Request:** None
- **Response:** `void`

### Global Project Templates Management
- **Sequence:** 1 (Fetch All Templates)
- **Call:** `GET /api/admin/projects`
- **Request:** None
- **Response:** `Project[]`

- **Sequence:** 2 (Create Template Placeholder)
- **Call:** `POST /api/admin/projects`
- **Request:** `Partial<Project>`
- **Response:** `Project`

- **Sequence:** 3 (AI Generate Template)
- **Call:** `POST /api/admin/projects/generate`
- **Request:** 
  ```json
  {
    "description": "string",
    "difficulty": "string",
    "category": "string",
    "language": "string"
  }
  ```
- **Response:** `Project`

---

## Page: TemplateEditor
The comprehensive IDE for platform administrators to configure global templates before making them available to the public. It mirrors the Recruiter `ProjectSettings` page but operates on global templates.

- **Sequence:** 1 (Fetch Project Template)
- **Call:** `GET /api/admin/projects/{id}`
- **Request:** None
- **Response:** `Project`

- **Sequence:** 2 (Update Project Metadata)
- **Call:** `PUT /api/admin/projects/{id}`
- **Request:** `Partial<Project>`
- **Response:** `Project`

- **Sequence:** 3 (Toggle Active Status)
- **Call:** `PATCH /api/admin/projects/{id}/toggle`
- **Request:** None
- **Response:** `Project`

- **Sequence:** 4 (Delete Template)
- **Call:** `DELETE /api/admin/projects/{id}`
- **Request:** None
- **Response:** `void`

### File System Configuration
- **Sequence:** 1 (Get File Tree)
- **Call:** `GET /api/admin/projects/{id}/files-tree`
- **Request:** None
- **Response:** `string[]`

- **Sequence:** 2 (Get File Content)
- **Call:** `GET /api/admin/projects/{id}/file-content`
- **Request:** Query Parameters: `path={string}`
- **Response:** `string`

- **Sequence:** 3 (Upload Base Files via Zip)
- **Call:** `POST /api/admin/projects/{id}/upload`
- **Request:** `FormData` (file: Blob)
- **Response:** `string` (S3 Key reference)

### Verification Test Cases
- **Sequence:** 1 (Add/Update Test Case)
- **Call:** `PUT /api/admin/projects/{id}/testcases/{tcId}`
- **Request:** `object` (Test Case JSON payload)
- **Response:** `Project`

- **Sequence:** 2 (Delete Test Case)
- **Call:** `DELETE /api/admin/projects/{id}/testcases/{tcId}`
- **Request:** None
- **Response:** `Project`
