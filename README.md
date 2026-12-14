# DocLink

**AI-powered healthcare platform connecting patients with verified doctors in Pakistan.**

DocLink helps patients find the right specialist, book appointments in real time, and manage care — while giving doctors, clinic assistants, and administrators the tools to run verified, location-aware practices at scale.

| | |
|---|---|
| **Live site** | [doclink.life](https://doclink.life) |
| **API** | [doclink-api.vercel.app](https://doclink-api.vercel.app) |
| **Stack** | React · Node.js · MongoDB · Google Gemini · OpenAI |
| **Market** | Pakistan (PKR, CNIC, PMDC, Urdu/Sindhi) |

---

## Table of Contents

- [Overview](#overview)
- [The Problem We Solve](#the-problem-we-solve)
- [Platform Roles & Features](#platform-roles--features)
- [AI & Intelligent Discovery](#ai--intelligent-discovery)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Development](#development)
- [Testing & Quality](#testing--quality)
- [Deployment](#deployment)
- [Security & Compliance](#security--compliance)
- [Internationalization & Accessibility](#internationalization--accessibility)
- [Documentation](#documentation)
- [Platform Workflow](#platform-workflow)
- [Roadmap & Known Limitations](#roadmap--known-limitations)
- [Support](#support)

---

## Overview

DocLink is a full-stack healthcare platform built for the Pakistani market. It combines **AI symptom triage**, **proximity-based doctor discovery**, **real-time appointment scheduling**, and **role-based portals** for patients, doctors, clinic assistants, and administrators.

Patients land on a guided discovery experience — describe symptoms, browse verified specialists, compare fees and reviews, and book available slots without phone calls. Doctors register with PMDC/license verification, manage multiple clinics, and control schedules through an intelligent slot engine. Clinic assistants handle front-desk workflows, and admins oversee verification, analytics, and platform health.

---

## The Problem We Solve

| Challenge | DocLink Response |
|-----------|------------------|
| Patients don't know which specialist to see | AI symptom analysis maps complaints to relevant specialties |
| Finding nearby, trusted doctors is difficult | Geolocation + verified profiles + proximity search |
| Booking requires calls and long waits | Real-time slot availability with instant booking |
| Online listings lack verification | Mandatory PMDC/license checks and admin approval |
| Clinics need front-desk tooling | Dedicated assistant portal for walk-ins and slot management |

---

## Platform Roles & Features

### Patient Portal (`/patient`)

- **Registration & auth** — Email/password, Google OAuth, OTP password reset
- **Doctor discovery** — Search by name, specialty, category; filter elite/top-rated listings
- **Near Me** — Location-based search using browser geolocation and clinic coordinates
- **AI MediGenius** — Symptom chat (English/Urdu), voice input, transcription, and TTS responses
- **Doctor profiles** — Fees, reviews, clinic locations, availability
- **Appointments** — Book, view, cancel; download PDF receipts
- **Reviews** — Post-visit ratings and feedback
- **Profile & health vault** — Personal details, vitals UI, announcements
- **Preferences** — English / Urdu / Sindhi, dark mode, accessibility narrator

### Doctor Portal (`/doctor`)

- **Verified signup** — PMDC number or license upload; admin approval workflow (`pending` / `rejected` states)
- **Professional profile** — Specialization, experience, bio, consultation fees, profile photo
- **Multi-clinic management** — Multiple locations, weekly timings, session duration, auto-calculated slots
- **Clinic Desk** — Live queue, assistant management, schedule overview
- **Appointments** — Confirm, complete, cancel incoming bookings
- **Patients** — Patient list, details modal, prescriptions, PDF export
- **Reviews & analytics** — Reputation management and performance insights
- **Real-time notifications** — Socket.io updates for appointments and activity
- **Settings** — Password change, OTP-verified profile updates, language preference

### Clinic Assistant Portal (`/assistant`)

- **Dashboard** — Today's appointments and clinic stats
- **Walk-in registration** — Register patients and book on the spot
- **Slot desk** — View and book available slots from the doctor's schedule
- **Appointments** — Update status, view patient history
- **Patient lookup** — Register or link patients by phone number
- **Scoped access** — Tied to the doctor/clinic created in Clinic Desk

### Admin Panel (obfuscated route, e.g. `/master-panel`)

- **Secure access** — Gated by `ADMIN_SECRET_KEY`; path configured via `ADMIN_PATH`
- **Doctor verification** — Approve, reject, suspend, or mark elite; view/download license documents
- **Patient directory** — View, edit, suspend, or remove accounts
- **Analytics** — Platform metrics and charts (Recharts)
- **Broadcast** — Send announcements to users
- **Review moderation** — Remove or add manual reviews
- **Default admin** — Auto-seeded on first boot for development (see Security section)

---

## AI & Intelligent Discovery

DocLink uses a layered AI stack to guide patients from symptoms to the right care:

```
Patient describes symptoms
        ↓
Google Gemini — symptom triage & specialty mapping
        ↓
Backend filters verified, available doctors by specialty & location
        ↓
Patient reviews profiles, fees, and slots → books appointment
```

| Capability | Provider | Purpose |
|------------|----------|---------|
| Symptom triage | Google Gemini | Parse natural-language symptoms and suggest specialties |
| Medical RAG | OpenAI + local dataset | Grounded answers from `MedicalDisease` knowledge base |
| Voice & help | OpenAI | Transcription, TTS, and in-app help bot |
| Lab analyzer | OpenAI Vision (UI) | Report upload and analysis (partial rollout) |

---

## Technology Stack

### Frontend

| Technology | Version | Role |
|------------|---------|------|
| React | 19 | UI framework |
| Vite | 7 | Build tool and dev server |
| Tailwind CSS | 4 | Styling |
| React Router | 7 | Client-side routing |
| Axios | — | HTTP client |
| Socket.io Client | 4 | Real-time updates |
| Google Maps API | — | Maps, geocoding, clinic location |
| Recharts | 3 | Admin/doctor analytics charts |
| jsPDF | 4 | Appointment receipts and exports |
| Playwright | — | End-to-end testing |

### Backend

| Technology | Version | Role |
|------------|---------|------|
| Node.js | 20+ | Runtime |
| Express | 5 | REST API |
| Mongoose | 9 | MongoDB ODM |
| Socket.io | 4 | WebSocket server |
| JWT + bcrypt | — | Authentication |
| Multer + Cloudinary | — | File uploads |
| Helmet, rate-limit, mongo-sanitize, XSS, HPP | — | Security middleware |
| Jest + Supertest | — | API testing |

### Infrastructure & Services

| Service | Purpose |
|---------|---------|
| MongoDB Atlas / local MongoDB | Primary database |
| Cloudinary | Profile images, license documents |
| Google Gemini | AI symptom triage |
| OpenAI | RAG, transcription, TTS, help bot |
| Resend / Nodemailer | Transactional email |
| Twilio | SMS and OTP |
| Vercel | Frontend and API hosting |

---

## System Architecture

DocLink follows a **decoupled SPA + REST API** architecture with real-time WebSocket support.

```
┌─────────────────────────────────────────────────────────────┐
│  Client Layer                                               │
│  React SPA (Patient · Doctor · Assistant · Admin)           │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTPS / WSS
┌──────────────────────────▼──────────────────────────────────┐
│  API Layer — Express 5 + Socket.io                          │
│  Routes: patient · doctor · admin · clinic · assistant      │
│  Middleware: JWT RBAC · rate limiting · sanitization        │
└──────┬──────────────┬──────────────┬─────────────────────────┘
       │              │              │
   MongoDB      Cloudinary      External AI
  (Mongoose)    (media/docs)   (Gemini · OpenAI)
```

**Core backend modules**

- **Authentication** — JWT, role guards (`requirePatient`, `requireDoctor`, `requireAdmin`, `requireAssistant`)
- **Slot engine** — Weekly timings, session duration, daily caps, double-booking prevention
- **Discovery** — Haversine proximity search, specialty/category filters
- **AI pipeline** — Gemini triage + OpenAI RAG over medical knowledge base
- **Notifications** — Socket.io rooms for live appointment updates

For diagrams, data flows, and module details, see **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

---

## Project Structure

```
DocLink/
├── backend/                 # Node.js / Express API
│   ├── Controller/          # Route handlers
│   ├── Models/              # Mongoose schemas
│   ├── routes/              # API route definitions
│   ├── middleware/          # Auth, validation, security
│   ├── config/              # DB, Cloudinary, etc.
│   ├── utils/               # Slot engine, AI, email, SMS
│   └── tests/               # Jest + Supertest
│
├── frontend/                # React + Vite web app
│   ├── src/
│   │   ├── pages/           # patient · doctor · admin · assistant
│   │   ├── components/      # Shared and role-specific UI
│   │   ├── contexts/        # Auth, theme, translation, assistant
│   │   └── utils/           # API client, formatters, helpers
│   └── tests/               # Playwright E2E
│
├── docs/                    # Architecture and design docs
├── app/                     # Flutter scaffold (not yet integrated)
├── .github/workflows/       # CI/CD pipeline
└── README.md
```

---

## Prerequisites

Before you begin, ensure you have:

- **Node.js** 20 or later
- **npm** 9+
- **MongoDB** — local instance or [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- **API keys** (as needed for your feature set):
  - Google Gemini, OpenAI, Google Maps, Google OAuth
  - Cloudinary, Twilio, Resend (or SMTP)

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-org/DocLink.git
cd DocLink
```

### 2. Configure environment variables

Create environment files in both packages (see [Environment Variables](#environment-variables)):

```bash
# backend/.env
# frontend/.env
```

> **Important:** Never commit `.env` files. Use local copies only.

Ensure `ADMIN_PATH` (backend) and `VITE_ADMIN_PATH` (frontend) match exactly.

### 3. Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 4. Start development servers

```bash
# Terminal 1 — API (port 5000)
cd backend
npm run dev

# Terminal 2 — Web app (port 5173)
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The Vite dev server proxies `/api` requests to `http://localhost:5000`.

**Health check:** `GET http://localhost:5000/api/health`

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: `5000`) |
| `NODE_ENV` | No | `development` · `production` · `test` |
| `MONGO_URI` | **Yes** | MongoDB connection string |
| `JWT_SECRET` | **Yes** | Secret for signing JWT tokens |
| `JWT_EXPIRES_IN` | No | Token expiry (e.g. `7d`) |
| `FRONTEND_URL` | Yes | Frontend URL for email/SMS links |
| `ADMIN_PATH` | Yes | Obfuscated admin API prefix |
| `ADMIN_SECRET_KEY` | Yes | Admin signup authorization key |
| `GOOGLE_CLIENT_ID` | For OAuth | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | For OAuth | Google OAuth client secret |
| `GOOGLE_MAPS_API_KEY` | For maps | Google Maps / Geocoding |
| `GEMINI_API_KEY` | For AI | Google Gemini symptom triage |
| `OPENAI_API_KEY` | For AI | OpenAI RAG, TTS, transcription |
| `OPENAI_MODEL` | No | Primary OpenAI model |
| `OPENAI_VISION_MODEL` | No | Vision model for lab reports |
| `OPENAI_FAST_MODEL` | No | Fast model for help bot |
| `CLOUDINARY_CLOUD_NAME` | For uploads | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | For uploads | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | For uploads | Cloudinary API secret |
| `USE_CLOUDINARY` | No | Enable Cloudinary storage |
| `RESEND_API_KEY` | For email | Resend API key (preferred) |
| `EMAIL_FROM` | For email | Sender address |
| `EMAIL_USER` | For email | SMTP fallback username |
| `EMAIL_PASSWORD` | For email | SMTP fallback password |
| `TWILIO_ACCOUNT_SID` | For SMS | Twilio account SID |
| `TWILIO_AUTH_TOKEN` | For SMS | Twilio auth token |
| `TWILIO_PHONE_NUMBER` | For SMS | Twilio sender number |
| `MAX_FILE_SIZE` | No | Upload size limit (bytes) |
| `ALLOWED_FILE_TYPES` | No | Allowed MIME types for uploads |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_URL` | **Yes** | Backend base URL (e.g. `http://localhost:5000`) |
| `VITE_ADMIN_PATH` | **Yes** | Must match backend `ADMIN_PATH` |
| `VITE_GOOGLE_CLIENT_ID` | For OAuth | Google Sign-In client ID |
| `VITE_GOOGLE_MAPS_API_KEY` | For maps | Google Maps JavaScript API key |
| `VITE_SUPPORT_EMAIL` | No | Support contact (default: `contact@doclink.life`) |
| `VITE_API_BASE_URL` | No | Optional Socket.io base URL override |

---

## Development

### Available scripts

**Backend** (`backend/`)

| Command | Description |
|---------|-------------|
| `npm run dev` | Start API with nodemon (hot reload) |
| `npm start` | Start production server |
| `npm test` | Run Jest unit/integration tests |

**Frontend** (`frontend/`)

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server on port 5173 |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint |

### Default routes

| Route | Description |
|-------|-------------|
| `/` | Redirects to patient portal |
| `/patient` | Patient dashboard |
| `/doctor` | Doctor login and portal |
| `/assistant` | Clinic assistant portal |
| `/master-panel` (configurable) | Admin panel |

### Slot engine behavior

Appointment slots are derived from:

- Weekly clinic timings (per day start/end)
- Session duration per patient (minutes)
- Optional daily cap override

Doctors can manage timings in signup, profile settings, or the Manage Clinics page. The slot engine prevents double-booking at the API layer.

---

## Testing & Quality

### Continuous Integration

On every push/PR to `main` or `master`, GitHub Actions runs:

1. **Backend** — Jest tests with in-memory MongoDB
2. **Frontend** — ESLint + production build verification

Workflow file: [`.github/workflows/main.yml`](.github/workflows/main.yml)

### Running tests locally

```bash
# Backend
cd backend
npm test

# Frontend lint
cd frontend
npm run lint

# Frontend E2E (Playwright)
cd frontend
npx playwright test
```

### Manual testing

See **[user_testing_scenarios.md](user_testing_scenarios.md)** and **[uat_guide.html](uat_guide.html)** for structured UAT scenarios covering patient and doctor flows.

---

## Deployment

### Frontend (Vercel)

```bash
cd frontend
npm run build
# Deploy dist/ via Vercel (vercel.json configures SPA rewrites)
```

### Backend (Vercel / Node host)

```bash
cd backend
npm start
```

Configure all production environment variables on the hosting platform. Set `FRONTEND_URL` to your live frontend domain and update CORS origins accordingly.

### Production URLs

| Service | URL |
|---------|-----|
| Frontend | [doclink.life](https://doclink.life) |
| API | [doclink-api.vercel.app](https://doclink-api.vercel.app) |

---

## Security & Compliance

DocLink treats healthcare trust as a first-class requirement:

| Measure | Implementation |
|---------|----------------|
| Doctor verification | Mandatory PMDC/license number + document upload; admin approval required |
| Authentication | JWT with role-based route guards |
| Admin access | Obfuscated path + secret signup key |
| API hardening | Helmet CSP, rate limiting, anti-scraping on doctor directory |
| Input sanitization | Mongo sanitize, XSS clean, HPP protection |
| Media storage | Cloudinary for licenses and profile images (not local disk in production) |
| Password security | bcrypt hashing; OTP flows for sensitive updates |

> **Development note:** A default admin account may be seeded on first backend startup. Restrict or disable this in production and rotate all secrets before going live.

---

## Internationalization & Accessibility

- **Languages:** English, Urdu, Sindhi with RTL layout support
- **Theme:** Light and dark mode via global theme context
- **Accessibility:** Screen-reader narrator controller for key flows
- **Localization:** Doctor dashboard language persists from profile settings
- **Regional formats:** Pakistani CNIC (`XXXXX-XXXXXXX-X`), phone (`03XXXXXXXXX`), PKR fees, Pakistani city list

---

## Documentation

| Document | Description |
|----------|-------------|
| [docs/WORKFLOW.docx](docs/WORKFLOW.docx) | Platform workflow (Word document) |
| [docs/WORKFLOW.md](docs/WORKFLOW.md) | Platform workflow (Markdown) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture, modules, and data flows |
| [user_testing_scenarios.md](user_testing_scenarios.md) | End-to-end UAT scenarios |
| [uat_guide.html](uat_guide.html) | Interactive UAT guide |
| [frontend/README.md](frontend/README.md) | Frontend package notes |

---

## Platform Workflow

How work flows through DocLink is documented in **[docs/WORKFLOW.docx](docs/WORKFLOW.docx)** (Word) and **[docs/WORKFLOW.md](docs/WORKFLOW.md)** (Markdown).

---

## Roadmap & Known Limitations

| Area | Status |
|------|--------|
| Flutter mobile app (`app/`) | Scaffold only — not connected to API |
| Safepay payment env vars | Present in config; payment flow not yet implemented |
| Lab analyzer | UI present; some backend routes commented |
| `.env.example` files | Planned — create local `.env` from tables above |

---

## Support

For questions, bugs, or partnership inquiries:

- **Email:** [contact@doclink.life](mailto:contact@doclink.life)
- **Website:** [doclink.life](https://doclink.life)

---

<p align="center">
  <strong>DocLink</strong> — Intelligent healthcare discovery, verified professionals, instant care.
</p>
#   D o c l i n k - C a r e  
 