# DocLink — Complete System Guide

**Product:** [DocLink](https://doclink.life)  
**Market:** Pakistan  
**Stack:** React (Vite) · Node.js / Express · MongoDB · Socket.io · OpenAI

This document is the **master reference** for how DocLink works from top to bottom: user roles, what each role can do, database schemas, and how data flows through the system.

**Related docs:** [WORKFLOW.md](./WORKFLOW.md) (operational flows) · [ARCHITECTURE.md](./ARCHITECTURE.md) (tech stack)

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [User Roles & Portals](#2-user-roles--portals)
3. [What Each Role Can Do](#3-what-each-role-can-do)
4. [Database Collections (Schemas)](#4-database-collections-schemas)
5. [How Collections Connect](#5-how-collections-connect)
6. [Email & Account Rules](#6-email--account-rules)
7. [Appointment & Slot Engine](#7-appointment--slot-engine)
8. [Authentication & Sessions](#8-authentication--sessions)
9. [API Route Map](#9-api-route-map)
10. [End-to-End Flows](#10-end-to-end-flows)

---

## 1. System Overview

DocLink is a healthcare platform that connects **patients** with **verified doctors** in Pakistan. It supports:

- Online doctor discovery (search, Near Me, AI symptom assistant)
- Appointment booking with hybrid slot management
- Doctor clinic management (multi-clinic, schedule, prescriptions)
- Clinic front-desk operations via **assistants**
- Platform governance via **admin**

### High-level architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                          │
│  /patient  ·  /doctor/*  ·  /assistant/*  ·  /master-panel/*    │
└────────────────────────────┬────────────────────────────────────┘
                             │ REST API + JWT cookies
                             │ Socket.io (real-time)
┌────────────────────────────▼────────────────────────────────────┐
│                   BACKEND (Express / Node.js)                    │
│  /api/patient  ·  /api/doctor  ·  /api/clinic  ·  /{admin-path} │
└────────────────────────────┬────────────────────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        ▼                    ▼                    ▼
   MongoDB              Cloudinary            OpenAI
 (11 collections)    (images/docs)      (AI + RAG + voice)
```

### MongoDB collections (11)

| Collection | Purpose |
|------------|---------|
| `patients` | Patient accounts |
| `doctors` | Doctor accounts + embedded clinics & schedules |
| `clinicassistants` | Front-desk staff linked to one doctor |
| `admins` | Platform administrators |
| `appointments` | Bookings between patient & doctor |
| `reviews` | Patient ratings for doctors |
| `announcements` | Admin broadcasts |
| `authsessions` | Active login sessions (JWT `jti`) |
| `auditlogs` | Immutable security audit trail |
| `blockedpatients` | Doctor-specific patient block list |
| `medicaldiseases` | AI RAG medical knowledge base |

---

## 2. User Roles & Portals

| Role | Collection | Frontend portal | API prefix |
|------|------------|-----------------|------------|
| **Patient** | `Patient` | `/patient` | `/api/patient` |
| **Doctor** | `Doctor` | `/doctor/home`, `/doctor/*` | `/api/doctor` |
| **Assistant** | `ClinicAssistant` | `/assistant/*` | `/api/clinic/assistant/*` |
| **Admin** | `Admin` | `/master-panel/*` (obscure path) | `/{ADMIN_PATH}` (default `/master-panel`) |

> **Note:** `/admin` is a **decoy** — it redirects to `/patient`. Real admin UI lives at `/master-panel` (or env `ADMIN_PATH`).

### Role separation

- Each role has its **own MongoDB collection** and **own login**.
- JWT tokens include `role` + `userId` — middleware loads the correct model.
- **Dual-role:** Same email can exist as both **Doctor** and **Patient** (separate accounts, separate passwords).
- **Assistant email:** Cannot match any **doctor** email; **can** match a **patient** email.

---

## 3. What Each Role Can Do

### 3.1 Patient (`/patient`)

| Feature | Description |
|---------|-------------|
| **Register / Login** | Email + password, Google OAuth, phone login |
| **Profile** | Name, phone, DOB, gender, blood group, profile image |
| **Find doctors** | Search, categories, Near Me (GPS), AI MediGenius |
| **View doctor profile** | Fees, clinics, timings, reviews, slots |
| **Book appointment** | Pick clinic, date, time slot |
| **Manage appointments** | View, cancel, delete history |
| **Reviews** | Rate doctor after completed visit |
| **AI MediGenius** | Symptom chat, voice input, image analysis, help AI |
| **Announcements** | Read admin broadcasts targeted to patients |
| **Sessions** | View/revoke active login sessions |
| **Password recovery** | Email OTP or phone reset |

**Key routes:** `/patient`, `/patient/login`, `/patient/signup`

---

### 3.2 Doctor (`/doctor/*`)

| Page / Feature | Description |
|----------------|-------------|
| **Signup (multi-step)** | Personal info → PMDC/license → clinic(s) → schedule |
| **Pending / Rejected** | Shown until admin approves application |
| **Dashboard** | Today's stats, recent appointments, analytics |
| **Appointments** | Confirm, complete, cancel, reschedule, delete |
| **Prescriptions** | Write prescription on completed visit, download PDF |
| **Patients** | View linked patients, history, details modal |
| **Manage Clinics** | Multiple clinics: name, city, address, fee, timings |
| **Weekly Schedule** | Morning / Evening / Night sessions per day |
| **Hybrid slots** | Set **Max patients** per session OR leave Auto |
| **Clinic Desk** | Live queue, today's patients, assistant management |
| **Assistants** | Create, activate/deactivate, delete clinic staff accounts (**max 2 per doctor**, doctor-only) |
| **Reviews** | View patient feedback |
| **Profile & Settings** | Bio, image, password, notifications, visibility |
| **Emergency duty** | Toggle live emergency availability |
| **Doctor AI** | In-portal AI for clinic/practice questions |
| **Notifications** | New appointment requests |

**Verification gate:** Only doctors with `verificationStatus: 'approved'` and `isApproved: true` appear in patient search.

**Key routes:** `/doctor/home`, `/doctor/appointments`, `/doctor/patients`, `/doctor/clinics`, `/doctor/clinic-desk`

---

### 3.3 Clinic Assistant (`/assistant/*`)

Assistants are **created by doctors** and tied to one doctor via `doctorId`. They run the clinic front desk.

| Page / Feature | Description |
|----------------|-------------|
| **Login** | Email + password or Google (email must be pre-registered by doctor) |
| **Home** | Today's overview and quick stats |
| **Walk-In** | Register new patient by phone → pick slot → book immediately |
| **Slot Desk** | View doctor schedule, book slots for patients |
| **Appointments** | List, update status (confirm/complete/cancel) |
| **Patients** | Lookup, register, export, view history |
| **Settings** | Change password (OTP verified) |

**Key routes:** `/assistant/home`, `/assistant/walk-in`, `/assistant/slots`, `/assistant/appointments`, `/assistant/patients`

---

### 3.4 Admin (`/master-panel/*`)

| Page / Feature | Description |
|----------------|-------------|
| **Dashboard** | Platform stats overview |
| **Pending Doctors** | Review signup applications |
| **Verify / Reject** | Approve PMDC + license; set rejection reason |
| **Doctors directory** | Suspend, elite badge, edit, delete, view license |
| **Patients** | View, edit, suspend, delete |
| **Analytics** | Growth, appointments, usage charts |
| **Broadcast** | Create announcements (all / doctors / patients) |
| **Reviews** | Moderate, delete, add manual reviews |
| **Security** | Read-only audit logs |
| **MFA** | TOTP two-factor authentication for admin login |

**Key routes:** `/master-panel/dashboard`, `/master-panel/doctors`, `/master-panel/patients`, `/master-panel/security`

---

## 4. Database Collections (Schemas)

### 4.1 Patient (`patients`)

```javascript
{
  name: String,              // required
  email: String,             // required, unique, lowercase
  password: String,          // required, min 6, bcrypt hashed
  phone: String,             // unique, sparse
  role: 'patient' | 'deleted_patient',
  dateOfBirth: Date,
  gender: 'male' | 'female' | 'other',
  bloodGroup: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-',
  profilePicture: { filename, path, mimetype },
  profileImage: String,      // Cloudinary URL
  lastLogin: Date,
  otp, otpExpiry, otpAttempts,   // password recovery
  googleId: String,
  registeredByDoctor: ObjectId → Doctor,    // clinic-registered patient
  registeredByAssistant: ObjectId → ClinicAssistant,
  createdVia: 'self' | 'clinic_assistant' | 'google',
  mustChangePassword: Boolean,
  isSuspended: Boolean,
  suspendedReason: String,
  isDeleted: Boolean,
  deletedAt: Date,
  createdAt, updatedAt      // timestamps
}
```

---

### 4.2 Doctor (`doctors`)

Doctors store **profile**, **professional info**, and **embedded clinic array**.

```javascript
{
  // Personal
  name: String,
  email: String,             // unique
  phone: String,             // unique, required
  idType: 'cnic' | 'passcode',
  cnic: String,              // 13 digits, unique sparse
  passcode: String,          // unique sparse
  password: String,          // min 8, uppercase+lowercase+number
  gender: 'male' | 'female',
  dob: Date,                 // age 23–80 on signup

  // Professional
  specialization: String,
  experience: Number,        // 0–50 years
  visitDuration: Number,     // default 30 min (profile-level)
  pmdcNumber: String,      // unique sparse
  bio: String,               // min 150 chars on signup
  emergencyService: Boolean,
  emergencyAvailableNow: Boolean,
  profileImage: String,
  verificationDocument: {
    type: 'license' | 'pmdc',
    filename, path, mimetype, uploadedAt
  },

  // Clinics (embedded sub-documents)
  clinics: [{
    clinicName: String,
    consultationFee: Number,   // 500–100,000 PKR
    city: String,
    address: String,
    coordinates: { type: 'Point', coordinates: [lng, lat] },
    visitDuration: Number,     // per-clinic override (5–60 min)
    timings: {                  // weekly schedule — see §7
      monday: { isAvailable, start, end, slotLimit, blocks: {
        morning:  { enabled, start, end, slotLimit },
        evening:  { enabled, start, end, slotLimit },
        night:    { enabled, start, end, slotLimit }
      }},
      // ... tuesday through sunday
    },
    isDeleted: Boolean
  }],

  // Legacy single-clinic fields (backward compat)
  clinicName, consultationFee, city, address, coordinates, timings,

  // Account status
  isVerified: Boolean,
  isApproved: Boolean,
  verificationStatus: 'pending' | 'approved' | 'rejected',
  rejectionReason: String,
  verificationNotes: String,
  verifiedAt, verifiedBy → Admin,
  rejectedAt, rejectedBy → Admin,
  isSuspended: Boolean,
  suspendedReason: String,
  isDeleted: Boolean,
  deletedAt: Date,
  role: 'doctor',

  // Settings
  settings: {
    emailNotifications: Boolean,
    appointmentReminders: Boolean,
    profileVisibility: 'public' | 'private'
  },

  // Cached discovery fields
  rating: Number,
  numReviews: Number,
  isElite: Boolean,          // admin-promoted badge

  // OTP fields
  otp, otpExpiry, otpAttempts,
  clinicDeletionOTP, clinicDeletionOTPExpiry,
  profileUpdateVerifiedAt: Date,

  registrationIP, userAgent, termsAccepted,
  createdAt, updatedAt
}
```

---

### 4.3 ClinicAssistant (`clinicassistants`)

```javascript
{
  name: String,
  email: String,             // unique; cannot match doctor email
  password: String,          // min 6, bcrypt
  phone: String,
  doctorId: ObjectId → Doctor,   // required — owning doctor
  role: 'assistant',
  isActive: Boolean,
  isDeleted: Boolean,
  deletedAt: Date,
  googleId: String,          // unique sparse
  otp, otpExpiry, otpAttempts,
  createdAt, updatedAt
}
```

---

### 4.4 Admin (`admins`)

```javascript
{
  name: String,
  email: String,             // unique
  password: String,
  role: 'admin',
  mfaEnabled: Boolean,
  mfaSecret: String,         // select: false
  mfaPendingSecret: String,
  mfaBackupCodes: [String],
  createdAt, updatedAt
}
```

---

### 4.5 Appointment (`appointments`)

Central booking record linking patient and doctor.

```javascript
{
  patientId: ObjectId → Patient,
  doctorId: ObjectId → Doctor,
  patientName, patientEmail, patientPhone,
  doctorName, specialization,
  consultationFee: Number,
  appointmentDate: Date,     // set when confirmed
  appointmentTime: String,
  preferredDate: Date,       // chosen at booking
  preferredTime: String,
  duration: Number,          // minutes
  clinicName: String,
  city: String,
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed',
  notes: String,
  cancellationReason: String,
  cancelledBy: 'patient' | 'doctor' | 'admin',
  isRead: Boolean,
  isDeletedByDoctor: Boolean,
  prescription: {
    symptoms, diagnosis,
    medicines: [{ name, dosage, duration, timing }],
    additionalNotes,
    prescribedAt: Date
  },
  isReviewed: Boolean,
  bookedVia: 'patient' | 'clinic_assistant' | 'doctor',
  isUrgent: Boolean,
  slotKey: String,           // unique partial index — prevents double booking
  confirmedAt, cancelledAt,
  createdAt, updatedAt
}
```

**Slot key format:** `{doctorId}|{YYYY-MM-DD}|{time}|{clinicName}` — active only for `pending` / `confirmed`.

---

### 4.6 Review (`reviews`)

```javascript
{
  doctorId: ObjectId → Doctor,
  patientId: ObjectId → Patient,       // optional for manual reviews
  appointmentId: ObjectId → Appointment, // unique sparse
  rating: Number,          // 1–5
  comment: String,
  isManual: Boolean,       // admin-created
  manualPatientName: String,
  manualPatientImage: String,
  createdAt, updatedAt
}
```

---

### 4.7 Announcement (`announcements`)

```javascript
{
  title: String,
  message: String,
  target: 'all' | 'doctors' | 'patients',
  type: 'info' | 'warning' | 'success' | 'urgent',
  createdBy: ObjectId → Admin,
  isActive: Boolean,
  expiresAt: Date,           // default 7 days
  createdAt, updatedAt
}
```

---

### 4.8 AuthSession (`authsessions`)

```javascript
{
  userId: ObjectId,
  role: 'patient' | 'doctor' | 'admin' | 'assistant',
  jti: String,               // unique JWT ID
  deviceLabel: String,
  userAgent: String,
  ip: String,
  lastActiveAt: Date,
  expiresAt: Date,
  revokedAt: Date,           // null = active
  createdAt, updatedAt
}
```

---

### 4.9 AuditLog (`auditlogs`)

Append-only, immutable security log.

```javascript
{
  action: String,            // e.g. 'assistant.login.success'
  success: Boolean,
  actorId: ObjectId,
  actorRole: String,
  actorEmail: String,
  targetType: String,
  targetId: ObjectId,
  ip, userAgent,
  metadata: Mixed,
  createdAt                   // no updatedAt
}
```

---

### 4.10 BlockedPatient (`blockedpatients`)

```javascript
{
  doctorId: String → Doctor,
  patientId: String → Patient,
  rejectionCount: Number,
  isBlocked: Boolean,
  blockedAt: Date,
  createdAt, updatedAt
}
// Unique compound index: (doctorId, patientId)
```

---

### 4.11 MedicalDisease (`medicaldiseases`)

AI RAG knowledge base for symptom matching.

```javascript
{
  disease: String,           // unique
  symptoms: [String],
  severity: 'low' | 'medium' | 'high',
  description: String,
  recommended_doctor: String,  // specialty name
  embedding: [Number],       // OpenAI vector
  createdAt, updatedAt
}
```

---

## 5. How Collections Connect

```
                    ┌──────────┐
                    │  Admin   │
                    └────┬─────┘
                         │ verifies / suspends
                         ▼
┌──────────┐      ┌──────────┐      ┌─────────────────┐
│ Patient  │◄────►│Appointment│◄────►│     Doctor      │
└────┬─────┘      └─────┬────┘      └────────┬────────┘
     │                  │                     │
     │ writes           │ has prescription    │ owns
     ▼                  │                     ▼
┌──────────┐            │              ┌─────────────────┐
│  Review  │────────────┘              │ ClinicAssistant │
└──────────┘   links doctor+patient   └─────────────────┘
                                              │
                                              │ creates walk-in
                                              ▼
                                        Patient (registeredByDoctor)

Doctor.clinics[] ──embedded──► timings / slots (no separate Clinic collection)
AuthSession ──tracks──► any logged-in user (userId + role)
BlockedPatient ──blocks──► patient for specific doctor
Announcement ──broadcast──► patients and/or doctors
MedicalDisease ──feeds──► AI RAG (no direct user link)
AuditLog ──records──► all sensitive actions
```

### Key relationships

| From | To | Relationship |
|------|----|--------------|
| Appointment | Patient, Doctor | Many-to-one each |
| Review | Doctor, Patient, Appointment | Many-to-one |
| ClinicAssistant | Doctor | Many assistants → one doctor |
| Patient | Doctor | Optional `registeredByDoctor` (clinic registration) |
| Doctor | Admin | `verifiedBy` / `rejectedBy` on approval |
| Announcement | Admin | `createdBy` |
| AuthSession | Any user | `userId` + `role` polymorphic |

---

## 6. Email & Account Rules

Each role lives in a **separate collection**. Email rules:

| Combination | Allowed? |
|-------------|----------|
| Doctor + Patient (same email) | ✅ Yes — dual-role (separate accounts & passwords) |
| Doctor + Assistant (same email) | ❌ No |
| Patient + Assistant (same email) | ✅ Yes |
| Any role + Admin (same email) | ❌ No |

**Implementation:** `backend/utils/emailCheck.js`
- `isEmailAllowedForAssistant()` — blocks doctor/admin/other-assistant; allows patient email
- Doctor signup validation allows existing patient email (dual-role)

---

## 7. Appointment & Slot Engine

**File:** `backend/utils/slotEngine.js`  
**UI:** `frontend/src/components/doctor/TimingsSection.jsx`

### Schedule structure

Each clinic has a **weekly timings** object. Each day supports up to three optional sessions:

- **Morning** · **Evening** · **Night**

Each session block:

```javascript
{
  enabled: Boolean,
  start: '09:00',    // HH:mm
  end: '12:00',
  slotLimit: Number | ''   // '' = auto mode
}
```

### Hybrid slot logic

| Mode | When | Slot count |
|------|------|------------|
| **Auto** | `slotLimit` is empty | `(end − start) ÷ visitDuration` |
| **Custom** | Doctor sets Max patients | Uses exact number; times compressed to fit window |

When custom count exceeds time-based auto count, the engine **compresses slot spacing** so all patients fit within clinic hours.

### Booking guard

- `slotKey` on Appointment prevents two active bookings for same doctor + date + time + clinic
- Statuses holding a slot: `pending`, `confirmed`
- Cancelled/completed appointments release the slot

---

## 8. Authentication & Sessions

### Flow

```
Login → JWT issued (userId, role, jti, [mfaVerified for admin])
      → HTTP-only cookie
      → AuthSession row created
      → Middleware requireAuth loads correct model by role
```

### Middleware roles

| Middleware | Allows |
|------------|--------|
| `requireAuth` | Any valid JWT + active session |
| `requirePatient` | role = patient |
| `requireDoctor` | role = doctor, not suspended/deleted |
| `requireAssistant` | role = assistant, isActive |
| `requireAdmin` | role = admin, MFA verified if enabled |

### Security layers

- bcrypt password hashing (all user collections)
- CSRF protection on mutating routes
- Rate limiting (login, OTP, AI, scraper protection on doctor list)
- Helmet, mongo sanitize, XSS clean
- Admin MFA (TOTP + backup codes)
- Immutable audit logs

---

## 9. API Route Map

### Patient — `/api/patient`

| Method | Route | Auth | Purpose |
|--------|-------|------|---------|
| POST | `/signup`, `/login`, `/google-login` | Public | Register / login |
| GET | `/profile` | Patient | Get profile |
| PUT | `/profile` | Patient | Update profile |
| POST | `/appointments/book` | Patient | Book slot |
| GET | `/appointments` | Patient | List appointments |
| PUT | `/appointments/:id/cancel` | Patient | Cancel |
| GET | `/doctors/:doctorId/slots` | Auth | Available slots |
| POST | `/ai-recommend` | Public* | AI symptom assistant |
| POST | `/ai/help`, `/ai/transcribe`, `/ai/speech` | Public* | Help AI, voice |
| GET | `/announcements` | Auth | Patient broadcasts |

### Doctor — `/api/doctor`

| Method | Route | Auth | Purpose |
|--------|-------|------|---------|
| POST | `/signup` | Public | Multi-step registration |
| GET | `/approved`, `/top-rated` | Public | Discovery lists |
| GET | `/profile`, `/dashboard-stats` | Doctor | Profile & stats |
| PUT | `/profile` | Doctor | Update profile & clinics |
| GET | `/appointments` | Doctor | List appointments |
| PUT | `/appointments/:id/status` | Doctor | Confirm/complete/cancel |
| GET | `/patients` | Doctor | Patient list |
| POST | `/ai/assistant` | Doctor | Doctor AI chat |
| GET | `/announcements` | Doctor | Doctor broadcasts |

### Clinic — `/api/clinic`

| Method | Route | Auth | Purpose |
|--------|-------|------|---------|
| POST | `/assistant/login` | Public | Assistant login |
| GET | `/assistant/profile` | Assistant | Profile |
| POST | `/assistant/walk-in` | Assistant | Register + book walk-in |
| GET | `/assistant/slots` | Assistant | Doctor's slots |
| POST | `/assistant/appointments/book-slot` | Assistant | Book for patient |
| GET | `/assistants` | Doctor | List assistants |
| POST | `/assistants` | Doctor | Create assistant |
| POST | `/patients/register` | Doctor/Assistant | Register clinic patient |

### Admin — `/{ADMIN_PATH}` (default `/master-panel`)

| Method | Route | Auth | Purpose |
|--------|-------|------|---------|
| POST | `/login`, `/mfa/verify-login` | Public | Admin login + MFA |
| GET | `/dashboard/stats` | Admin | Platform stats |
| GET | `/doctors/pending` | Admin | Pending applications |
| PUT | `/doctors/verify/:id` | Admin | Approve doctor |
| PUT | `/doctors/reject/:id` | Admin | Reject doctor |
| GET | `/patients/all` | Admin | All patients |
| POST | `/announcements` | Admin | Create broadcast |
| GET | `/audit-logs` | Admin | Security audit trail |

---

## 10. End-to-End Flows

### Flow A — Patient books online

```
1. Patient registers (Patient collection)
2. Searches / uses AI → finds approved Doctor
3. GET /doctors/:id/slots → slotEngine reads Doctor.clinics[].timings
4. POST /appointments/book → Appointment created (status: pending, slotKey set)
5. Socket.io notifies doctor
6. Doctor confirms → status: confirmed
7. Visit done → Doctor marks completed + optional prescription
8. Patient submits Review
```

### Flow B — Walk-in at clinic

```
1. Assistant logs in (ClinicAssistant collection)
2. Patient arrives → Assistant looks up / registers Patient
   (Patient.registeredByDoctor / registeredByAssistant set)
3. Assistant picks slot → Appointment (bookedVia: clinic_assistant)
4. Doctor sees patient in Clinic Desk live queue
5. Same lifecycle: confirm → complete → prescription
```

### Flow C — Doctor onboarding

```
1. Doctor signs up → Doctor (verificationStatus: pending)
2. Admin reviews PMDC + license in /master-panel/doctors
3. Admin approves → verificationStatus: approved, isApproved: true
4. Doctor appears in patient discovery
5. Doctor sets clinics + hybrid schedule
6. Doctor optionally creates ClinicAssistant accounts
```

### Flow D — Dual-role user (doctor who is also a patient)

```
1. user@email.com registers as Patient
2. Same person registers as Doctor with user@email.com → allowed
3. Two separate documents, two passwords, two JWT roles
4. Cannot use same email for Assistant if they are the Doctor
```

---

## Quick Reference

| Question | Answer |
|----------|--------|
| Where are clinics stored? | Embedded in `Doctor.clinics[]` — no separate Clinic collection |
| Where are prescriptions stored? | Embedded in `Appointment.prescription` |
| How are slots calculated? | Hybrid: custom Max OR auto from hours ÷ visit duration |
| Who can book appointments? | Patient (online), Assistant (walk-in/slot desk), Doctor (portal) |
| Who verifies doctors? | Admin only |
| Can assistant = doctor email? | No |
| Can assistant = patient email? | Yes |
| Can doctor = patient email? | Yes (dual-role) |
| What prevents double booking? | Unique partial index on `Appointment.slotKey` |
| Where is AI medical data? | `MedicalDisease` collection + OpenAI embeddings |

---

<p align="center">
  <strong>DocLink System Guide</strong> — Complete reference for roles, schemas, and data flow.<br>
  For step-by-step workflows see <a href="./WORKFLOW.md">WORKFLOW.md</a>.
</p>
