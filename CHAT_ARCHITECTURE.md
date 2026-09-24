# DocLink Chat System - Complete Architecture

## Overview
Real-time patient-doctor messaging with identity masking, image sharing, and medical prescriptions.

## System Components

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND (React)                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  PatientChatDrawer.jsx          DoctorChats.jsx                             │
│  ┌─────────────────────┐       ┌─────────────────────┐                     │
│  │ • Thread list       │       │ • Thread list       │                     │
│  │ • Message view      │       │ • Message view      │                     │
│  │ • Send text         │       │ • Send text         │                     │
│  │ • Upload image      │       │ • Upload image      │                     │
│  │ • Typing indicator  │       │ • Medical form      │                     │
│  └──────────┬──────────┘       └──────────┬──────────┘                     │
│             │                             │                                │
│             └──────────────┬──────────────┘                                │
│                            │                                               │
│                    ┌───────▼───────┐                                       │
│                    │  Socket.IO    │◄── Real-time events                    │
│                    │  Client       │    (typing, messages, read)           │
│                    └───────┬───────┘                                       │
│                            │                                               │
│                    ┌───────▼───────┐                                       │
│                    │  HTTP API     │◄── REST endpoints                      │
│                    │  (api.js)     │    (CRUD operations)                  │
│                    └───────────────┘                                       │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              BACKEND (Express)                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     MIDDLEWARE LAYER                                 │   │
│  │  ┌─────────────┐ ┌──────────────┐ ┌────────────┐ ┌──────────────┐ │   │
│  │  │ requireAuth │ │ requireDoctor│ │ rateLimit  │ │ csrfProtect  │ │   │
│  │  └─────────────┘ └──────────────┘ └────────────┘ └──────────────┘ │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                    │                                        │
│                                    ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     CONTROLLER LAYER                                 │   │
│  │                                                                      │   │
│  │  chatController.js              questionBoardController.js           │   │
│  │  ┌────────────────────────┐    ┌────────────────────────┐          │   │
│  │  │ patientListThreads()   │    │ askQuestion()          │          │   │
│  │  │ patientOpenThread()    │    │ listMyQuestions()      │          │   │
│  │  │ patientGetThread()     │    │ getMyQuestionDetail()  │          │   │
│  │  │ patientSendMessage()   │    │ markAnswerHelpful()    │          │   │
│  │  │ patientUploadImage()   │    │ closeQuestion()        │          │   │
│  │  │ doctorListThreads()    │    │ listOpenQuestions()    │          │   │
│  │  │ doctorGetThread()      │    │ answerQuestion()       │          │   │
│  │  │ doctorSendMessage()    │    │ listMyBoardAnswers()   │          │   │
│  │  │ doctorUploadImage()    │    └────────────────────────┘          │   │
│  │  │ doctorCloseThread()    │                                         │   │
│  │  └────────────────────────┘                                         │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                    │                                        │
│                                    ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     SERVICE LAYER                                    │   │
│  │                                                                      │   │
│  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐               │   │
│  │  │ Socket.IO    │ │ Email        │ │ Safety       │               │   │
│  │  │ (socket.js)  │ │ (emailSvc)   │ │ Scanner      │               │   │
│  │  └──────────────┘ └──────────────┘ └──────────────┘               │   │
│  │                                                                      │   │
│  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐               │   │
│  │  │ Redis        │ │ Multer       │ │ Cloudinary   │               │   │
│  │  │ (rateLimit)  │ │ (upload)     │ │ (images)     │               │   │
│  │  └──────────────┘ └──────────────┘ └──────────────┘               │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                    │                                        │
│                                    ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     DATA LAYER                                       │   │
│  │                                                                      │   │
│  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐               │   │
│  │  │ ChatThread   │ │ ChatMessage  │ │ Doctor/Patient│               │   │
│  │  │ (MongoDB)    │ │ (MongoDB)    │ │ (MongoDB)    │               │   │
│  │  └──────────────┘ └──────────────┘ └──────────────┘               │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Message Flow (Text Message)

### Patient Sends Message:
```
1. Patient types message in PatientChatDrawer.jsx
         │
         ▼
2. emitTyping() sends 'chat:typing' event via Socket.IO
         │
         ▼
3. User clicks Send → POST /api/patient/chats/:id/messages
         │
         ▼
4. patientSendMessage() in chatController.js:
   ├── Rate limit check (checkRateLimit)
   ├── fetchThreadForParticipant() - verify user is participant
   ├── assertParticipantMessagePayload() - validate input
   ├── scanForUrgency() - check for emergency keywords
   ├── ChatMessage.create() - save to MongoDB
   ├── Update thread (unread count, last message)
   ├── notifySocket() - emit to doctor via Socket.IO
   └── notifyChatEmail() - send email notification
         │
         ▼
5. Doctor receives 'chat:message' event in DoctorChats.jsx
```

## Image Upload Flow

### Patient/Doctor Sends Image:
```
1. User clicks image button → file input triggered
         │
         ▼
2. onFileSelected() in frontend:
   ├── Validates file type (image/*)
   ├── Validates file size (< 5MB)
   └── Creates FormData with 'image' field
         │
         ▼
3. POST /api/patient/chats/:id/upload
   (with multipart/form-data)
         │
         ▼
4. Middleware chain:
   ├── requireAuth - verify JWT
   ├── requirePatient/doctor - verify role
   └── chatUpload.single('image') - Multer + Cloudinary
         │
         ▼
5. chatUpload.js (uploadFactory.js):
   ├── multer.memoryStorage() - buffer in memory
   ├── fileFilter() - check MIME + extension
   ├── isContentAllowed() - verify magic bytes
   ├── uploadBufferToCloudinary() - upload to cloud
   └── Set req.file.path = Cloudinary URL
         │
         ▼
6. patientUploadChatImage() → createAttachmentMessage():
   ├── Build attachment URL (Cloudinary or local)
   ├── ChatMessage.create() with kind: "image"
   ├── Update thread metadata
   ├── notifySocket() - send to peer
   └── notifyChatEmail() - email notification
         │
         ▼
7. Peer receives message with attachment.url
   → <img src={msg.attachment.url} />
```

## Real-time Events (Socket.IO)

### Events Flow:
```
┌─────────────────────────────────────────────────────────────────┐
│                        SOCKET.IO EVENTS                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Client → Server:                                               │
│  ┌────────────────────┐  ┌────────────────────┐                │
│  │ chat:typing        │  │ chat:read          │                │
│  │ {threadId,isTyping}│  │ {threadId}         │                │
│  └────────────────────┘  └────────────────────┘                │
│                                                                  │
│  Server → Client:                                               │
│  ┌────────────────────┐  ┌────────────────────┐                │
│  │ chat:message       │  │ chat:threadUpdated │                │
│  │ {threadId,message} │  │ {threadId,...}     │                │
│  └────────────────────┘  └────────────────────┘                │
│                                                                  │
│  ┌────────────────────┐  ┌────────────────────┐                │
│  │ chat:read          │  │ chat:typing        │                │
│  │ {threadId,...}     │  │ {threadId,...}     │                │
│  └────────────────────┘  └────────────────────┘                │
│                                                                  │
│  ┌────────────────────┐                                        │
│  │ chat:closed        │                                        │
│  │ {threadId}         │                                        │
│  └────────────────────┘                                        │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Services Used

### 1. Socket.IO (Real-time)
- **Purpose**: Instant message delivery, typing indicators, read receipts
- **Events**: chat:message, chat:typing, chat:read, chat:threadUpdated, chat:closed
- **Rooms**: User-specific rooms (user:{userId})

### 2. Cloudinary (Image Storage)
- **Purpose**: Cloud image hosting, optimization, transformations
- **Config**: CLOUDINARY_URL or manual config
- **Transformations**: Max 1600x1600, auto quality

### 3. Nodemailer (Email Notifications)
- **Purpose**: Offline notifications when user not online
- **Providers**: Resend (primary) or Gmail (fallback)
- **Throttle**: 15-minute cooldown per thread

### 4. MongoDB (Database)
- **Collections**: chatthreads, chatmessages
- **Indexes**: threadId+createdAt, patientId+doctorId (unique)

### 5. Redis (Rate Limiting)
- **Purpose**: Distributed rate limiting in production
- **Fallback**: In-memory if Redis unavailable

### 6. Safety Scanner (Urgency Detection)
- **Purpose**: Detect emergency keywords in messages
- **Keywords**: "heart attack", "chest pain", "unconscious", etc.
- **Action**: Flag message as urgent, notify doctor

## Data Models

### ChatThread:
```javascript
{
  _id: ObjectId,
  patientId: ObjectId (ref: Patient),
  doctorId: ObjectId (ref: Doctor),
  status: "open" | "closed",
  urgent: Boolean,
  unreadPatient: Number,
  unreadDoctor: Number,
  lastMessagePreview: String,
  lastSenderId: ObjectId,
  lastMessageAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### ChatMessage:
```javascript
{
  _id: ObjectId,
  threadId: ObjectId (ref: ChatThread),
  senderId: ObjectId,
  senderRole: "patient" | "doctor",
  text: String,
  kind: "text" | "medical" | "image",
  attachment: {
    url: String,
    filename: String,
    mimeType: String,
    size: Number
  },
  medicalReply: {
    diagnosis: String,
    medications: [{
      name: String,
      dosage: String,
      timing: String,
      duration: String,
      notes: String
    }],
    advice: String,
    followUp: String
  },
  isUrgent: Boolean,
  readByPatient: Boolean,
  readByDoctor: Boolean,
  readAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

## Security Features

1. **Authentication**: JWT + Session verification
2. **Authorization**: Participant-only access to threads
3. **Rate Limiting**: Per-user (30/min), per-IP, Redis-backed
4. **Input Validation**: ObjectId, message length, XSS patterns
5. **File Validation**: Magic bytes, MIME types, size limits
6. **Identity Masking**: Doctor sees only age/gender
7. **CSRF Protection**: Double-submit cookie pattern
8. **Audit Logging**: All requests logged