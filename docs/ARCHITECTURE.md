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
*Created by Antigravity*
