# UI-Level Module Deep Dive: auth

The **Auth** module coordinates registration, session establishment, and email verification workflows for developers (Practice), recruiters, tenant administrators, and candidates.

---

## 1. Directory Structure & File Map

The frontend files for the authentication module are mapped below:

```
frontend/
└── src/
    ├── components/
    │   ├── AdminProtectedRoute.tsx   # Protects admin pages against unauthenticated users
    │   └── OtpModal.tsx              # Overlay requesting and verifying 6-digit email OTPs
    ├── pages/
    │   └── auth/
    │       ├── LandingPage.tsx       # Landing splash page
    │       ├── Login.tsx             # Unified role-switched login page
    │       └── SignupPractice.tsx    # Sign-up form for Practice developers
    ├── services/
    │   ├── api.ts                    # Axios client instance with auth interceptors
    │   └── authService.ts            # Client API wrapper matching backend AuthController
    └── store/
        └── authStore.ts              # Zustand store for user profiles and JWT persistence
```

---

## 2. API Integration Points & Services

API endpoints are integrated within the pages and modals of the authentication flow:

### Page: `Login`
- **Sequence:** 1
  - **Call:** `POST /api/auth/login/practice`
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
      "user": {
        "id": "string (UUID)",
        "email": "string",
        "name": "string",
        "role": "string"
      }
    }
    ```
- **Sequence:** 2
  - **Call:** `POST /api/auth/login/recruiter`
  - **Request:**
    ```json
    {
      "email": "string",
      "password": "string"
    }
    ```
  - **Response:** Similar to `LoginResponse` (Zustand authStore token & user payload)
- **Sequence:** 3
  - **Call:** `POST /api/auth/login/tenant-admin`
  - **Request:**
    ```json
    {
      "email": "string",
      "password": "string"
    }
    ```
  - **Response:** Similar to `LoginResponse` (Zustand authStore token & user payload)
- **Sequence:** 4
  - **Call:** `POST /api/auth/send-candidate-otp`
  - **Request:** Query parameters: `email` (string), `projectId` (string)
  - **Response:**
    ```json
    {
      "status": "string",
      "message": "string"
    }
    ```
- **Sequence:** 5
  - **Call:** `POST /api/auth/login/candidate`
  - **Request:** Query parameters: `email` (string), `otp` (string), `projectId` (string)
  - **Response:** Similar to `LoginResponse` (Zustand authStore token & user payload)

### Page: `SignupPractice`
- **Sequence:** 1
  - **Call:** `POST /api/auth/signup/practice`
  - **Request:**
    ```json
    {
      "name": "string",
      "email": "string",
      "password": "string",
      "college": "string",
      "dob": "string (YYYY-MM-DD)",
      "passoutYear": 1234,
      "currentCompany": "string (optional)",
      "linkedinProfile": "string (optional)"
    }
    ```
  - **Response:**
    ```json
    {
      "status": "string",
      "message": "string"
    }
    ```

### Component: `OtpModal`
- **Sequence:** 1
  - **Call:** `POST /api/auth/verify-email`
  - **Request:** Query parameters: `email` (string), `otp` (string), `role` (string)
  - **Response:** Similar to `LoginResponse` (Zustand authStore token & user profile)
- **Sequence:** 2
  - **Call:** `POST /api/auth/resend-otp`
  - **Request:** Query parameters: `email` (string), `role` (string)
  - **Response:**
    ```json
    {
      "status": "string",
      "message": "string"
    }
    ```

---

## 3. UI Component Breakdown

### `LandingPage`
Static splash page directing visitors to the platform portals (Practice Dashboard, Recruiter Dashboard, Admin console).

### `Login`
A role-switched login layout:
*   **Role Switcher Tab Panel:** Toggle headers trigger URL params (`?role=practice`, `?role=recruiter`, `?role=tenant-admin`).
*   **Password Field:** Controls characters masking using a visibility toggle button.
*   **Error Banners:** Displays toast notification banners for credential failures.

### `SignupPractice`
Onboarding form that collects profile parameters (college name, graduation year, date of birth, etc.) before invoking the verification modal.

### `OtpModal`
A blocking dialog requesting the verification OTP:
*   **PIN Fields:** Collects characters for OTP verification.
*   **Timer & Resend Button:** Blocks requests until a timeout expires to prevent API abuse.

---

## 4. State Management & Hooks

*   **Zustand Auth Store (`useAuthStore`):**
    *   Manages `{ user: User | null, token: string | null, isAuthenticated: boolean }`.
    *   Synchronizes `mutex_token` inside `localStorage` on modification or rehydration (page reloads) for Axios interceptor discovery.
*   **Local UI Hook States:**
    *   `role` values resolved from URL Search Parameters using `useSearchParams`.
    *   `loading` flags disabling form submissions.
    *   `showPassword` boolean controlling password field display.

---

## 5. Styling, Layout & Assets

*   **Grid layout:** Dual-panel desktop view split between structural branding illustrations on the left, and forms on the right.
*   **Branding Icons:** Utilizes `Code2`, `Eye`, `EyeOff`, and `Lock` icons from Lucide React.
*   **Form Controls:** Uses stylized text inputs (`lf-input`), submit buttons (`ps-btn`), and form headers (`lf-label`, `lf-forgot`).

---

## 6. Security, Routing & Navigation

*   **Axios Authentication Interceptor (`api.ts`):**
    *   Detects `mutex_token` inside local storage and appends the header `Authorization: Bearer <token>` to outbound requests.
    *   Intercepts incoming `401 Unauthorized` responses, calls `logout()`, and redirects user to `/login`.
*   **Admin protected routes (`AdminProtectedRoute.tsx`):**
    *   Wraps backend administration links, validating credentials before rendering child components.
