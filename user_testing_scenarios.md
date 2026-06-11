# DocLink Web Application — User Acceptance Testing (UAT) Guide

This testing guide is designed for classmates and testers to evaluate the features, usability, and performance of both the **Patient Portal** and **Doctor Portal** in the **DocLink** healthcare application. 

As a tester, please go through the following scenarios step-by-step, answer the questions, rate each section from **1 (Poor)** to **5 (Excellent)**, and write down any feedback or issues encountered.

---

# PART 1: PATIENT PORTAL TESTING

## Section 1: Authentication & Basic Controls

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **1.1 Patient Registration (Signup)** | 1. Go to the signup page.<br>2. Fill in name, email, password, and city.<br>3. Submit the signup form. | • Did you receive clear validation feedback if fields were missing?<br>• Were you redirected successfully to the login/dashboard? | | |
| **1.2 Patient Login & Logout** | 1. Log in with the registered credentials.<br>2. Log out using the logout button in the navbar/menu. | • Did the login work smoothly?<br>• Did logout redirect you correctly and clear your session? | | |
| **1.3 Language Selection (Urdu/Sindhi/English)** | 1. Click the language dropdown in the navbar.<br>2. Switch from English to Urdu, and then to Sindhi. | • Did the website layout adjust instantly (e.g., RTL for Urdu/Sindhi)?<br>• Did critical labels and headings translate correctly? | | |
| **1.4 Appearance Toggle (Dark Mode)** | 1. Find the theme toggle (sun/moon icon) in the dropdown or drawer.<br>2. Switch between light and dark modes. | • Did all page elements transition smoothly to dark/light colors?<br>• Is the text contrast comfortable to read in dark mode? | | |

---

## Section 2: Doctor Discovery & Search

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **2.1 Search by Doctor Name / Specialty** | 1. Type a doctor's name (e.g., "Majid") or a specialty (e.g., "Cardiologist") in the search bar. | • Did the search show autocomplete suggestions?<br>• Did the search results update dynamically as you typed? | | |
| **2.2 Filter by Category Dropdown** | 1. Click the specialty category filter.<br>2. Select a specific specialty (e.g., "Skin & Hair Doctor"). | • Did the directory correctly display only doctors matching that specialty? | | |
| **2.3 "Near Me" (Location-Based Filter)** | 1. Enable the "Near Me" / Location chip.<br>2. Allow browser location access when prompted. | • Did the system successfully retrieve your location?<br>• Did it display nearby doctors or fall back gracefully to a nationwide list? | | |

---

## Section 3: Smart AI Health Assistant (MediGenius)

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **3.1 Symptom Input (English & Urdu)** | 1. Click the AI Assistant button (floating Bot icon).<br>2. Type in English (e.g., "I have a headache for 2 days").<br>3. Close the modal, reopen, and type in Roman Urdu (e.g., "mere sar me dard hai"). | • Did the AI match the response script to your input language?<br>• Did the AI ask a warm follow-up question if symptoms were vague?<br>• Were doctor recommendations appropriate? | | |
| **3.2 Audio Symptom Input (Voice Message)** | 1. Click the microphone icon in the AI chat.<br>2. Record a brief description of your symptoms.<br>3. Send the recording. | • Did the AI successfully transcribe your voice into English text?<br>• Was the transcription accurate? | | |
| **3.3 AI Voice Output (Text-to-Speech)** | 1. Once the AI answers, click the speaker icon next to the AI response. | • Did the AI read the response aloud clearly?<br>• Did the speech sound natural and speed-appropriate (especially Urdu/Sindhi)? | | |
| **3.4 AI Help Bot** | 1. Open the mobile menu drawer or navigate to the AI help assistant.<br>2. Ask platform questions (e.g., "booking kaise karein?"). | • Did the AI answer accurately about DocLink platform features? | | |

---

## Section 4: Appointment Booking & Management

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **4.1 Viewing Doctor Profile & Reviews** | 1. Click on a doctor's card to view their full profile.<br>2. Read their biography, consultation fees, and reviews. | • Is the profile layout clean and premium?<br>• Could you read previous patient reviews? | | |
| **4.2 Booking an Appointment** | 1. Click "Book Now" on a doctor's card or profile.<br>2. Select a date and preferred time slot.<br>3. Confirm the booking request. | • Did the booking modal show the correct pricing and doctor info?<br>• Was the appointment request submitted successfully? | | |
| **4.3 Appointments Dashboard & Status** | 1. Navigate to the "Appointments" tab in the navbar. | • Can you see your upcoming appointments?<br>• Is the status of the appointment clear (e.g., Pending, Confirmed)? | | |
| **4.4 Downloading Receipt** | 1. Open a confirmed appointment details card.<br>2. Click on "Download Receipt". | • Did the PDF receipt download properly?<br>• Is the receipt formatting clear and professional? | | |
| **4.5 Appointment Cancellation** | 1. Select a pending or confirmed appointment.<br>2. Click "Cancel Appointment". | • Did the system show a confirmation prompt?<br>• Did the status update immediately to "Cancelled"? | | |

---

## Section 5: Doctor Reviews & Feedback

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **5.1 Writing a Doctor Review** | 1. Go to your completed/past appointments list.<br>2. Select an appointment and click "Submit Review".<br>3. Give a star rating and type a comment. | • Did the review modal display correctly?<br>• After submitting, did the review show up on that doctor's profile page? | | |

---
---

# PART 2: DOCTOR PORTAL TESTING

## Section 6: Doctor Authentication & Profile Onboarding

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **6.1 Doctor Registration (Signup)** | 1. Go to the Doctor Login page and click "Join as Doctor" or signup.<br>2. Fill in credentials, PMDC number, select your specialty, and upload a PMDC License document (image/PDF). | • Did the license upload field accept files correctly?<br>• Were validation warnings shown for empty fields? | | |
| **6.2 Doctor Account Status Check** | 1. Try to log in immediately after signup. | • Does the app show that your registration is "Pending Admin Approval" or similar status warning? | | |
| **6.3 Doctor Profile Setup & Details** | 1. Log in with an approved doctor account.<br>2. Navigate to your Profile tab.<br>3. Update biography, experience, consultation fee, and profile image. | • Were you able to save changes successfully?<br>• Did the profile image upload and display correctly? | | |
| **6.4 Clinics & Slot Setup** | 1. Under profile, add a clinic (set clinic name, city, address, consultation fee).<br>2. Add time slots (e.g., Mon-Fri, 9:00 AM - 5:00 PM). | • Did adding slots and clinics work without issues?<br>• Are you able to edit or delete a clinic? | | |

---

## Section 7: Dashboard Stats & Patient Management

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **7.1 Dashboard Statistics Overview** | 1. Go to the main Doctor Dashboard screen. | • Do the stat cards accurately show total appointments, total earnings, active patients, and reviews?<br>• Are the visualizations or counters displaying clearly? | | |
| **7.2 Managing Patient Requests** | 1. Look at the "Appointment Requests" list.<br>2. Pick an incoming pending appointment and select "Accept" or "Approve".<br>3. Pick another request and select "Reject" or "Cancel". | • Did the appointment status update instantly?<br>• Did the counter stats change accordingly? | | |
| **7.3 Patient Directory** | 1. Click on the "My Patients" or "Patients" tab in the doctor dashboard. | • Does it show a clean list of all patients who have booked with you?<br>• Can you see basic patient details? | | |
| **7.4 Reviewing Patient Feedback** | 1. Click on the "Reviews" tab on the Doctor Portal dashboard. | • Can you see the list of ratings, stars, and comments left by patients?<br>• Is there an option to report/delete inappropriate reviews (if supported)? | | |

---

## Section 8: Doctor Settings & Notifications

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **8.1 Real-Time Notifications** | 1. Have a patient book an appointment with this doctor.<br>2. Look at the doctor notification bell/icon. | • Did you receive an instant alert for the new appointment?<br>• Did marking notifications as read clear the unread badge? | | |
| **8.2 Settings & Password Update** | 1. Go to Settings / Account tab.<br>2. Change the password by typing old and new password. | • Did the password change successfully?<br>• Does it prompt a login failure if you try logging in with the old password? | | |

---
---

# PART 3: OVERALL SYSTEM RATING

Please rate the following dimensions of the **DocLink** application on a scale of **1 to 5**:

| Metric | Rating (1-5) | Comments / Areas of Improvement |
| :--- | :---: | :--- |
| **Visual Aesthetics & Styling** (harmonious colors, premium modern feel, animations, theme responsiveness) | | |
| **Cross-Portal Consistency** (how well patient booking actions connect to doctor dashboard events) | | |
| **Performance & Speed** (speed of AI recommendations, loading schedules, updating statuses) | | |
| **Mobile Responsiveness** (usability of both portals on phone screens) | | |
| **Error Handling** (clear error messages, validation alerts, and boundary conditions) | | |

### General Tester Feedback & Suggestions:
- **What did you like most about the software?**
- **What is the most critical bug or issue you discovered?**
- **Any other suggestions for future versions?**

---
*Thank you for testing DocLink! Your feedback is invaluable to improving patient care.*
