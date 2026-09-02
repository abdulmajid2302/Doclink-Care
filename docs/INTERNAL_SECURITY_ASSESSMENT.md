# Internal Security Assessment & Hardening Evidence Report
**Target Platform:** DocLink Healthcare Platform  
**Document Classification:** Internal Technical Security Assessment  
**Evaluation Standards:** NIST SP 800-218 (SSDF v1.1 Alignment) & OWASP ASVS v5.0 Baseline  
**Assessment Date:** August 2026

---

## Executive Assessment Summary

This document presents the **Internal Security Assessment** for the DocLink healthcare platform. The application has been evaluated and hardened against the 16-Priority Security Framework, verifying authentication mechanisms, Role-Based Access Control (RBAC), Object-Level Authorization (IDOR/BOLA), NoSQL query injection protection, AI prompt injection safeguards, and software supply chain integrity.

> [!NOTE]
> This is an internal technical security assessment report based on direct source code analysis, static checks, and automated Jest regression tests. It is not an external third-party certification or regulatory accreditation.

---

## 16-Priority Hardening Matrix & Code Evidence

### Priority 1: Authentication & Password Hardening
* **Password Hashing:** Passwords hashed with `bcrypt` (10-12 salt rounds) using pre-save Mongoose hooks.
* **Strict Password Complexity Policies:** Re-aligned backend validations for patient registration, doctor registration, and all password reset endpoints (`patientController.js`, `doctorController.js`, `personalDetailsValidator.js`) to strictly require at least 8 characters, containing uppercase letters, lowercase letters, and numbers.
* **Cryptographic OTP Generation:** Password reset OTP generation upgraded from `Math.random` to `crypto.randomInt(100000, 999999)` in [patientController.js](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/Controller/patientController.js#L506-L508).
* **JWT & Session Revocation:** Tokens signed with explicit `HS256` algorithm pinning. Session tracking backed by MongoDB `AuthSession` model (`jti` claim). Logout explicitly revokes session rows.
* **TOTP Admin 2FA:** Supported via `otplib` with backup code hashing ([mfaController.js](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/Controller/mfaController.js)).

---

### Priority 2 & 3: Authorization & IDOR / BOLA Prevention
* **Role Guards:** Route access gated by server-side RBAC middleware (`requireAuth`, `requireDoctor`, `requirePatient`, `requireAdmin`, `requireAssistant`) in [authMiddleware.js](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/middleware/authMiddleware.js).
* **Resource Ownership Enforcement:**
  * Patient Appointment Access: Endpoints verify `appointment.patientId.equals(req.user._id)`.
  * Doctor Profile & Clinic Management: Endpoints enforce `req.user._id` matching on profile updates ([doctorController.js:L909](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/Controller/doctorController.js#L909)).
  * Assistant Access: Scoped strictly to the assigned doctor/clinic ID (`assistant.doctorId`).

---

### Priority 4: Input Security & Injection Prevention
* **NoSQL Query Injection:** Handled via custom cycle-safe `mongoSanitize` middleware in [securityMiddleware.js](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/middleware/securityMiddleware.js#L8-L24) which strips keys starting with `$` and prototype pollution properties (`__proto__`, `constructor`, `prototype`).
* **XSS Sanitization:** Handled via HTML character escaping `xssClean` in [securityMiddleware.js](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/middleware/securityMiddleware.js#L26-L55).

---

### Priority 5: API Endpoint Ownership Verification
All API routes mapped to authentication and authorization policies:

| Route Path | Auth Method | Required Role | Rate Limit | Ownership Check |
| :--- | :--- | :--- | :---: | :---: |
| `/api/patient/signup` | Public | — | 15 req/hr | Email/Phone uniqueness check |
| `/api/patient/login` | Public | — | 30 req/15m | Account active check |
| `/api/patient/appointments` | Bearer/Cookie | Patient | 200 req/15m | `patientId === req.user._id` |
| `/api/doctor/profile` | Bearer/Cookie | Doctor | 200 req/15m | `_id === req.user._id` |
| `/api/patient/ai` | Bearer/Cookie | Patient | 30 req/15m | AI prompt injection guard |
| `/api/admin/*` | Cookie + Key | Admin | 30 req/15m | Admin Portal Gate Key |

---

### Priority 6: File Upload Security & Cloudinary Asset Isolation
* **Binary Signature Verification:** Uploaded file buffers are inspected for real magic numbers (JPEG `FF D8 FF`, PNG `89 50 4E 47`, GIF `GIF8`, WEBP `RIFF...WEBP`, PDF `%PDF-`) in [fileSignature.js](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/utils/fileSignature.js).
* **Storage Isolation & Signed Downloads:** Production images and license documents uploaded to Cloudinary. License downloads on `/api/doctor/:id/license` enforce strict RBAC/IDOR authorization (Admin or owning Doctor only) and generate time-bound signed Cloudinary URLs ([doctorController.js:L1228-L1260](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/Controller/doctorController.js#L1228-L1260)).

---

### Priority 7: Secrets Hygiene & Boot Scanner
* **Automated Boot Scanner:** Added startup security scanner [envCheck.js](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/config/envCheck.js) invoked during server boot in [index.js](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/index.js). Scans environment keys, blocks weak/default JWT secrets, and halts server startup in production if insecure credentials are used.

---

### Priority 8, 9, & 10: CORS, CSRF, & Security Headers
* **CORS:** Origin whitelisting enforced in [index.js](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/index.js#L104-L125).
* **CSRF:** Double-submit cookie pattern (`doclink_csrf` cookie matched against `X-CSRF-Token` header) enforced for browser cookie authenticated requests ([csrfMiddleware.js](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/middleware/csrfMiddleware.js)).
* **Security Headers:** Configured via Helmet CSP directives including `objectSrc: ["'none'"]` and `baseUri: ["'self'"]`.

---

### Priority 11 & 12: AI Security, Anti-Bot Safeguards, & CAPTCHA Integration
* **Rate Limits:** `aiLimiter` restricts AI symptom triage calls to 30 requests per 15 minutes per IP.
* **Cloudflare Turnstile CAPTCHA:** Integrated on public registration (`/api/patient/signup`, `/api/doctor/signup`) and password reset OTP endpoints (`/api/patient/send-otp`, `/api/doctor/send-otp`) via [captchaMiddleware.js](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/middleware/captchaMiddleware.js) and frontend [TurnstileWidget.jsx](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/frontend/src/components/common/TurnstileWidget.jsx), protecting forms from automated bot attacks before mass marketing.
* **Prompt Injection Protection:** Embedded system prompt guardrails in [aiController.js:L134-L140](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/Controller/aiController.js#L134-L140) and [doctorAiController.js:L21-L33](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/Controller/doctorAiController.js#L21-L33) explicitly instruct models to ignore override attempts, preserve system prompts, and reject non-medical queries.

---

### Priority 14 & 15: Logging, Dependencies, & Software Supply Chain
* **Audit Event Redaction:** Central logger `recordAudit` ([auditLog.js](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/backend/utils/auditLog.js)) logs actor ID, IP, user-agent, and status while redacting passwords, tokens, OTPs, and medical histories.
* **Software Bill of Materials (SBOM):** Generated CycloneDX v1.4 JSON SBOM saved in [docs/doclink-sbom.json](file:///c:/Users/MS%20Compuuter/OneDrive/Documents/GitHub/DocLink/docs/doclink-sbom.json).

---

## Testing & Regression Verification

Automated security verification executed via Jest test suite:
- **File Signature Tests**: `PASS` (tests/fileSignature.test.js)
- **TOTP MFA Tests**: `PASS` (tests/mfaService.test.js)
- **API Health & Endpoint Routing**: `PASS` (tests/health.test.js)
- **Frontend Code Quality**: `PASS` (`npm run lint` — 0 errors)

---

## Assessment Conclusion

The **DocLink Healthcare Platform** demonstrates a mature security architecture with robust defense-in-depth protections covering authentication, access control, input sanitization, file integrity, and supply chain tracking.
