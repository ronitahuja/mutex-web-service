# Frontend-Level Module Deep Dive: `auth`

The **Auth** module is responsible for handling login and registration flows for Practice Users, Recruiters, and Candidates. It manages token retrieval and OTP (One Time Password) email verifications before granting access to the respective dashboards.

---

## Page: LandingPage
The root entry point (`/`) of the application. It directs users to either log in, sign up for practice, or sign up as a recruiter.
- **Sequence:** 1
- **Call:** None (Static routing page)
- **Request:** N/A
- **Response:** N/A

---

## Page: Login
Handles authentication for existing users based on their role tab selection (Practice vs Recruiter).

- **Sequence:** 1
- **Call:** `POST /api/auth/login/practice` OR `POST /api/auth/login/recruiter`
- **Request:** 
  ```json
  {
    "email": "user@example.com",
    "password": "securepassword123"
  }
  ```
- **Response:** `LoginResponse`
  ```json
  {
    "token": "jwt.token.string",
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "PRACTICE_USER" // or "RECRUITER"
  }
  ```

---

## Page: SignupPractice
Handles new registrations for developers/students wanting to use the practice platform. After submission, it transitions to an OTP verification view.

- **Sequence:** 1 (Submit Registration)
- **Call:** `POST /api/auth/signup/practice`
- **Request:** 
  ```json
  {
    "name": "string",
    "email": "string",
    "password": "string",
    "college": "string",
    "dob": "string (YYYY-MM-DD)",
    "passoutYear": "number",
    "currentCompany": "string (optional)",
    "linkedinProfile": "string (optional)"
  }
  ```
- **Response:** 
  ```json
  {
    "message": "string"
  }
  ```

- **Sequence:** 2 (Verify OTP)
- **Call:** `POST /api/auth/verify-email`
- **Request:** Query Parameters: `email={string}&otp={string}&role=PRACTICE_USER`
- **Response:** `LoginResponse`

- **Sequence:** 3 (Resend OTP - Optional)
- **Call:** `POST /api/auth/resend-otp`
- **Request:** Query Parameters: `email={string}&role=PRACTICE_USER`
- **Response:** 
  ```json
  {
    "message": "string"
  }
  ```

---

## Page: SignupRecruiter
Handles new registrations for company recruiters. After submission, it transitions to an OTP verification view.

- **Sequence:** 1 (Submit Registration)
- **Call:** `POST /api/auth/signup/recruiter`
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
    "message": "string"
  }
  ```

- **Sequence:** 2 (Verify OTP)
- **Call:** `POST /api/auth/verify-email`
- **Request:** Query Parameters: `email={string}&otp={string}&role=RECRUITER`
- **Response:** `LoginResponse`

- **Sequence:** 3 (Resend OTP - Optional)
- **Call:** `POST /api/auth/resend-otp`
- **Request:** Query Parameters: `email={string}&role=RECRUITER`
- **Response:** 
  ```json
  {
    "message": "string"
  }
  ```

---

## Page: Candidate OTP / Login
Handles authentication for candidates invited to an interview. 

- **Sequence:** 1 (Request OTP)
- **Call:** `POST /api/auth/send-candidate-otp`
- **Request:** Query Parameters: `email={string}&projectId={string}`
- **Response:** 
  ```json
  {
    "message": "string"
  }
  ```

- **Sequence:** 2 (Login with OTP)
- **Call:** `POST /api/auth/login/candidate`
- **Request:** Query Parameters: `email={string}&otp={string}&projectId={string}`
- **Response:** `LoginResponse`
