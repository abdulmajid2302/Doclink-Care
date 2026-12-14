# DocLink – Advanced Healthcare Ecosystem: System Architecture Design

> **Document Purpose:** Academic & Technical System Architecture Specification for Final Year Project (FYP) Evaluation  
> **Codebase Basis:** Verified directly against `frontend/` (React 19 + Vite), `app/` (Flutter 3 / Dart), and `backend/` (Node.js + Express 5 + MongoDB).

---

## 1. Main System Architecture Diagram (5-Layer Enterprise View)

```mermaid
flowchart TB
    %% Healthcare-inspired styling
    classDef layer fill:#F8FAFC,stroke:#CBD5E1,stroke-width:1.5px,color:#0F172A
    classDef client fill:#E0F2FE,stroke:#38B6FF,stroke-width:1.5px,color:#0F172A
    classDef service fill:#FFFFFF,stroke:#1E88E5,stroke-width:1.5px,color:#0F172A
    classDef ai fill:#ECFDF5,stroke:#10B981,stroke-width:1.5px,color:#065F46
    classDef db fill:#0F172A,stroke:#334155,stroke-width:1.5px,color:#FFFFFF
    classDef ext fill:#F1F5F9,stroke:#64748B,stroke-width:1.5px,stroke-dasharray: 4 2,color:#0F172A

    subgraph L1["Layer 1: Presentation Layer (Multi-Role Clients)"]
        direction LR
        PWeb["Patient Web App<br/>(React 19 + Vite + Tailwind)"]:::client
        DWeb["Doctor Web Portal<br/>(React 19 + Recharts)"]:::client
        AWeb["Clinic Assistant Portal<br/>(React 19)"]:::client
        AdWeb["Admin Web Dashboard<br/>(React 19)"]:::client
        FApp["Flutter Mobile App<br/>(iOS / Android / Web — Implemented)"]:::client
    end

    subgraph L2["Layer 2: Application & Backend Layer (Node.js / Express 5)"]
        direction TB
        Gateway["REST API & Socket.IO Server<br/>(Helmet, CORS, CSRF, Rate Limiting, AuditLog)"]:::service
        subgraph Services["Core Domain Controllers"]
            direction LR
            AuthSvc["Auth, MFA & Device<br/>(JWT, TOTP, OAuth)"]:::service
            PatSvc["Patient & Booking<br/>(Appointments, Slots)"]:::service
            DocSvc["Doctor & Queue<br/>(Clinics, Live Queue)"]:::service
            ChatSvc["Chat & Q&A Board<br/>(Socket.IO + Multer)"]:::service
            EmergSvc["Emergency Triage<br/>(Cases & Bidding)"]:::service
        end
        Gateway --> AuthSvc & PatSvc & DocSvc & ChatSvc & EmergSvc
    end

    subgraph L3["Layer 3: Artificial Intelligence Layer (Decision-Support Only)"]
        direction LR
        AICtrl["AI Controller<br/>(aiController / doctorAiController)"]:::ai
        EmergGate["Deterministic Red-Flag Gate<br/>(EN / Urdu / Sindhi Regex)"]:::ai
        RAG["Medical & Platform RAG<br/>(medicalRag + aiKnowledge)"]:::ai
        LLM["LLM Reasoning & Safety Review<br/>(OpenAI + Google Gemini)"]:::ai
        AICtrl --> EmergGate --> RAG --> LLM
    end

    subgraph L4["Layer 4: Data Layer (MongoDB + Mongoose 9)"]
        direction LR
        DB_Users[("Users & Auth<br/>Patient, Doctor, Admin,<br/>ClinicAssistant, AuthSession,<br/>TrustedDevice, DeviceChallenge")]:::db
        DB_Clin[("Clinical & Bookings<br/>Appointment, QueueCounter,<br/>Review, MedicalDisease")]:::db
        DB_Comm[("Communication & Ops<br/>ChatThread, ChatMessage,<br/>HealthQuestion, QuestionAnswer,<br/>EmergencyCase, EmergencyBid, AuditLog")]:::db
    end

    subgraph L5["Layer 5: External Services & Integrations"]
        direction LR
        OpenAI["OpenAI API<br/>(GPT + Vision)"]:::ext
        Gemini["Google Generative AI<br/>(Gemini)"]:::ext
        Cloud["Cloudinary<br/>(Medical Images)"]:::ext
        Firebase["Firebase Admin & Auth<br/>(Phone OTP / Push)"]:::ext
        OAuth["Google & Apple OAuth<br/>(Identity)"]:::ext
        Comms["Nodemailer & Twilio<br/>(Email / SMS)"]:::ext
        Maps["Google Maps API<br/>(Clinic Geolocation)"]:::ext
        Redis["Redis<br/>(Distributed Rate Limiting)"]:::ext
    end

    %% Cross-layer connections
    PWeb & DWeb & AWeb & AdWeb & FApp -->|"HTTPS (REST) / WSS (Socket.IO)"| Gateway
    PatSvc -->|"Symptom & Matching"| AICtrl
    AuthSvc --> DB_Users
    PatSvc & DocSvc --> DB_Clin
    ChatSvc & EmergSvc --> DB_Comm

    LLM -->|"HTTPS / JSON"| OpenAI & Gemini
    ChatSvc & PatSvc -->|"Multipart Upload"| Cloud
    AuthSvc --> Firebase & OAuth & Comms
    Gateway --> Redis
    PWeb & FApp --> Maps
```

---

## 2. AI Integration Architecture (Decision-Support Pipeline)

> **Clinical Safety Disclaimer:** The DocLink AI layer is strictly a **clinical decision-support and triage routing tool**. It does not provide a medical diagnosis or replace a licensed physician.

```mermaid
flowchart LR
    classDef input fill:#E0F2FE,stroke:#38B6FF,color:#0F172A
    classDef gate fill:#FEE2E2,stroke:#EF4444,color:#991B1B
    classDef ai fill:#ECFDF5,stroke:#10B981,color:#065F46
    classDef db fill:#0F172A,stroke:#334155,color:#FFFFFF

    User["Patient Symptom Input<br/>(Text / Voice / Image<br/>EN, UR, SD)"]:::input
    Gate{"Deterministic<br/>Emergency Gate<br/>(Regex Patterns)"}:::gate
    EmergOut["Immediate 1122<br/>Emergency Escalation"]:::gate
    RAG["Medical & Platform RAG<br/>(extractSymptoms +<br/>searchMedicalData)"]:::ai
    LLM["OpenAI / Gemini LLM<br/>(3-6 Follow-up Questions<br/>+ GP-First Routing)"]:::ai
    Safety["Second-Pass Safety Review<br/>(Child Dose, Elderly,<br/>Dengue NSAID Guard)"]:::ai
    Match[("MongoDB Doctor<br/>Specialty & City Match")]:::db
    Result["Recommended Doctors +<br/>Urgency + Doctor Summary"]:::input

    User --> Gate
    Gate -->|"Red Flag Detected"| EmergOut
    Gate -->|"Safe to Assess"| RAG
    RAG --> LLM --> Safety --> Match --> Result
```

---

## 3. Core System Workflows

### Workflow A: Patient → AI → Doctor Recommendation
1. Patient enters symptoms (English, Urdu, or Sindhi) in the Web or Flutter app.
2. Request hits `POST /api/patient/ai-recommend` (`aiController.js`).
3. **Emergency Gate** checks deterministic patterns (chest pain, stroke, breathing difficulty, self-harm). If matched, returns immediate 1122 escalation.
4. Otherwise, **Medical RAG** enriches the prompt with local disease context (e.g., dengue, typhoid, malaria, heat stroke).
5. **LLM** asks 3–6 clarifying questions or produces structured guidance (urgency level, possible causes, specialty recommendation, and an English summary for the doctor).
6. Backend queries the `Doctor` collection by matched specialty, city/coordinates, and availability, returning ranked doctors to the patient.

### Workflow B: Patient–Doctor Consultation & Live Queue
1. Patient selects a doctor and time slot via `BookingModal` (`GET /api/patient/doctors/:id/slots` → `POST /api/patient/appointments/book`).
2. Appointment is stored in the `Appointment` collection; `Socket.IO` notifies the Doctor/Clinic Assistant portal in real time.
3. Clinic Assistant or Doctor manages check-ins and live token progression via `QueueCounter` (`queueController.js`).
4. For anonymous or direct queries, patients use `ChatThread` / `ChatMessage` or the public `HealthQuestion` / `QuestionAnswer` board.

### Workflow C: Medical Image Upload
1. Patient attaches a medical image (rash, wound, or lab report) via `Multer` multipart upload.
2. Backend uploads the file to **Cloudinary** (`cloudinary` SDK) and receives a secure HTTPS URL.
3. The image URL reference is persisted in MongoDB (`ChatMessage` / `Appointment` / `HealthQuestion`).
4. Only authorized doctors/patients in that thread or appointment can access the URL.

### Workflow D: Authentication & Role-Based Authorization
1. User signs in via Email/Password, Google OAuth, Apple Sign-In, or Firebase Phone OTP (`authRoutes.js`).
2. Backend validates credentials, checks `TrustedDevice` / `DeviceChallenge` for new-device verification, and enforces TOTP MFA (`otplib`) for Admin/Doctor accounts where enabled.
3. Backend issues a signed **JWT** and creates an `AuthSession` record.
4. `authMiddleware.js` and `adminPortalGate.js` enforce role-based access control (`Patient`, `Doctor`, `ClinicAssistant`, `Admin`) on every protected route.

---

## 4. System Component Description

| Layer | Component | Responsibility |
| :--- | :--- | :--- |
| **Presentation** | React Web App (`frontend/`) | Multi-role SPA serving Patient, Doctor, Clinic Assistant, and Admin portals with EN/UR/SD i18n and Capacitor Android support. |
| **Presentation** | Flutter Mobile App (`app/`) | Cross-platform mobile/web client (iOS, Android, Web) using Riverpod + GoRouter with 1:1 feature parity for Patient, Doctor, and Assistant flows. |
| **Backend** | Express 5 REST + Socket.IO (`backend/`) | Central API gateway enforcing Helmet CSP, CORS, CSRF, Redis/IP rate limiting, and audit logging. |
| **Backend** | Domain Controllers | Modular controllers for `patientController`, `doctorController`, `clinicController`, `adminController`, `chatController`, `queueController`, `emergencyController`, and `mfaController`. |
| **AI Layer** | `aiController.js` & `doctorAiController.js` | Symptom triage, follow-up question generation, medical RAG, safety-net validation, and doctor-side clinical assistance. |
| **Data Layer** | MongoDB + Mongoose 9 | Persists 20 collections covering users, sessions, appointments, queues, chats, Q&A, reviews, emergency bids, and audit logs. |
| **External** | Cloud & Auth Providers | OpenAI & Gemini (AI), Cloudinary (media), Firebase/Google/Apple (auth), Nodemailer/Twilio (notifications), Google Maps (location), Redis (rate limiting). |

---

## 5. Technology Stack Mapping

| Architectural Layer | Verified Technologies (from `package.json` & `pubspec.yaml`) |
| :--- | :--- |
| **Web Frontend** | React 19.2, Vite 7.3, Tailwind CSS 4.1, React Router 7.11, Axios, Socket.IO Client 4.8, Recharts 3.7, jsPDF, Capacitor 8.5 |
| **Mobile App** | Flutter (Dart SDK ^3.10), Riverpod 3.5, GoRouter 14.6, Dio 5.11, Socket.IO Client 3.1, Geolocator, Google/Apple Sign-In |
| **Backend API** | Node.js (ESM), Express 5.2, Socket.IO 4.8, Mongoose 9.0, JWT (`jsonwebtoken`), `bcrypt`/`bcryptjs`, `otplib`, `multer` |
| **Security & Middleware** | `helmet`, `cors`, `express-rate-limit`, `redis`, `express-mongo-sanitize`, `xss-clean`, `hpp`, `cookie-parser`, custom CSRF & AuditLogger |
| **AI & RAG** | `openai` (^6.25.0), `@google/generative-ai` (^0.24.1), custom `medicalRag.js` & `aiKnowledge.js` |
| **Database** | MongoDB (Mongoose ODM), Redis (rate-limiting store) |
| **External Services** | Cloudinary, Firebase / Firebase Admin, Google Auth Library, Nodemailer, Twilio, Google Maps API |

---

## 6. Implemented vs. Planned FYP Scope

| Feature / Component | Status in Codebase | Notes |
| :--- | :--- | :--- |
| Patient, Doctor, Assistant & Admin Web Portals | **Implemented** | Full routes, role-based dashboards, and EN/UR/SD localization in `frontend/`. |
| Flutter Mobile Application | **Implemented** | Full Patient, Doctor, and Assistant portals in `app/` with live API & Socket.IO integration. |
| AI Symptom Assessment & Doctor Matching | **Implemented** | Multi-turn assessment, emergency red-flag gate, RAG, and doctor matching in `aiController.js`. |
| Medical Image Upload (Cloudinary) | **Implemented** | Handled via `multer` + `cloudinary` SDK. |
| Real-Time Chat & Live Clinic Queue | **Implemented** | Powered by `socket.io` and `QueueCounter` / `ChatThread` models. |
| MFA, Device Verification & Audit Logging | **Implemented** | `otplib`, `TrustedDevice`, `DeviceChallenge`, `AuthSession`, and `AuditLog`. |
| Online Payment Gateway | **Planned / Not Implemented** | Consultation fees (`PKR`) are displayed and recorded, but no Stripe/JazzCash/EasyPaisa payment gateway SDK is present in the codebase. |
