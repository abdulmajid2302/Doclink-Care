# DocLink – AI-Assisted Symptom Understanding & Specialty Identification Workflow

> **Scope:** Focused solely on the AI-assisted symptom understanding and medical specialty identification workflow.  
> **Exclusions:** Redis and Gemini API are completely excluded.

---

## 1. Diagrams
- **High-Resolution PNG (`1920×1080`):** [doclink_ai_workflow.png](file:///G:/DocLink/docs/doclink_ai_workflow.png)
- **Vector SVG:** [doclink_ai_workflow.svg](file:///G:/DocLink/docs/doclink_ai_workflow.svg)
- **Mermaid Source (`.mmd`):** [doclink_ai_workflow.mmd](file:///G:/DocLink/docs/doclink_ai_workflow.mmd)

---

## 2. Component Classification & Source File Paths

| Component | Status | Source File Path | Responsibility |
| :--- | :--- | :--- | :--- |
| **Patient Symptom Input & Follow-Up UI** | Implemented | `frontend/src/components/patient/AIRecordModal.jsx`, `app/lib/features/patient/widgets/ai_assistant_modal.dart` | Collects patient symptom descriptions, displays follow-up questions, and renders recommended doctors. |
| **Backend Input Validation & Prompt Prep** | Implemented | `backend/Controller/aiController.js`, `backend/routes/patientRoutes.js` | Receives `POST /api/patient/ai-recommend`, validates input, and prepares the OpenAI request. |
| **OpenAI API Integration** | Implemented | `backend/utils/openaiClient.js`, `backend/Controller/aiController.js` | Sends symptom context to OpenAI API for symptom understanding and follow-up question generation (`isClarificationNeeded`, `followUpQuestion`). |
| **Medical Specialty Identification** | Implemented | `backend/Controller/aiController.js` | Extracts the **potentially relevant medical specialty** from the OpenAI response and returns it to the backend. |
| **Doctor-Matching Process (Backend)** | Implemented | `backend/Controller/aiController.js`, `backend/Models/Doctor.js` | Separate backend process that filters verified doctors by the suggested specialty, city, and availability. |

---

## 3. Planned or Partially Implemented Components

- **Formal Obstetric / Pregnancy Triage Rules:** **Planned** — not yet implemented as a dedicated rule engine.
- **AI-Only Diagnostic Confirmation:** **Not Applicable / Excluded** — AI provides decision-support and potentially relevant specialty identification only, and does not diagnose diseases or replace a doctor.
