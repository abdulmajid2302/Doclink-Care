# DocLink — Complete System Architecture Design

> **Academic & Technical Specification for Software Engineering FYP**  
> **Codebase Basis:** `frontend/`, `app/`, and `backend/`  
> **Excluded Technologies:** Redis and Gemini are completely excluded.

---

## 1. Phase 1 — Codebase Audit

| Component | Implementation Status | Source File Path | Responsibility |
| :--- | :--- | :--- | :--- |
| **Patient Portal** | Implemented | `frontend/src/pages/patient/PatientDashboard.jsx` | Multi-tab React 19 SPA for doctor discovery, AI symptom check, bookings, chats, and profile. |
| **Doctor Portal** | Implemented | `frontend/src/pages/doctor/DoctorHome.jsx` | Doctor dashboard for appointments, multi-clinic schedules, live queue, and emergency duty. |
| **Clinic Assistant Portal** | Implemented | `frontend/src/pages/assistant/AssistantHome.jsx` | Assistant desk for walk-in bookings, slot management, and live patient queue. |
| **Admin Dashboard** | Implemented | `frontend/src/pages/admin/AdminDashboard.jsx` | Platform governance, doctor verification, review moderation, and broadcasts. |
| **Flutter Mobile App** | Implemented | `app/lib/main.dart`, `app/lib/app.dart` | Cross-platform mobile/web client (iOS, Android, Web) using Riverpod and GoRouter. |
| **Node.js / Express 5 Backend** | Implemented | `backend/index.js` | REST API and Socket.IO server with Helmet CSP, CORS, CSRF, and IP rate limiting. |
| **Authentication & Authorization** | Implemented | `backend/middleware/authMiddleware.js`, `backend/routes/authRoutes.js` | JWT auth, TOTP MFA (`otplib`), Google/Apple OAuth, Firebase OTP, and role guards. |
| **Patient, Doctor & Assistant Mgmt** | Implemented | `backend/Controller/patientController.js`, `doctorController.js`, `clinicController.js` | User registration, PMDC verification, clinic schedules, and assistant assignment. |
| **Consultation & Queue Mgmt** | Implemented | `backend/Controller/queueController.js`, `nextSlotsController.js` | 14-day slot engine, appointment booking, status updates, and live token queue. |
| **Doctor Recommendation / Matching** | Implemented | `backend/Controller/aiController.js`, `backend/Models/Doctor.js` | Backend filtering and ranking of verified doctors by specialty, city, and availability. |
| **AI Integration Layer** | Implemented | `backend/Controller/aiController.js`, `backend/utils/medicalRag.js` | OpenAI API symptom understanding, follow-up questions, specialty identification, and emergency flagging. |
| **Medical Image Management** | Implemented | `backend/Controller/chatController.js`, `backend/utils/cloudinary.js` | Multer multipart upload to Cloudinary with MongoDB URL references. |
| **Notification Management** | Implemented | `backend/utils/sendEmail.js`, `backend/package.json` | Email via Nodemailer and SMS/OTP via Twilio and Firebase Admin. |
| **MongoDB Data Layer** | Implemented | `backend/config/db.js`, `backend/Models/*.js` | Persistent storage across Identity & Security, Clinical & Booking, and Communication domains. |
| **Online Payment Gateway** | Planned | *None* | Consultation fees (`PKR`) are recorded, but no payment gateway SDK is implemented. |

---

## 2. Phase 2 & 3 — Five-Layer Architecture & Connections

- **Mermaid Source:** [doclink_system_architecture_final.mmd](file:///G:/DocLink/docs/doclink_system_architecture_final.mmd)
- **Vector SVG:** [doclink_system_architecture_final.svg](file:///G:/DocLink/docs/doclink_system_architecture_final.svg)
- **High-Resolution PNG:** [doclink_system_architecture_final.png](file:///G:/DocLink/docs/doclink_system_architecture_final.png)

### Data-Flow Explanation
1. **Frontend → Backend:** Patient, Doctor, Assistant, Admin (React 19) and Flutter Mobile clients send authenticated **HTTP/REST** requests and **Socket.IO** events to the Express 5 API Gateway.
2. **Backend → AI Integration:** Symptom inputs are routed to **OpenAI API Integration**, which processes follow-up questions, runs **Medical Specialty Identification**, and enforces **AI Safety / Triage Support** (deterministic emergency red-flagging).
3. **AI → Backend Doctor Matching:** The identified specialty is returned to the **Backend Doctor Recommendation / Matching** service, which queries **MongoDB** (`Clinical and Booking Data`) to filter verified doctors by specialty, city, and slot availability.
4. **Backend → External Services:** Medical images are uploaded via **Multer** to **Cloudinary** (returning secure HTTPS URLs stored in MongoDB); OTPs and notifications use **Firebase OTP**, **Nodemailer**, and **Twilio**; clinic locations use **Google Maps**.

---

## 3. Phase 4 — Clinical Safety Considerations

| Safety Requirement | Responsible Component | Status | Research Reference |
| :--- | :--- | :--- | :--- |
| **Emergency Red-Flag Escalation** | `detectEmergency()` in `backend/Controller/aiController.js` | Implemented | Semigran et al. (BMJ, 2015); WHO (2021) |
| **Non-Diagnostic Decision-Support Disclaimer** | `AIRecordModal.jsx` & `ai_assistant_modal.dart` | Implemented | WHO Ethics & Governance of AI for Health (2021, 2024) |
| **Dengue NSAID / Aspirin Contraindication** | Second-pass safety net in `backend/Controller/aiController.js` | Implemented | NIH Pakistan Clinical Management of Dengue |
| **Child & Elderly Dosage Safety Nets** | Second-pass safety net in `backend/Controller/aiController.js` | Implemented | WHO (2021, 2024) |
| **Formal Pregnancy Triage Gate** | Proposed obstetric contraindication check | Planned | WHO (2024) |

---

## 4. Phase 6 — Consistency Review Report

| Removed Component / Connection | Reason for Removal |
| :--- | :--- |
| **Redis** | Excluded per strict project technology restriction. |
| **Google Gemini API** | Excluded per strict project technology restriction. |
| **Online Payment Gateway (in diagram)** | Not implemented in `backend/` or `frontend/` (listed as Planned in audit). |
| **Doctor Matching inside AI Layer** | Moved to **Layer 2 (Application / Backend Layer)** because doctor retrieval and filtering are executed by backend MongoDB queries. |

---

## 5. Technology Stack Table

| Architecture Layer | Technology | Purpose | Source File |
| :--- | :--- | :--- | :--- |
| **Presentation (Web)** | React 19, Vite 7, Tailwind CSS 4 | Multi-role web portals | `frontend/package.json` |
| **Presentation (Mobile)** | Flutter 3, Riverpod, GoRouter, Dio | Cross-platform mobile app | `app/pubspec.yaml` |
| **Backend API** | Node.js, Express 5, Socket.IO 4.8 | REST API & real-time events | `backend/index.js` |
| **AI Integration** | OpenAI SDK (`openai`), `medicalRag.js` | Symptom understanding & specialty ID | `backend/Controller/aiController.js` |
| **Data Layer** | MongoDB, Mongoose 9 | Identity, Clinical, Communication data | `backend/config/db.js` |
| **External Services** | Cloudinary, Firebase OTP, Google Maps, Nodemailer, Twilio | Media, auth, maps, notifications | `backend/package.json` |
