# DocLink Flutter App — Phase 1 Analysis

Date: 2026-11-11 · Branch: `building_App` · No Flutter code was changed in this phase.

Sources read: `backend/` (entry point, all four route files, auth/CSRF/CAPTCHA middleware, session and token utilities, the Patient, Appointment and ClinicAssistant models, and the auth, booking, status-change and AI handlers), `frontend/src/` (router, API client, auth storage/context, socket client, theme CSS, page and component inventory), `app/` (services, router, pubspec, all file sizes), and the existing `docs/web-ui-spec/` folder.

Where things are (the brief's placeholders, filled in from the repo):

| Item | Location |
|---|---|
| Web frontend | `frontend/` (React 19 + Vite + Tailwind v4) |
| Backend | `backend/` (Express + Mongoose + Socket.IO) |
| Flutter project | `app/` (already exists, about 28,000 lines) |
| Dev API base URL | `http://localhost:5000` (Android emulator: `http://10.0.2.2:5000`) |
| Production API | `https://doclink-iwpl.onrender.com` (see blocker B3) |

---

## 1. Blockers and urgent findings

These need your decision before Phase 2.

**B1. Live secrets are committed to git.** `backend/.env.example` is tracked, pushed to GitHub, and every value in it is identical to the real `backend/.env`: the MongoDB connection string with password, OpenAI, Gemini, Twilio, Cloudinary, Resend, Safepay, Google OAuth secret, the Gmail app password, the JWT secret and the admin keys. It has been edited in at least five commits, so the values are in history too. Anyone with read access to the repo can read the patient database and forge login tokens. Every one of these needs rotating, and the file needs replacing with placeholders.

**B2. The Clinic Assistant API is not reachable in this code.** `backend/routes/clinicRoutes.js` defines all `/api/clinic/...` endpoints, but `backend/index.js` never mounts it (same on `main`). The web frontend calls `/api/clinic/assistant/*` and the doctor's assistant management calls `/api/clinic/assistants`. As the code stands these all return 404. Either the deployed backend differs from the repo, or the assistant role is currently broken on web as well. Phase 5 cannot start until this is mounted (a one-line backend change, which needs your approval).

**B3. The production API could not be verified.** Every request I sent to `doclink-iwpl.onrender.com` (including `/api/health`) came back 503 or 429 with a Cloudflare "Just a moment" browser challenge, also when sent with Dart's own user agent. A mobile app cannot solve a browser challenge. This may be specific to my network, but it has to be confirmed from a real device before release.

**B4. CAPTCHA on login and signup.** `verifyCaptcha` guards patient signup, login, phone login, Google login, password reset and OTP, and doctor signup, login and reset. It is skipped only when `TURNSTILE_SECRET_KEY` is unset (true in the local `.env`). If production sets it, a native app has no way to produce a Turnstile token short of embedding a WebView. Separately, the middleware accepts the literal token `development-bypass-token` in every environment, which defeats the CAPTCHA for anyone who reads the source. The existing Flutter app sends that token.

**B5. No payment logic exists.** There is no payment field on `Appointment`, no payment endpoint and no Safepay code in the backend; only unused keys in the env file. The web UI mentions JazzCash and EasyPaisa only in the Help Center text and in the Lab Analyzer "upgrade wall". The brief's "payment before consultation where the backend enforces it" therefore means: nothing is enforced, and the app adds none.

**B6. No medication safety checker exists.** No endpoint and no web screen. The closest features are the doctor's prescription form and the doctor AI assistant. This is a missing endpoint under the brief's rules; see Q3.

---

## 2. Mismatches between the brief and the code

| Brief says | Code does |
|---|---|
| Patient registers and logs in with name and phone; email not required | Signup requires `name`, `email`, `phone`, `password`. Login is email + password, or Google. `Patient.email` is required and unique. |
| Firebase Phone OTP for login | Backend has `POST /patient/phone-login` (Firebase ID token), but the web login page does not use Firebase. The web uses Firebase phone OTP only in the patient and doctor forgot-password flows. |
| Statuses: Pending, Approved/Confirmed, Completed, Cancelled | Exactly `pending`, `confirmed`, `completed`, `cancelled`. "Rejected" is accepted as an input and stored as `cancelled`. |
| AI considers symptoms, age, specialisation, availability, location | `POST /patient/ai-recommend` takes `description`, `userCity`, `filterType`, optional image, `history`, `preferredLanguage`. Age is not an input. |
| Medication safety checker | Does not exist (B6). |
| Payment rules | Do not exist (B5). |
| Riverpod, Dio, flutter_secure_storage | Existing app uses Provider, `http` and SharedPreferences (section 8). |
| Admin out of scope | Existing app contains admin login and dashboard screens, with no network calls. |
| Bottom navigation per role | Web already has a patient mobile tab bar (Home, Doctors, Appointments, Profile). Doctor and assistant use a sidebar on web. |

Web features the brief does not list but the web app has (the brief says to keep every existing feature, so these are in scope unless you say otherwise):

- Patient: "Ask All Doctors" question board, vitals log, appointment receipt, prescription view and PDF, voice input (transcribe) and text-to-speech, announcements banner, Urdu/Sindhi language selector, active sessions panel, urgent/emergency booking flag, Lab Analyzer modal (its backend route is commented out, so it cannot work today).
- Doctor: Emergency Response Network (post cases, bid, accept, call, outcome), question board answering, prescriptions on completion, multiple clinics with timings, clinic desk, assistant management (max 2), notifications, block patient, emergency availability toggle, profile OTP verification, clinic deletion by OTP, active sessions.
- Assistant: home stats, walk-in registration and booking, slot desk, appointments, patients with history and CSV export, settings with OTP password change, forgot password, Google login.

---

## 3. Design system

`docs/web-ui-spec/00-global-design-system.md` already holds a full extraction, and I spot-checked its colour tokens against `frontend/src/index.css` lines 43–66; they match. Summary:

- **Font:** Inter 400/500/600/700/800 (no 900, so Tailwind `font-black` renders as ExtraBold). Urdu/Sindhi: Scheherazade New, Noto Naskh Arabic, Noto Sans Sindhi. All are already bundled in `app/assets/fonts/`.
- **Scale:** the web sets `html { font-size: 85% }` at phone width, so 1rem = 13.6px. Every rem-based Tailwind value is multiplied by 0.85; literal `text-[11px]` values are not.
- **Colours:** primary `#38b6ff`, hover `#2a9de6`, dark `#1a8fd4`, light `#e6f5ff`; verified green `#7ed957` / `#f2fce8`; emergency red `#dc2626` / `#fef2f2`; text `#0f172a` / `#475569` / `#94a3b8`; surfaces `#ffffff` / `#f8fafc` / `#f1f5f9`; borders `#e2e8f0` / `#f1f5f9`. The theme is forced light.
- **Radius (phone px):** lg 6.8, xl 10.2 (controls), 2xl 13.6, 3xl 20.4, `2rem` 27.2 (feature cards, big buttons), `2.5rem` 34 (modals), full.
- **Shadows:** Tailwind defaults, unscaled; `shadow` for cards, `shadow-2xl` for modals.
- **Signature style:** uppercase micro-labels in ExtraBold with `tracking-widest`; primary buttons with a `#38b6ff → #0f172a` gradient.
- **Toasts:** white, 11px uppercase ExtraBold, 4px left border green `#7ed957` or red `#ff4b4b`, 4 seconds.
- **Component inventory:** navbar and drawer, mobile tab bar, doctor card, elite carousel, banner slider, booking modal (multi-step), receipt, doctor public profile, chat drawer, question board, AI assistant modal, vitals log, feedback modal, address and location pickers, city select, skeleton loaders, form progress, validation summary, breadcrumbs, dashboard stat tiles, analytics charts (Recharts), prescription modal and view, timings editor, clinic forms.

Screen-level mappings are in `docs/web-ui-spec/10`, `11`, `20` and `30`.

---

## 4. Pages by role

**Public / guest** (web route → purpose)

- `/patient` → the patient dashboard is public. Guests can search doctors, view profiles and reviews, and use the AI assistant. Booking, chat, question board, appointments and profile redirect to `/patient/login`.
- `/patient/login`, `/patient/signup`, `/patient/forgot-password`
- `/privacy-policy`, `/terms-of-service`, `/help-center`
- `/`, `/welcome`, `/role-selection` all redirect to `/patient`.

**Patient** (one page, four tabs, many modals)

- Home: search, specialisation chips, quick-help cards, elite carousel, announcements.
- Doctors: discovery with search, city and specialisation filters, location distance.
- Appointments: list by status, cancel, delete from history, receipt, review, prescription.
- Profile: personal details, photo, vitals, sessions.
- Modals: booking, doctor profile, AI assistant, chat, question board, feedback, vitals, emergency.

**Doctor**

- `/doctor/login`, `/doctor/signup` (multi-step with PMDC licence upload), `/doctor/forgot-password`, `/doctor/pending`, `/doctor/rejected`
- `/doctor/home` (stats, recent appointments, banners), `/doctor/appointments`, `/doctor/patients`, `/doctor/chats`, `/doctor/questions`, `/doctor/emergency`, `/doctor/reviews`
- `/doctor/profile`, `/doctor/profile-settings`, `/doctor/settings`, `/doctor/clinics`, `/doctor/clinic-desk`

**Clinic Assistant**

- `/assistant/login`, `/assistant/forgot-password`
- `/assistant/home`, `/assistant/walk-in`, `/assistant/slots`, `/assistant/appointments`, `/assistant/patients`, `/assistant/settings`

**Admin** (web-only, out of scope): `/master-panel/*` with MFA.

---

## 5. Authentication and role logic

- **Token:** JWT (HS256) with `userId`, `role`, `jti`. Returned in the login response body as `token` and also set as a cookie. `requireAuth` reads `Authorization: Bearer` first. Mobile uses Bearer only.
- **CSRF:** skipped for any request with a Bearer header, so mobile is unaffected.
- **Expiry:** `JWT_EXPIRES_IN=24h`. There is no refresh-token endpoint, so a mobile user is logged out every 24 hours (Q5).
- **Sessions:** each login creates an `AuthSession` row keyed by `jti`. Revoked sessions return 401 with `code: SESSION_REVOKED`. Login accepts `deviceLabel` in the body, so the app can identify itself as "DocLink Android". Each role has `GET /sessions`, `DELETE /sessions/:id`, `POST /sessions/revoke-others`.
- **Roles:** `patient`, `doctor`, `assistant`, `admin`, enforced per route by `requirePatient` / `requireDoctor` / `requireAssistant`.
- **Account states the app must handle:** 401 (expired or revoked), 403 with `deleted: true`, 403 with `suspended: true`, 403 inactive assistant, 429 lockout after repeated failed logins.
- **Doctor approval:** login returns 403 with `verificationStatus: 'pending'` or `'rejected'`; the web routes these to the pending and rejected screens.
- **Session restore on web:** read stored role, call the role's profile endpoint, clear the session on 401. The app should do the same.
- **Patient login methods:** email + password; Google (`credential` = Google ID token); Firebase phone (`idToken`), backend only.
- **Response envelope everywhere:** `{ success, message, data?, token?, field?, code? }`.

---

## 6. Business rules confirmed in code

**Booking (`POST /patient/appointments/book`)**

- Body: `doctorId`, `doctorName`, `specialization`, `consultationFee`, `preferredDate`, `preferredTime`, plus optional `duration`, `clinicName`, `city`, `isUrgent`.
- A patient may hold at most 3 active (pending or confirmed) appointments.
- No past dates or past times today; no booking with a doctor who blocked the patient; no booking yourself; no second booking at the same time.
- One patient per slot, enforced atomically by a unique index; a lost race returns 409 "This time slot has just been booked by another patient."
- `isUrgent` is accepted only when the doctor is on emergency duty.

**Status transitions (doctor, `PUT /doctor/appointments/:id/status`)**

- `pending` → `confirmed`, `cancelled` (or `rejected`, stored as cancelled)
- `confirmed` → `completed` (optional `prescription`), `cancelled`
- `cancelled` and `completed` are final. Invalid moves return 409.

**Patient side**

- Cancel: allowed unless already completed or cancelled. Optional `cancellationReason`.
- Delete from history: only cancelled or completed appointments.
- Review: only after `completed`, once per appointment; body `appointmentId`, `rating`, `comment`.

**Assistant (`PUT /clinic/assistant/appointments/:id/status`)** accepts `confirmed`, `completed`, `cancelled`/`rejected`. Note that this handler does not apply the doctor's transition table.

**Doctor assistants:** at most 2 per doctor.

---

## 7. API inventory

Base path `/api`. Auth column: P = public, P+C = public with CAPTCHA, Pt = patient token, Dr = doctor token, As = assistant token. Request fields are taken from the handlers. Response bodies all use the envelope in section 5; field-level response shapes are confirmed only for the handlers I read in full (auth, booking, status change) and will be confirmed per endpoint as each screen is built.

**Patient (`/patient`)**

| Method and path | Auth | Request | Screen |
|---|---|---|---|
| POST `/signup` | P+C | name, email, phone, password, dateOfBirth?, gender? | Signup |
| POST `/login` | P+C | email, password | Login |
| POST `/google-login` | P+C | credential | Login |
| POST `/phone-login` | P+C | idToken | (unused on web) |
| POST `/find-account`, `/send-otp`, `/verify-otp`, `/reset-password` | P (+C on send and reset) | email; email+otp; email+otp+newPassword | Forgot password (email) |
| POST `/verify-phone-reset`, `/reset-password-phone` | P | idToken; idToken+newPassword | Forgot password (phone) |
| POST `/logout` | Pt | – | Drawer |
| GET `/profile` · PUT `/profile` | Pt | name, phone, city, age, gender, bloodGroup | Profile |
| POST `/profile/upload-image` · DELETE `/profile/delete-image` | Pt | multipart `profileImage` | Profile |
| GET/DELETE `/sessions`, POST `/sessions/revoke-others` | Pt | – | Profile |
| GET `/appointments/check` | Pt | – | Dashboard popups |
| POST `/appointments/book` | Pt | section 6 | Booking |
| GET `/appointments` | Pt | – | Appointments |
| PUT `/appointments/:id/cancel` | Pt | cancellationReason? | Appointments |
| DELETE `/appointments/:id` | Pt | – | Appointments |
| POST `/appointments/review` | Pt | appointmentId, rating, comment | Feedback |
| GET `/doctors/:doctorId/slots` | any token | `?clinicId` | Booking |
| GET `/doctors/:doctorId/reviews` | P | – | Doctor profile |
| POST `/ai-recommend` | P | description, userCity, filterType, imageBase64?, imageMimeType?, history, preferredLanguage | AI assistant |
| POST `/ai/help` | P | message, history, preferredLanguage | Help AI |
| POST `/ai/transcribe` | P | multipart `audio` | AI assistant voice |
| POST `/ai/speech` | P | text | Read aloud |
| GET `/announcements` | P | – | Banner |
| GET/POST `/chats`, GET `/chats/:id`, POST `/chats/:id/messages`, POST `/chats/:id/upload` | Pt | multipart `image` for upload | Chat |
| GET/POST `/questions`, GET `/questions/:id`, PUT `/questions/:id/answers/:answerId/helpful`, PUT `/questions/:id/close` | Pt | – | Question board |

**Doctor (`/doctor`)**

| Method and path | Auth | Request | Screen |
|---|---|---|---|
| POST `/signup` | P+C | multipart with `license` file, personal, professional and clinic fields | Signup |
| POST `/login` | P+C | email, password | Login |
| GET `/validate` | P | email, pmdcNumber, phone, cnic, passcode (query) | Signup validation |
| GET `/check-status` | P | email (query) | Pending / rejected |
| POST `/find-account`, `/send-otp`, `/verify-otp`, `/reset-password` | P (+C) | email + pmdcNumber (+ otp, newPassword) | Forgot password |
| POST `/verify-phone-reset`, `/reset-password-phone` | P | idToken, pmdcNumber (+ newPassword) | Forgot password (phone) |
| GET `/approved` | P | search, disease, emergencyNow, specialization, city | Patient discovery |
| GET `/top-rated` | P | – | Patient home carousel |
| GET `/:id` | P | – | Doctor public profile |
| GET/PUT `/profile` | Dr | profile fields | Profile, Profile settings, Clinics |
| PUT `/emergency-availability` | Dr | – | Home |
| POST `/profile/upload-image` · DELETE `/profile/delete-image` | Dr | multipart | Profile |
| GET `/dashboard-stats` | Dr | – | Home |
| GET `/appointments` | Dr | `?status` | Appointments |
| PUT `/appointments/:id/status` | Dr | status, cancellationReason?, prescription? | Appointments |
| DELETE `/appointments/:id` | Dr | – | Appointments |
| GET `/reviews` · DELETE `/reviews/:id` | Dr | – | Reviews |
| GET `/notifications` · PUT `/notifications/read` | Dr | notificationId? | Layout bell |
| GET `/patients` | Dr | – | Patients |
| GET `/ai/status` · POST `/ai/assistant` | Dr | message, history, preferredLanguage, mode | Doctor AI |
| POST `/send-verification-otp`, `/verify-profile-otp` | Dr | otp | Profile settings |
| PUT `/change-password` · PUT `/settings` | Dr | currentPassword, newPassword · emailNotifications, appointmentReminders, profileVisibility | Settings |
| POST `/logout`, sessions endpoints | Dr | – | Settings |
| GET `/announcements` | Dr | – | Banner |
| POST `/clinics/request-deletion`, `/clinics/verify-deletion` | Dr | clinicId, pmdcNumber · clinicId, otp | Clinics |
| GET `/chats`, GET `/chats/:id`, POST `/chats/:id/messages`, POST `/chats/:id/upload`, PUT `/chats/:id/close` | Dr | – | Chats |
| GET `/questions`, `/questions/my-answers`, `/questions/:id`, POST `/questions/:id/answer` | Dr | – | Questions |
| `/emergency/*` (13 endpoints: cases, bids, accept, cancel, call start/end, outcome, my-cases, my-assigned, my-resolutions, my-bids) | Dr | – | Emergency |
| GET `/:id/license` | any token | – | Licence download |

**Clinic (`/clinic`) — defined but not mounted (B2)**

| Method and path | Auth | Request | Screen |
|---|---|---|---|
| POST `/assistant/login`, `/assistant/google-login` | P | email, password · credential | Assistant login |
| POST `/assistant/find-account`, `/send-otp`, `/verify-otp`, `/reset-password` | P | email (+ otp, newPassword) | Assistant forgot password |
| GET `/assistant/profile`, POST `/assistant/logout`, sessions endpoints | As | – | Layout, Settings |
| GET `/assistant/dashboard-stats` | As | – | Home |
| GET `/assistant/appointments` · PUT `/assistant/appointments/:id/status` | As | `?status` · status, cancellationReason | Appointments |
| GET `/assistant/schedule`, `/assistant/slots` | As | `?clinicId` | Slot desk |
| POST `/assistant/appointments/book-slot` | As | patientId, date, time, notes, clinicId | Slot desk |
| POST `/assistant/walk-in` | As | name, phone, email, gender, dateOfBirth, bloodGroup, date, time, clinicId, notes | Walk-in |
| GET `/assistant/patients`, `/patients/lookup`, `/patients/check-phone/:phone`, `/patients/export`, `/assistant/patient-history` | As | – | Patients |
| POST `/assistant/patients/register` | As | name, phone, email, gender, dateOfBirth, bloodGroup | Walk-in |
| PUT `/assistant/change-password` · POST `/assistant/change-password/send-otp` | As | – | Settings |
| GET/POST `/assistants`, PUT `/assistants/:id/toggle`, DELETE `/assistants/:id` | Dr | name, email, password, phone | Doctor clinic desk |
| GET `/patients`, `/patients/check-phone/:phone`, POST `/patients/register` | Dr | – | Doctor clinic desk |

**Realtime (Socket.IO, same host)**

- Auth: `auth.token` in the handshake; the server joins the socket to the user's private room.
- Events received: `chat:message`, `chat:threadUpdated`, `chat:closed`, `chat:read`, `chat:typing`, `board:answer`, `board:questionOpened`, `board:questionClosed`, `emergency:caseOpened`, `emergency:bidAdded`, `emergency:bidAccepted`, `emergency:caseResolved`, `emergency:caseCancelled`, `new-announcement`.
- Event sent: `chat:typing`.
- Limits: 20 KB per packet and a per-socket rate limit.

**Rate limits that affect the app:** 200 requests per 15 minutes on `/api`; 50 per hour on `/doctor/approved`; 30 logins per 15 minutes; 15 signups per hour; 30 AI calls per 15 minutes. The doctor directory limit makes caching the doctor list in the app a requirement, not an optimisation.

---

## 8. State of the existing Flutter app (`app/`)

What is there:

- About 28,000 lines; `flutter analyze` reports no issues (run today).
- Patient UI is extensive and was styled against the web spec: dashboard with four tabs, booking wizard, doctor profile, AI assistant, chat, question board, vitals, feedback, receipt.
- Doctor UI: home, appointments, patients, clinics, profile, settings, pending, rejected.
- Auth screens: patient and doctor login and signup, forgot password.
- Theme, colours, dimensions and fonts already match the web tokens.

What conflicts with the brief:

| Area | Current state | Brief requires |
|---|---|---|
| Fake logins | If the server is unreachable, patient and doctor login succeed with a made-up token and name | No mock data |
| Fallback data | `patient_api_service.dart` is written "offline-first" with local fallbacks for doctors, appointments and AI replies | Report errors, never fake data |
| Token storage | SharedPreferences | flutter_secure_storage |
| Base URL | Hardcoded `localhost:5000` / `10.0.2.2:5000`; `.env.example` exists but is not read | Environment configuration |
| HTTP and state | `http` + Provider | Dio + Riverpod |
| Route guards | None; any route opens without login | Role-based guards |
| Timeouts and retry | 8-second timeout, then falls back silently | Clear error with retry |
| CAPTCHA | Sends `development-bypass-token` | See B4 |
| Realtime | No socket client; chat cannot be live | Web uses Socket.IO |

Real endpoints it calls today: patient login, doctor login, doctor profile, approved and top-rated doctors, slots, reviews, book, list, cancel and delete appointments, AI recommend, doctor dashboard stats, doctor appointments and status change, doctor patients, emergency availability. Signup, forgot password, chat, question board, profile update, review submit, and all assistant and admin screens make no confirmed backend calls.

Screens with no Flutter counterpart yet:

- Doctor: chats, questions, emergency, reviews, clinic desk, profile settings, forgot password.
- Assistant: walk-in, slot desk, appointments, patients, settings, forgot password (home and login exist as static screens).
- Shared: help center, privacy policy, terms.

---

## 9. Open questions for you

**Q1. Existing app: keep or restart?** My recommendation is to keep the existing screens and widgets, because the visual work is done and matched to the web, and replace everything underneath them: new Dio client, Riverpod providers, secure storage, env config, router guards, and removal of every fake login and fallback. The alternative is a clean project built to the brief's structure, reusing widgets by copying them in. The first is faster; the second gives a cleaner feature-first layout.

**Q2. Patient sign-in.** The backend needs email + phone + password to register and email + password to log in. Do you want the app to match the web exactly (email required), or do you want phone-only registration, which needs backend changes to signup and the Patient model?

**Q3. Medication safety checker.** It does not exist. Options: leave it out of the app, or add a backend endpoint (request: list of medication names, optional age; response: interactions with severity and advice). The second is a backend change and a new feature the web does not have.

**Q4. CAPTCHA for mobile (B4).** Is `TURNSTILE_SECRET_KEY` set in production? If yes, the backend needs a mobile path (for example Firebase App Check or Play Integrity) before the app can log anyone in. The universal bypass token should be removed either way.

**Q5. 24-hour sessions.** With no refresh token, app users must log in daily. Accept that, lengthen the token life for mobile, or add a refresh endpoint?

**Q6. Clinic routes (B2).** May I mount `clinicRoutes` in `backend/index.js`? Is the deployed backend built from a different branch?

**Q7. Google sign-in.** The web offers it for patients and assistants. On Android it needs an OAuth client for the app's package and signing key. Include it, or leave Google sign-in web-only for now?

**Q8. Extra web features.** Section 2 lists features the brief does not mention (emergency network, question board, prescriptions, vitals, voice, languages, announcements, sessions). Are all of these in scope for mobile? The Lab Analyzer cannot be built because its endpoint is disabled.

**Q9. Admin screens.** The app has two static admin screens. Remove them, as the brief puts admin out of scope?

**Q10. Secrets (B1).** Do you want me to replace `backend/.env.example` with placeholders now? Rotating the keys is something only you can do in each provider's console.

---

## 10. What was and was not verified

- Verified by reading code: everything in sections 2, 5, 6 and the request columns of section 7.
- Verified by running: `flutter analyze` (clean); the comparison showing `.env.example` equals `.env` (values were compared, not printed).
- Not verified: field-level response shapes for most endpoints; anything against a running backend (I did not start the server, and production was unreachable); the admin API (out of scope); whether the deployed backend matches this repo.
