# Frontend-Level Module Deep Dive: `tenant-admin`

The **Tenant Admin** module provides capabilities for organization administrators to manage their own recruiters and company profiles.

---

## Page: TenantAdminDashboard
The primary workspace for tenant admins to manage the recruiters within their organization. It displays the company logo and details dynamically.

- **Sequence:** 1 (Fetch Tenant Admin Profile)
- **Call:** `GET /api/tenant-admin/me`
- **Request:** None
- **Response:** 
  ```json
  {
    "id": "uuid",
    "email": "string",
    "name": "string",
    "companyName": "string",
    "role": "TENANT_ADMIN"
  }
  ```

- **Sequence:** 2 (Fetch Recruiters)
- **Call:** `GET /api/tenant-admin/recruiters`
- **Request:** None
- **Response:** `RecruiterUser[]`

- **Sequence:** 3 (Add Recruiter)
- **Call:** `POST /api/tenant-admin/recruiters`
- **Request:** 
  ```json
  {
    "name": "string",
    "companyEmail": "string",
    "password": "string",
    "companyName": "string"
  }
  ```
- **Response:** `RecruiterUser`

- **Sequence:** 4 (Remove Recruiter)
- **Call:** `DELETE /api/tenant-admin/recruiters/{id}`
- **Request:** None
- **Response:** `void`

---

## Page: TenantAdminOnboarding
The public entry point for newly invited Tenant Admins to securely set their password and finalize their account setup using a token sent to their email.

- **Sequence:** 1 (Submit New Password with Token)
- **Call:** `POST /api/tenant-admin/public/onboard`
- **Request:** 
  ```json
  {
    "token": "jwt-like-onboarding-token",
    "password": "newsecurepassword123"
  }
  ```
- **Response:** 
  ```json
  {
    "message": "string"
  }
  ```
