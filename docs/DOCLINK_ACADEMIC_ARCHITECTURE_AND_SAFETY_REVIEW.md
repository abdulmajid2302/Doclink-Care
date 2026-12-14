# DocLink — Academic System Architecture Design and Clinical Safety Review

> **Document Purpose:** Software Engineering Final Year Project (FYP) Architecture & Clinical Safety Audit  
> **Scope:** Strictly verified against `frontend/`, `app/`, and `backend/` source code.  
> **Technology Exclusions:** Redis and Gemini are excluded per project scope and audit requirements.

---

## PHASE 1: CODEBASE AUDIT

### Component Classification

| Component | Status | Source File Path | Description |
| :--- | :--- | :--- | :--- |
| **Patient Web Portal** | Implemented | `frontend/src/pages/patient/PatientDashboard.jsx` | Multi-tab React 19 SPA for doctor discovery, AI triage, bookings, chats, and profile. |
| **Doctor Web Portal** | Implemented | `frontend/src/pages/doctor/DoctorHome.jsx` | Doctor dashboard for appointments, clinics, live queue, chats, reviews, and emergency duty. |
| **Clinic Assistant Portal** | Implemented | `frontend/src/pages/assistant/AssistantHome.jsx` | Reception/assistant portal for walk-ins, slot desk, and live patient queue. |
| **Admin Web Dashboard** | Implemented | `frontend/src/pages/admin/AdminDashboard.jsx` | Platform governance, doctor verification, review moderation, and broadcasts. |
| **Flutter Mobile App** | Implemented | `app/lib/main.dart`, `app/lib/app.dart` | Cross-platform Flutter app (iOS, Android, Web) using Riverpod & GoRouter. |
| **Node.js / Express 5 Backend** | Implemented | `backend/index.js` | REST API and Socket.IO server with Helmet CSP, CORS, CSRF, and rate limiting. |
| **Authentication & Authorization** | Implemented | `backend/middleware/authMiddleware.js`, `backend/routes/authRoutes.js` | JWT auth, TOTP MFA (`otplib`), Google/Apple OAuth, Firebase OTP, and role guards. |
| **Patient Management** | Implemented | `backend/Controller/patientController.js`, `backend/routes/patientRoutes.js` | Patient registration, profile, appointments, and reviews. |
| **Doctor Management** | Implemented | `backend/Controller/doctorController.js`, `backend/routes/doctorRoutes.js` | Doctor onboarding, PMDC verification, multi-clinic schedules, and 14-day slot engine. |
| **Assistant Management** | Implemented | `backend/Controller/clinicController.js`, `backend/routes/clinicRoutes.js` | Clinic assistant assignment, walk-in booking, and live token queue (`queueController.js`). |
| **AI Symptom & Doctor Matching** | Implemented | `backend/Controller/aiController.js`, `backend/utils/medicalRag.js` | Deterministic emergency red-flag gate, local medical RAG, OpenAI API, and doctor matching. |
| **Medical Image Management** | Implemented | `backend/Controller/chatController.js`, `backend/utils/cloudinary.js` | Multer multipart upload to Cloudinary with MongoDB URL references. |
| **Notification Management** | Implemented | `backend/utils/sendEmail.js`, `backend/package.json` | Email via Nodemailer and SMS/OTP via Twilio & Firebase Admin. |
| **Database Layer (MongoDB)** | Implemented | `backend/Models/*.js`, `backend/config/db.js` | MongoDB with Mongoose 9 ODM across Identity/Security, Clinical/Booking, and Communication domains. |
| **Online Payment Gateway** | Planned | *None* | Consultation fees (`PKR`) are recorded, but no payment gateway SDK is implemented. |
| **Automated Pediatric/Pregnancy Rule Engine** | Partially Implemented | `backend/Controller/aiController.js` | Second-pass safety net checks child dose, elderly, and dengue NSAIDs; formal pregnancy triage rules are Planned. |

---

## PHASE 2: CLINICAL AND SAFETY RESEARCH

| Title | Organization / Journal | Year | Relevant Recommendation | Link |
| :--- | :--- | :--- | :--- | :--- |
| *Ethics and Governance of Artificial Intelligence for Health* | World Health Organization (WHO) | 2021 | Protect human autonomy; AI must support—not replace—clinician/patient decisions; ensure transparency and accountability. | [WHO 2021](https://www.who.int/publications/i/item/9789240029200) |
| *Ethics and governance of artificial intelligence for health: Guidance on large multi-modal models* | World Health Organization (WHO) | 2024 | Mitigate LLM hallucinations, incomplete outputs, and data privacy risks; mandate human oversight and clear limitation disclosures. | [WHO 2024](https://www.who.int/publications/i/item/9789240084759) |
| *Evaluation of symptom checkers for self diagnosis and triage: audit study* | BMJ (Semigran et al.) | 2015 | Symptom checkers are unreliable for definitive self-diagnosis (34% first-listed accuracy) and must not replace clinical evaluation. | [BMJ 2015](https://doi.org/10.1136/bmj.h3480) |
| *Clinical Management of Dengue Fever in Pakistan* | National Institute of Health (NIH) Pakistan / NHSRC | 2020–2024 | Strictly contraindicate Aspirin and NSAIDs (e.g., Ibuprofen) in suspected dengue due to bleeding risk; escalate warning signs immediately. | [NIH Pakistan](https://www.nih.org.pk/) |

---

## PHASE 3: SAFETY REQUIREMENT MAPPING

| Safety Requirement | Enforcement Component | Implementation Status | Research Source |
| :--- | :--- | :--- | :--- |
| **Immediate Emergency Red-Flag Escalation** | `detectEmergency()` regex gate in `backend/Controller/aiController.js` | **Implemented** | Semigran et al. (2015) / WHO (2021) |
| **Clear Non-Diagnostic Decision-Support Disclaimer** | `ai_assistant_modal.dart` & `AIRecordModal.jsx` consent & footer | **Implemented** | WHO (2021, 2024) |
| **Dengue NSAID / Aspirin Contraindication** | Second-pass safety net in `backend/Controller/aiController.js` | **Implemented** | NIH Pakistan Dengue Guidelines |
| **Special-Population Safeguards (Child / Elderly)** | Second-pass safety net in `backend/Controller/aiController.js` | **Implemented** | WHO (2021, 2024) |
| **Special-Population Safeguards (Pregnancy)** | Formal obstetric red-flag & contraindication gate | **Planned** | WHO (2024) |
| **Human Clinical Oversight (Doctor Summary)** | Structured English doctor summary generated for handoff | **Implemented** | WHO (2021) |

---

## PHASE 4: SYSTEM ARCHITECTURE DESIGN

See the 5-layer System Architecture Diagram:
- Mermaid source: [doclink_architecture_v2.mmd](file:///G:/DocLink/docs/doclink_architecture_v2.mmd)
- Vector SVG: [doclink_architecture_v2.svg](file:///G:/DocLink/docs/doclink_architecture_v2.svg)
- High-res PNG: [doclink_architecture_v2.png](file:///G:/DocLink/docs/doclink_architecture_v2.png)

---

## PHASE 5: SYSTEM WORKFLOW DIAGRAMS

### A. AI-Assisted Symptom Understanding and Doctor Matching
```mermaid
sequenceDiagram
    actor Patient
    participant UI as Web / Flutter App
    participant API as Express REST API
    participant Gate as Emergency Red-Flag Gate
    participant AI as OpenAI API + Medical RAG
    participant DB as MongoDB (Clinical & Booking)

    Patient->>UI: Enter symptoms (EN / UR / SD)
    UI->>API: POST /api/patient/ai-recommend
    API->>Gate: Check deterministic red-flag patterns
    alt Red Flag Detected
        Gate-->>UI: Immediate 1122 Emergency Escalation
    else Safe to Assess
        API->>AI: Enrich with medicalRag + OpenAI GPT
        AI-->>API: Follow-up Qs OR Specialty + Urgency + Summary
        Note right of AI: Planned: Formal Pregnancy Safety Gate
        API->>DB: Query verified doctors by specialty & city
        DB-->>API: Ranked matching doctors
        API-->>UI: Return guidance, summary & recommended doctors
    end
```

### B. Patient-to-Doctor Consultation
```mermaid
sequenceDiagram
    actor Patient
    participant UI as Web / Flutter App
    participant API as Consultation & Queue API
    participant DB as MongoDB (Clinical & Booking)
    participant Socket as Socket.IO Server
    actor Doctor

    Patient->>UI: Select slot & confirm booking
    UI->>API: POST /api/patient/appointments/book
    API->>DB: Save Appointment & update QueueCounter
    API->>Socket: Emit appointment/queue update
    Socket-->>Doctor: Real-time notification on Doctor Portal
    Doctor->>API: PUT /api/doctor/appointments/:id/status
    API->>DB: Update status (confirmed / completed + Rx)
    API-->>Patient: Updated status & digital receipt
```

### C. Medical Image Upload and Authorized Access
```mermaid
sequenceDiagram
    actor Patient
    participant UI as Web / Flutter App
    participant API as Express + Multer
    participant Cloud as Cloudinary
    participant DB as MongoDB (Communication)
    actor Doctor

    Patient->>UI: Attach medical image / lab report
    UI->>API: Multipart POST (JWT authenticated)
    API->>Cloud: Upload image via Cloudinary SDK
    Cloud-->>API: Return secure HTTPS image URL
    API->>DB: Store URL reference in ChatMessage / HealthQuestion
    Doctor->>API: Request thread / consultation details (JWT)
    API->>DB: Verify authorization & return image URL
    Doctor->>Cloud: Fetch authorized medical image
```

### D. Authentication and Role-Based Access
```mermaid
sequenceDiagram
    actor User
    participant UI as Web / Flutter App
    participant Auth as Auth & MFA Controller
    participant Ext as Firebase OTP / OAuth
    participant DB as MongoDB (Identity & Security)

    User->>UI: Sign in (Email, Google, Apple, or Phone OTP)
    UI->>Auth: POST /api/auth/*
    opt Federated / Phone Auth
        Auth->>Ext: Verify OAuth token / Firebase OTP
    end
    Auth->>DB: Validate credentials, TrustedDevice & TOTP MFA
    DB-->>Auth: User role (Patient / Doctor / Assistant / Admin)
    Auth-->>UI: Signed JWT + AuthSession
    UI->>UI: Route to Role-Based Dashboard
```

---

## PHASE 6: CONSISTENCY AND VALIDATION REVIEW

| Removed Component / Connection | Reason for Removal |
| :--- | :--- |
| **Redis** | Excluded per strict project technology restriction. |
| **Google Gemini API** | Excluded per strict project technology restriction. |
| **Online Payment Gateway (Stripe/JazzCash)** | Not implemented in `backend/` or `frontend/` (marked as **Planned**). |

---

## PHASE 7: TECHNOLOGY STACK TABLE

| Architecture Layer | Technology | Purpose | Source File |
| :--- | :--- | :--- | :--- |
| **Presentation (Web)** | React 19, Vite 7, Tailwind CSS 4 | Multi-role web portals | `frontend/package.json` |
| **Presentation (Mobile)** | Flutter 3, Riverpod, GoRouter, Dio | Cross-platform mobile app | `app/pubspec.yaml` |
| **Backend API** | Node.js, Express 5, Socket.IO 4.8 | REST API & real-time events | `backend/index.js` |
| **AI Integration** | OpenAI SDK (`openai`), `medicalRag.js` | Symptom triage & RAG | `backend/Controller/aiController.js` |
| **Data Layer** | MongoDB, Mongoose 9 | Persistent data storage | `backend/config/db.js` |
| **External Services** | Cloudinary, Firebase, Nodemailer, Twilio, Google Maps | Media, OTP, notifications, maps | `backend/package.json` |
