# DocLink Chat System - Rules & Restrictions

## 1. AUTHENTICATION RULES

| Rule | Description |
|------|-------------|
| Login Required | Must be authenticated to send/receive messages |
| Role Based | Only patients and doctors can use chat |
| Session Valid | JWT + active session required |
| Account Active | Deleted/suspended accounts blocked |

---

## 2. PARTICIPATION RULES

| Rule | Description |
|------|-------------|
| 1-to-1 Chat | Each thread is between 1 patient and 1 doctor |
| Participant Only | Can only access threads you're part of |
| Doctor Verified | Doctor must be approved to receive chats |
| Thread Unique | One thread per patient-doctor pair (no duplicates) |

---

## 3. MESSAGE RULES

### Text Messages:
| Rule | Limit |
|------|-------|
| Max Length | 5,000 characters |
| Required | Cannot send empty message |
| XSS Blocked | HTML tags, javascript: removed |
| Sanitized | Event handlers stripped |

### Image Messages:
| Rule | Limit |
|------|-------|
| Max Size | 5 MB |
| Allowed Types | JPEG, JPG, PNG, GIF, WEBP |
| Magic Bytes | Content verified (not just extension) |
| Transform | Max 1600x1600px, auto quality |

### Medical Prescriptions (Doctor Only):
| Rule | Limit |
|------|-------|
| Max Medications | 30 per prescription |
| Medication Name | 200 chars max |
| Dosage | 200 chars max |
| Timing | 200 chars max |
| Duration | 200 chars max |
| Notes | 500 chars max |
| Diagnosis | 3,000 chars max |
| Advice | 3,000 chars max |
| Follow-up | 1,000 chars max |

---

## 4. RATE LIMITING RULES

| Endpoint | Limit | Window |
|----------|-------|--------|
| Send Message | 30 requests | 1 minute |
| Upload Image | 10 requests | 1 minute |
| Open Thread | 30 requests | 1 minute |
| List Threads | 60 requests | 1 minute |
| Socket Events | 120 events | 1 minute |
| Email Notification | 1 per thread | 15 minutes |

---

## 5. EMERGENCY DETECTION RULES

### Critical Terms (Auto-flag as URGENT):
```
unconscious, not breathing, heart attack, chest pain, stroke,
seizure, suicide, self-harm, 911, ambulance, severe bleeding,
anaphylaxis, drowning, electrocuted, accident
```

### High Priority Terms:
```
severe pain, vomiting blood, broken bone, head injury,
difficulty swallowing, choking, high fever
```

### Moderate Terms (Not Urgent):
```
fever, headache, cough, cold, flu, rash, allergy
```

### Negation Guard:
Messages with "should I avoid", "can I", "is it safe" are NOT flagged as urgent even if they contain keywords.

---

## 6. IDENTITY MASKING RULES

### What Doctor Sees:
| Field | Visible |
|-------|---------|
| Age | ✅ Yes |
| Gender | ✅ Yes |
| Name | ❌ No |
| Email | ❌ No |
| Phone | ❌ No |
| Address | ❌ No |

### What Patient Sees:
| Field | Visible |
|-------|---------|
| Doctor Name | ✅ Yes |
| Specialization | ✅ Yes |
| Clinic Name | ✅ Yes |
| Profile Image | ✅ Yes |
| Consultation Fee | ✅ Yes |

---

## 7. THREAD STATUS RULES

| Status | Allowed Actions |
|--------|-----------------|
| Open | Send messages, send images, send prescriptions |
| Closed | View history only, no new messages |

### Who Can Close:
- Doctor only can close threads
- Patient cannot close threads

---

## 8. READ RECEIPT RULES

| Event | Trigger |
|-------|---------|
| Mark Read | When thread is opened |
| ReadByPatient | Set when patient views messages |
| ReadByDoctor | Set when doctor views messages |
| Seen ✓ | Shown to sender when peer reads |

---

## 9. NOTIFICATION RULES

### Real-time (Socket.IO):
| Event | Recipient |
|-------|-----------|
| chat:message | Peer (patient/doctor) |
| chat:threadUpdated | Peer |
| chat:read | Sender |
| chat:typing | Peer |
| chat:closed | Patient |

### Email (Throttled 15 min):
| Event | Recipient |
|-------|-----------|
| Patient sends message | Doctor |
| Doctor sends message | Patient |
| Doctor sends prescription | Patient |
| Image sent | Peer |

---

## 10. SECURITY RULES

### Input Validation:
| Check | Description |
|-------|-------------|
| ObjectId | Thread/message IDs must be valid |
| Participant | User must be thread participant |
| Thread Status | Cannot message closed threads |
| XSS Patterns | Blocked: `<script>`, `javascript:`, `on*=` |
| NoSQL Injection | `$where`, `$gt`, `$ne` blocked |

### File Upload Security:
| Check | Description |
|-------|-------------|
| MIME Type | Must match allowed list |
| Extension | Must match allowed list |
| Magic Bytes | Content verified, not just header |
| Size Limit | 5 MB max |
| Filename | Randomized (not user-supplied) |

---

## 11. SOCKET.IO RULES

| Rule | Description |
|------|-------------|
| Auth Required | Anonymous connections blocked |
| Room Isolation | Users only join their own room |
| No Room Join | Clients cannot join arbitrary rooms |
| Rate Limited | 120 events per minute max |
| Size Limited | 20 KB max per packet |
| Payload Validated | All inputs checked |

---

## 12. WHAT PATIENTS CAN DO

| Action | Allowed |
|--------|---------|
| Open thread with doctor | ✅ |
| Send text messages | ✅ |
| Send images | ✅ |
| View message history | ✅ |
| See read receipts | ✅ |
| Close thread | ❌ |
| Send prescriptions | ❌ |
| See doctor's email | ❌ |
| See other patients | ❌ |

---

## 13. WHAT DOCTORS CAN DO

| Action | Allowed |
|--------|---------|
| View all their threads | ✅ |
| Send text messages | ✅ |
| Send images | ✅ |
| Send prescriptions | ✅ |
| Close threads | ✅ |
| See patient age/gender | ✅ |
| See patient name | ❌ |
| See patient email | ❌ |
| Message closed threads | ❌ |

---

## 14. PROHIBITED ACTIONS

| Action | Consequence |
|--------|-------------|
| Send empty messages | 400 Error |
| Send messages > 5000 chars | 400 Error |
| Upload files > 5 MB | 400 Error |
| Upload non-image files | 400 Error |
| Access other's threads | 403 Forbidden |
| Send XSS payloads | Blocked & logged |
| Rate limit exceeded | 429 Too Many Requests |
| Socket flooding | Disconnect |
| Anonymous socket | Rejected |

---

## 15. DATA RETENTION

| Data | Retention |
|------|-----------|
| Messages | Permanent (in MongoDB) |
| Thread | Permanent (until deleted) |
| Images | Permanent (Cloudinary/local) |
| Audit Logs | 30 days |
| Email Logs | 30 days |