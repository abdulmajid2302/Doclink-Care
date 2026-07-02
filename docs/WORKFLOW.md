# DocLink — Platform Workflow

**Document:** Operational workflow  
**Product:** [DocLink](https://doclink.life)  
**Market:** Pakistan

This document describes **how work flows** through DocLink — from patient discovery to appointment completion — across all user roles.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Patient Workflow](#2-patient-workflow)
3. [Doctor Workflow](#3-doctor-workflow)
4. [Clinic Assistant Workflow](#4-clinic-assistant-workflow)
5. [Admin Workflow](#5-admin-workflow)
6. [Appointment Lifecycle](#6-appointment-lifecycle)
7. [AI Discovery Workflow](#7-ai-discovery-workflow)
8. [Verification Workflow](#8-verification-workflow)

---

## 1. Overview

DocLink connects four roles in a single healthcare workflow:

```
Patient  ──discover & book──▶  Doctor  ──manages──▶  Clinic / Schedule
                                    │
                                    ▼
                              Assistant  ──front desk──▶  Walk-ins & slots
                                    │
                                    ▼
                               Admin  ──verifies & governs──▶  Platform
```

| Role | Portal | Primary responsibility |
|------|--------|------------------------|
| **Patient** | `/patient` | Find doctors, book appointments, manage care |
| **Doctor** | `/doctor` | Profile, clinics, schedule, appointments, patients |
| **Assistant** | `/assistant` | Walk-ins, slot desk, clinic appointments |
| **Admin** | Admin panel | Doctor verification, users, analytics, broadcasts |

---

## 2. Patient Workflow

### 2.1 Registration & Login

```
Visit doclink.life
      │
      ▼
Register (email / Google)  OR  Login
      │
      ▼
Complete profile (name, phone, optional details)
      │
      ▼
Patient Dashboard
```

### 2.2 Finding a Doctor

Patients can reach a doctor through **three paths**:

**Path A — AI symptom chat**
```
Open AI MediGenius → Describe symptoms → AI suggests specialty
      → Filtered list of verified doctors → Select doctor
```

**Path B — Manual search**
```
Search by name / specialty / category → Browse results → Select doctor
```

**Path C — Near Me**
```
Allow location → System finds doctors within proximity
      → Sort by distance → Select doctor
```

### 2.3 Booking an Appointment

```
View doctor profile (fee, clinics, reviews, timings)
      │
      ▼
Choose clinic (if multiple) → Pick available date & slot
      │
      ▼
Confirm booking → Receive confirmation
      │
      ▼
Attend appointment → Optional: submit review after visit
```

---

## 3. Doctor Workflow

### 3.1 Registration & Approval

```
Doctor Signup (multi-step)
      │
      ├─ Step 1: Personal info (CNIC, phone, credentials)
      ├─ Step 2: Professional details (PMDC / license upload)
      ├─ Step 3: Clinic type (single or multiple)
      ├─ Step 4: Clinic info (city, fee, location, session duration)
      └─ Step 5: Weekly schedule & terms
      │
      ▼
Status: Pending → Admin reviews application
      │
      ├─ Approved  → Doctor Dashboard (full access)
      └─ Rejected  → Rejection notice with reason
```

### 3.2 Daily Operations

```
Login to Doctor Portal
      │
      ├─ Dashboard        → Today’s appointments & stats
      ├─ Appointments     → Confirm / complete / cancel bookings
      ├─ Patients         → View history, prescriptions, exports
      ├─ Manage Clinics   → Locations, fees, timings, slots
      ├─ Clinic Desk      → Live queue, assistants, schedule
      ├─ Reviews          → Monitor patient feedback
      └─ Settings         → Profile, password, language preference
```

### 3.3 Schedule & Slots

```
Set clinic hours (per day) + session duration (minutes per patient)
      │
      ▼
System auto-calculates daily slots (hours ÷ session length)
      │
      ▼
Doctor may adjust daily cap manually
      │
      ▼
Slots become bookable for patients and assistants
```

---

## 4. Clinic Assistant Workflow

Assistants are created by doctors and operate at the clinic front desk.

```
Assistant Login (/assistant)
      │
      ▼
Home Dashboard — today’s overview
      │
      ├─ Walk-In
      │     Register patient by phone → Book immediate slot
      │
      ├─ Slot Desk
      │     View doctor’s schedule → Book or manage slots
      │
      └─ Appointments
            View list → Update status → Check patient history
```

**Typical walk-in flow:**

```
Patient arrives at clinic (no prior booking)
      │
      ▼
Assistant registers / looks up patient by phone
      │
      ▼
Selects available slot from doctor’s schedule
      │
      ▼
Appointment created → Doctor queue updated
```

---

## 5. Admin Workflow

```
Admin Login (secure panel)
      │
      ├─ Pending Doctors
      │     Review PMDC / license → Approve or Reject
      │
      ├─ Doctors Directory
      │     Suspend · Mark elite · View documents
      │
      ├─ Patients
      │     View · Edit · Suspend · Remove accounts
      │
      ├─ Analytics
      │     Platform usage, growth, bookings
      │
      ├─ Broadcast
      │     Send announcements to users
      │
      └─ Reviews
            Moderate · Remove inappropriate content
```

---

## 6. Appointment Lifecycle

Every appointment moves through a defined status flow:

```
                    ┌─────────────┐
                    │   PENDING   │  ← Patient or assistant books slot
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
        ┌──────────┐ ┌──────────┐ ┌──────────┐
        │CONFIRMED │ │ CANCELLED│ │ (no-show)│
        └────┬─────┘ └──────────┘ └──────────┘
             │
             ▼
        ┌──────────┐
        │COMPLETED │  ← Doctor marks visit done
        └────┬─────┘
             │
             ▼
        Patient may leave a review
```

| Status | Who acts | What happens |
|--------|----------|--------------|
| **Pending** | System | Slot reserved after booking |
| **Confirmed** | Doctor / Assistant | Visit acknowledged |
| **Completed** | Doctor | Consultation finished |
| **Cancelled** | Patient / Doctor | Slot released back to schedule |

Real-time updates are pushed via **Socket.io** to relevant portals.

---

## 7. AI Discovery Workflow

```
Patient opens AI MediGenius
      │
      ▼
Describes symptoms (text or voice)
      │
      ▼
Input sent to Google Gemini for triage
      │
      ▼
AI returns suggested medical specialty(ies)
      │
      ▼
Backend queries verified doctors matching specialty + location
      │
      ▼
Patient sees curated doctor list → proceeds to booking workflow
```

**Supporting AI services**

| Step | Service | Purpose |
|------|---------|---------|
| Symptom analysis | Google Gemini | Map symptoms to specialty |
| Grounded answers | OpenAI + medical dataset | RAG-based help and context |
| Voice | OpenAI | Transcription and text-to-speech |

> AI output is **guidance only**, not a medical diagnosis. Patients always choose their doctor and book through the standard flow.

---

## 8. Verification Workflow

Trust is enforced before a doctor appears in patient search:

```
Doctor submits signup + PMDC number or license document
      │
      ▼
Application stored → Status: Pending
      │
      ▼
Admin opens pending queue
      │
      ├─ Validates PMDC / reviews uploaded license (Cloudinary)
      │
      ├─ APPROVE → Doctor visible in discovery · Can receive bookings
      │
      └─ REJECT  → Doctor notified · Not listed publicly
```

Only **approved** doctors appear in patient search, AI recommendations, and Near Me results.

---

## Summary

| Workflow | Start | End |
|----------|-------|-----|
| **Patient** | Register / login | Book → attend → review |
| **Doctor** | Signup → admin approval | Manage clinics → serve patients |
| **Assistant** | Login at clinic | Walk-ins & slot management |
| **Admin** | Login to panel | Verify doctors · govern platform |
| **Appointment** | Slot booked | Completed or cancelled |
| **AI** | Symptom input | Doctor list for booking |
| **Verification** | Doctor applies | Admin approves or rejects |

---

<p align="center">
  <strong>DocLink</strong> — Verified care, intelligent discovery, seamless booking.
</p>
