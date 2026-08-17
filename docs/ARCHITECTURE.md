# DocLink System Architecture 🏛️

DocLink is a sophisticated, AI-driven healthcare platform designed to bridge the gap between patients and verified medical professionals. This document outlines the architectural blueprint, technological choices, and system interactions.

## 1. High-Level Architecture Overview

DocLink follows a modern **Full-Stack Modular Architecture**, utilizing a decoupled frontend and backend approach, integrated with third-party AI and cloud services.

```mermaid
graph TD
    subgraph "Client Layer"
        Web["React Web App (Patient/Doctor)"]
        Mobile["Flutter Mobile App (Patient)"]
    end

    subgraph "API Gateway & Logic"
        Server["Node.js / Express Server"]
        Socket["Socket.io (Real-time)"]
        Auth["JWT Authentication"]
    end

    subgraph "External Integration Services"
        Gemini["Google Gemini (AI Triage)"]
        OpenAI["OpenAI (RAG/Assistant)"]
        Cloudinary["Cloudinary (Media/Docs)"]
        Mapbox["Mapbox (Geocoding/Maps)"]
        Twilio["Twilio (SMS/OTPs)"]
    end

    subgraph "Data Storage"
        MongoDB[("MongoDB (Primary DB)")]
        Disk["Local Storage (Temporary)"]
    end

    %% Connections
    Web <--> Server
    Mobile <--> Server
    Server <--> MongoDB
    Server <--> Socket
    Server <--> Auth
    Server <--> Gemini
    Server <--> OpenAI
    Server <--> Cloudinary
    Server <--> Mapbox
    Server <--> Twilio
```

## 2. Technological Stack

| Category | Technology | Usage |
| :--- | :--- | :--- |
| **Frontend** | React.js, Tailwind CSS | Web dashboard for patients and doctors. |
| **Mobile** | Flutter / Dart | Native mobile application for patients. |
| **Backend** | Node.js, Express.js | Core API and business logic. |
| **Database** | MongoDB / Mongoose | NoSQL database for flexible medical data. |
| **AI / ML** | Google Gemini, OpenAI | Symptom analysis, doctor matching, and RAG. |
| **Real-time** | Socket.io | Instant notifications and chat functionality. |
| **Cloud Media** | Cloudinary | Secure storage for doctor licenses and profile images. |
| **Location** | Mapbox | Proximity-based doctor search (2km radius). |
| **Security** | Helmet, JWT, bcryptjs | Server hardening and secure authentication. |

## 2.1 Why JavaScript for the Whole Application?

DocLink is built as a **JavaScript full-stack product**: **React** on the client, **Node.js / Express** on the server, and **JSON REST APIs** shared by the web app and Flutter mobile app. JavaScript was chosen as the primary language for the entire application — not Python, Laravel (PHP), or Java — for reasons tied directly to how DocLink works.

### Why we used JavaScript

| Reason | How it applies to DocLink |
| :--- | :--- |
| **One language across web + API** | Patient, doctor, assistant, and admin portals all talk to the same Node.js backend. Developers work in JavaScript end-to-end without switching contexts. |
| **Built for interactive web apps** | DocLink is a **single-page application (SPA)** with live search, maps, AI chat, booking flows, and dashboards. React is designed for this kind of rich, stateful UI. |
| **Real-time healthcare workflows** | Appointments, notifications, and broadcasts use **Socket.io**, which integrates naturally with Node.js. Status changes (pending → confirmed → completed) can push to the UI instantly. |
| **One API for web and mobile** | The Flutter app consumes the same `/api/patient`, `/api/doctor`, and `/api/clinic` endpoints as the React web app. Node.js serves JSON efficiently to both clients. |
| **Fast iteration for a startup** | Features like doctor verification, slot booking, AI discovery, and admin tools can ship quickly. npm provides ready-made packages for auth, uploads, maps, PDF, and AI SDKs. |
| **Strong ecosystem for our integrations** | Google OAuth, Firebase phone auth, Cloudinary, Mapbox, OpenAI, and Gemini all have first-class **JavaScript/Node** libraries used directly in our codebase. |

**In short:** JavaScript lets DocLink deliver a modern, multi-role healthcare platform — web + mobile + real-time + AI — with one backend, one API contract, and one primary development stack.

### Why we did not use Python

Python (Django or FastAPI) is excellent for data science and machine learning, but it was **not** chosen as DocLink’s core application stack because:

- **The frontend would still be React.** DocLink’s UI is not server-rendered HTML; it is a React SPA. Using Python on the backend would mean maintaining **two languages** (Python + JavaScript) instead of one.
- **Our AI is API-driven, not custom Python ML.** Symptom triage and doctor learning AI call **OpenAI** and **Google Gemini** over HTTP. We do not run heavy in-house model training; Python’s ML strength does not justify a separate backend language.
- **Real-time and SPA fit.** Socket.io, JWT cookie flows, and JSON APIs are a natural fit with Node.js + React. A Python backend would add complexity without a clear gain for booking, auth, or dashboards.

*Python remains useful for scripts or future data pipelines, but the live product is JavaScript end-to-end.*

### Why we did not use Laravel (PHP)

Laravel is a mature framework for traditional web apps, but it was **not** chosen because:

- **DocLink is API + SPA, not Blade templates.** Laravel’s strength is often server-rendered pages. Our product needs a decoupled React frontend and a JSON API — the same pattern Node + Express serves cleanly.
- **Split stack again.** Laravel (PHP) + React (JavaScript) means two runtimes, two deployment concerns, and shared types/logic duplicated across languages.
- **Real-time and modern frontends.** Live appointment updates, admin broadcasts, and multi-role dashboards align better with Node.js + Socket.io + React than with a classic PHP request/response model.
- **Team and ecosystem alignment.** The project already standardizes on npm, Vite, and React 19; adding PHP would not simplify delivery for Pakistan-focused deployment (e.g. Render, cloud hosting).

### Why we did not use Java (Spring Boot)

Java is strong for large enterprise systems, but it was **not** chosen because:

- **Heavier development cycle.** Spring Boot projects need more boilerplate, build tooling, and setup time. DocLink needed to move quickly on verification, booking, AI features, and four user roles.
- **Overkill for current scale.** Enterprise patterns (complex JVM tuning, large monoliths) are not required for our current API + MongoDB + cloud services architecture.
- **Same two-language problem.** Like Python, Java would backend the API while React still handles the UI — without replacing the need for JavaScript on the frontend.
- **Deployment and iteration cost.** Node.js matches our lightweight Express server, environment variables, and cloud deployment model with lower friction for a small team.

### Summary decision

| Option | Verdict for DocLink |
| :--- | :--- |
| **JavaScript (React + Node.js)** | **Selected** — unified stack, SPA + real-time + mobile API, fast delivery, strong integration ecosystem |
| **Python** | Not selected — would split the stack; AI handled via external APIs, not custom Python models |
| **Laravel (PHP)** | Not selected — better for traditional server-rendered apps; poor fit for our React SPA + real-time model |
| **Java** | Not selected — enterprise overhead and slower iteration without removing the need for a JavaScript frontend |

DocLink uses JavaScript because the product is a **connected healthcare platform** (web dashboards, mobile app, live updates, third-party AI and maps), not a simple CRUD website. JavaScript across frontend and backend was the most practical way to build and maintain that as one system.

## 2.2 Other Technology Choices (Summary)

| Layer | What we use | Why we chose it |
| :--- | :--- | :--- |
| **Web frontend** | React + Vite + Tailwind | Component reuse across 4 roles, fast UI updates, strong libraries for maps/OAuth/charts |
| **Database** | MongoDB | Flexible schema for profiles, clinics, appointments, and documents without heavy migrations |
| **Mobile** | Flutter (Dart) | One codebase for Android/iOS; consumes the same Node.js API as the web app |
| **AI / integrations** | OpenAI, Gemini, Cloudinary, Mapbox | Best-in-class services; called from Node.js via official SDKs |

---

## 3. Core Modules & Components

### 🛡️ Authentication Module
- **Role-Based Access Control (RBAC)**: Distinct permissions for `Admin`, `Doctor`, and `Patient`.
- **JWT tokens**: Stateless authentication stored in secure cookies/local storage.
- **Verification**: Email/SMS verification via Twilio/Nodemailer.

### 🤖 AI Medical Concierge (RAG)
- **Symptom Triage**: Parses natural language symptoms.
- **Specialty Mapping**: Matches symptoms to appropriate medical specialties.
- **Retrieval Augmented Generation (RAG)**: Uses local medical datasets to ground AI responses in factual data.

### 📍 Discovery & Proximity Module
- **Mapbox Integration**: Converts clinic addresses to geographical coordinates.
- **Radius Search**: Filters doctors within a specifically defined radius (e.g., 2km) from the patient's current location.

### 📅 Appointment Lifecycle
- **Booking Engine**: Manages availability slots and prevents double-booking.
- **Real-time Updates**: Notifies both parties of appointment status changes (Pending -> Confirmed -> Completed).

### 📁 Verification & Document Management
- **OCR/Manual Review**: Handles doctor license verification.
- **Secure Uploads**: Direct streaming to Cloudinary to minimize server payload.

## 4. Data Flow (Patient Journey)

1.  **Input**: Patient describes symptoms via the AI Chat.
2.  **Processing**: Node.js server forwards data to **Gemini/OpenAI**.
3.  **Analysis**: AI identifies the specialization (e.g., "Cardiologist").
4.  **Database Query**: Server searches **MongoDB** for "Verified" doctors with that specialization.
5.  **Location Filter**: System uses **Mapbox** to sort results by proximity.
6.  **Presentation**: Patient receives a list of the 3 most relevant, nearby doctors.

## 5. Security & Scaling Strategy

- **Anti-Scraping**: Implementation of `express-rate-limit` to prevent automated data extraction from doctor directories.
- **Server Hardening**: `Helmet.js` for secure headers and `CORS` for origin restriction.
- **Database Sanitization**: `express-mongo-sanitize` to prevent NoSQL injection attacks.
- **Modular Backend**: Routes are split by domain (`patientRoutes.js`, `doctorRoutes.js`, `adminRoutes.js`) for easier scaling.

---

