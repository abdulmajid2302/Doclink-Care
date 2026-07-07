# DocLink Web Application — User Acceptance Testing (UAT) Guide

**Version:** 2.0  
**Last updated:** July 2026  
**Live site:** [doclink.life](https://doclink.life)

This testing guide is designed for classmates and testers to evaluate the features, usability, and performance of the **DocLink** healthcare application across all four portals:

| Portal | Route | Who tests it |
|--------|-------|--------------|
| **Patient Portal** | `/patient` | All testers |
| **Doctor Portal** | `/doctor` | All testers |
| **Clinic Assistant Portal** | `/assistant` | Requires doctor-created assistant account |
| **Admin Panel** | Configured admin path (e.g. `/master-panel`) | Instructor / assigned admin tester only |

As a tester, go through the scenarios step-by-step, answer the review questions, rate each section from **1 (Poor)** to **5 (Excellent)**, and write down any feedback or issues encountered.

**Tester name:** _______________________  
**Date:** _______________________  
**Device used:** ☐ Desktop  ☐ Mobile  ☐ Tablet  
**Browser:** _______________________

---

# PART 1: PATIENT PORTAL TESTING

## Section 1: Authentication & Basic Controls

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **1.1 Patient Registration (Signup)** | 1. Go to `/patient/signup`.<br>2. Fill in name, email, phone, password, and city.<br>3. Submit the signup form. | • Did you receive clear validation feedback if fields were missing?<br>• Was password strength shown?<br>• Were you redirected successfully to the dashboard? | | |
| **1.2 Patient Login & Logout** | 1. Log in with registered credentials at `/patient/login`.<br>2. Log out using the logout button in the navbar/menu. | • Did login work smoothly?<br>• Did logout redirect correctly and clear your session? | | |
| **1.3 Google Sign-In (Patient)** | 1. On login or signup page, click **Continue with Google**.<br>2. Complete Google authentication.<br>3. Confirm you land on the patient dashboard. | • Did Google sign-in work without errors?<br>• Was your name/profile loaded correctly?<br>• If account already exists, did it log you in instead of duplicating? | | |
| **1.4 Forgot Password (OTP Reset)** | 1. Click **Forgot Password** on the login page.<br>2. Enter your registered email and request OTP.<br>3. Enter the 6-digit OTP from email.<br>4. Set a new password and log in. | • Did the OTP arrive (check spam folder)?<br>• Were error messages clear for wrong OTP or expired code?<br>• Could you log in with the new password? | | |
| **1.5 Language Selection (English / Urdu / Sindhi)** | 1. Click the language dropdown in the navbar.<br>2. Switch from English → Urdu → Sindhi. | • Did the layout adjust instantly (RTL for Urdu/Sindhi)?<br>• Did critical labels and headings translate correctly? | | |
| **1.6 Appearance Toggle (Dark Mode)** | 1. Find the theme toggle (sun/moon icon) in the dropdown or drawer.<br>2. Switch between light and dark modes. | • Did all page elements transition smoothly?<br>• Is text contrast comfortable in dark mode? | | |
| **1.7 Voice Guide (Accessibility)** | 1. Find the **Voice Guide** button (bottom corner — Accessibility).<br>2. Turn it ON.<br>3. Click any heading or paragraph on the page. | • Did the selected text read aloud clearly?<br>• Did Urdu/Sindhi text sound natural?<br>• Could you turn Voice Guide OFF easily? | | |

---

## Section 2: Doctor Discovery & Search

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **2.1 Search by Doctor Name / Specialty** | 1. Type a doctor's name (e.g., "Majid") or specialty (e.g., "Cardiologist") in the search bar. | • Did search show autocomplete suggestions?<br>• Did results update dynamically as you typed? | | |
| **2.2 Filter by Category Dropdown** | 1. Click the specialty category filter.<br>2. Select a specific specialty (e.g., "Skin & Hair Doctor"). | • Did the directory show only doctors matching that specialty? | | |
| **2.3 "Near Me" (Location-Based Filter)** | 1. Enable the **Near Me** / Location chip.<br>2. Allow browser location access when prompted. | • Did the system retrieve your location?<br>• Did it show nearby doctors or fall back gracefully? | | |
| **2.4 Elite / Top-Rated Doctors** | 1. Click the **Elite** or **Top-Rated** tab in the patient navbar.<br>2. Browse the featured doctor list. | • Did elite doctors display with correct ratings and badges?<br>• Could you open a profile and book from this view? | | |
| **2.5 Platform Announcements** | 1. Log in as a patient.<br>2. Check for any announcement banner at the top of the dashboard. | • Was the announcement visible and readable?<br>• Could you dismiss it (if dismissible)? | | |

---

## Section 3: Smart AI Health Assistant (MediGenius)

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **3.1 Symptom Input (English & Urdu)** | 1. Click the AI Assistant button (floating Bot icon).<br>2. Type in English (e.g., "I have a headache for 2 days").<br>3. Close, reopen, and type Roman Urdu (e.g., "mere sar me dard hai"). | • Did the AI match response language to your input?<br>• Did it ask follow-up questions if symptoms were vague?<br>• Were doctor recommendations appropriate? | | |
| **3.2 Audio Symptom Input (Voice Message)** | 1. Click the microphone icon in the AI chat.<br>2. Record a brief symptom description.<br>3. Send the recording. | • Did the AI transcribe your voice into text?<br>• Was the transcription accurate? | | |
| **3.3 AI Voice Output (Text-to-Speech)** | 1. After the AI answers, click the speaker icon next to the response. | • Did the AI read the response aloud clearly?<br>• Was speech natural and speed-appropriate (especially Urdu/Sindhi)? | | |
| **3.4 AI Help Bot** | 1. Open the mobile menu drawer or AI help assistant.<br>2. Ask platform questions (e.g., "booking kaise karein?"). | • Did the AI answer accurately about DocLink features? | | |

---

## Section 4: Appointment Booking & Management

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **4.1 Viewing Doctor Profile & Reviews** | 1. Click a doctor card to view the full profile.<br>2. Read biography, fees, clinic locations, and reviews. | • Is the profile layout clean and premium?<br>• Could you read previous patient reviews?<br>• Were multiple clinic locations shown (if applicable)? | | |
| **4.2 Booking an Appointment** | 1. Click **Book Now** on a doctor card or profile.<br>2. Select clinic (if multiple), date, and time slot.<br>3. Confirm the booking request. | • Did the modal show correct pricing and doctor info?<br>• Were only available (unbooked) slots shown?<br>• Was the request submitted successfully? | | |
| **4.3 Appointments Dashboard & Status** | 1. Navigate to the **Appointments** tab in the navbar. | • Can you see upcoming appointments?<br>• Is status clear (Pending, Confirmed, Completed, Cancelled)?<br>• Are clinic-desk bookings labeled differently (if any)? | | |
| **4.4 Downloading Receipt** | 1. Open a confirmed appointment card.<br>2. Click **Download Receipt**. | • Did the PDF download properly?<br>• Is the receipt formatting clear and professional? | | |
| **4.5 Appointment Cancellation** | 1. Select a pending or confirmed appointment.<br>2. Click **Cancel Appointment**. | • Did the system show a confirmation prompt?<br>• Did status update immediately to "Cancelled"? | | |
| **4.6 Viewing Prescription (Post-Visit)** | 1. After a doctor marks your appointment **Completed** with a prescription, open that appointment.<br>2. View or download the prescription/report. | • Is the prescription visible with diagnosis and medicines?<br>• Could you download it as PDF? | | |

---

## Section 5: Patient Profile & Reviews

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **5.1 Patient Profile Management** | 1. Go to **Profile** tab (`/patient#profile`).<br>2. Update name, phone, city, or profile photo.<br>3. Save changes (OTP verification may be required for sensitive updates). | • Did changes save successfully?<br>• Did profile photo upload and display correctly?<br>• Was OTP verification clear if prompted? | | |
| **5.2 Writing a Doctor Review** | 1. Go to completed/past appointments.<br>2. Select an appointment and click **Submit Review**.<br>3. Give a star rating and comment. | • Did the review modal display correctly?<br>• Did the review appear on the doctor's profile page? | | |

---

# PART 2: DOCTOR PORTAL TESTING

## Section 6: Doctor Authentication & Profile Onboarding

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **6.1 Doctor Registration (Multi-Step Signup)** | 1. Go to `/doctor/signup` via **Join as Doctor**.<br>2. Complete all steps:<br>&nbsp;&nbsp;• Step 1: Personal info (CNIC, phone, password)<br>&nbsp;&nbsp;• Step 2: Professional details (PMDC, specialty, license upload)<br>&nbsp;&nbsp;• Step 3: Clinic type (single/multiple)<br>&nbsp;&nbsp;• Step 4: Clinic info (city, fee, address, session duration)<br>&nbsp;&nbsp;• Step 5: Weekly schedule & accept Terms<br>3. Click **Finish Registration**. | • Did license upload accept image/PDF?<br>• Were validation warnings shown for empty fields?<br>• Did registration complete without "sign in" errors?<br>• Were you redirected to the pending-approval page? | | |
| **6.2 Doctor Account Status Check** | 1. Try to log in immediately after signup (before admin approval). | • Does the app show **Pending Admin Approval**?<br>• If rejected, does the rejection page show a reason? | | |
| **6.3 Doctor Login & Forgot Password** | 1. Log in with an approved doctor account.<br>2. (Optional) Test **Forgot Password** flow on `/doctor/forgot-password`. | • Did login work for approved doctors?<br>• Did forgot-password OTP flow work? | | |
| **6.4 Doctor Profile Setup** | 1. Navigate to **Profile** tab.<br>2. Update biography, experience, consultation fee, and profile image. | • Were changes saved successfully?<br>• Did profile image upload and display correctly? | | |
| **6.5 Manage Clinics & Slot Setup** | 1. Go to **Clinics** tab (`/doctor/clinics`).<br>2. Add a clinic (name, city, address, fee).<br>3. Set weekly timings (e.g., Mon–Fri 9 AM–5 PM) and session duration.<br>4. Edit or delete a clinic. | • Did adding slots and clinics work without issues?<br>• Did the system auto-calculate available slots?<br>• Could you edit/delete a clinic? | | |

---

## Section 7: Dashboard Stats & Patient Management

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **7.1 Dashboard Statistics Overview** | 1. Go to the main Doctor Dashboard (`/doctor/home`). | • Do stat cards show appointments, earnings, patients, and reviews?<br>• Are counters and charts displaying clearly? | | |
| **7.2 Managing Appointment Requests** | 1. Open **Appointments** tab.<br>2. Accept/confirm a pending appointment.<br>3. Reject or cancel another request.<br>4. Mark a completed visit with a prescription. | • Did status update instantly?<br>• Did dashboard stats change accordingly?<br>• Could you add diagnosis, medicines, and notes when completing? | | |
| **7.3 Patient Directory** | 1. Click **Patients** in the sidebar.<br>2. Open a patient record.<br>3. Use the navbar patient search bar. | • Does it list patients who booked with you?<br>• Can you view appointment history and prescriptions?<br>• Did navbar search find patients by name/phone? | | |
| **7.4 Prescription & PDF Export** | 1. Complete an appointment with prescription details.<br>2. Download the prescription PDF from the appointments list. | • Was the prescription form easy to fill?<br>• Did the PDF include doctor info, diagnosis, and medicines? | | |
| **7.5 Reviewing Patient Feedback** | 1. Click **Reviews** in the sidebar. | • Can you see ratings, stars, and comments?<br>• Is there an option to delete inappropriate reviews? | | |

---

## Section 8: Clinic Desk & Assistant Management

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **8.1 Clinic Desk Overview** | 1. Click **Clinic Desk** in the doctor sidebar.<br>2. Review the Overview tab (stats, today's queue, assistant portal link). | • Did the page load without navigation errors?<br>• Are today's queue and stats accurate?<br>• Is the assistant login URL shown clearly? | | |
| **8.2 Creating a Clinic Assistant** | 1. In Clinic Desk, go to the **Assistants** tab.<br>2. Click to add a new assistant.<br>3. Enter name, email, password, and phone.<br>4. Copy the generated credentials. | • Was the assistant created successfully?<br>• Did copy-credentials work?<br>• Could you deactivate/remove an assistant? | | |
| **8.3 Clinic Desk Schedule & Quick Links** | 1. Check the **Schedule** tab in Clinic Desk.<br>2. Use quick links to Appointments, Patients, or Manage Clinics. | • Does the schedule reflect your clinic timings?<br>• Did quick navigation links work? | | |

---

## Section 9: Doctor Settings & Notifications

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **9.1 Real-Time Notifications** | 1. Have a patient (or assistant) book an appointment.<br>2. Check the notification bell icon on the doctor dashboard. | • Did you receive an alert for the new booking?<br>• Did marking as read clear the unread badge? | | |
| **9.2 Settings & Password Update** | 1. Go to **Settings** tab.<br>2. Change password (old + new password).<br>3. Try logging in with old password (should fail). | • Did password change succeed?<br>• Did old password correctly fail on next login? | | |
| **9.3 Sidebar Language Switcher** | 1. In the doctor sidebar, switch language: EN → اردو → سنڌي. | • Did sidebar labels translate?<br>• Did RTL layout work for Urdu/Sindhi? | | |
| **9.4 Doctor Announcements** | 1. After admin sends a broadcast (see Part 4), check the doctor dashboard banner. | • Was the announcement visible on the doctor portal?<br>• Was it readable in your selected language? | | |
| **9.5 Sidebar Navigation & Logout** | 1. Test all sidebar items (Dashboard, Appointments, Patients, Clinics, Clinic Desk, Reviews, Profile, Settings).<br>2. Click **Logout** at the bottom of the sidebar. | • Did every sidebar link navigate correctly?<br>• Was Logout visible and not blocked by Voice Guide?<br>• Did logout show a confirmation prompt? | | |

---

# PART 3: CLINIC ASSISTANT PORTAL TESTING

> **Prerequisite:** A doctor must create an assistant account in **Clinic Desk** (Section 8.2) before testing this part.

## Section 10: Assistant Authentication & Front Desk

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **10.1 Assistant Login** | 1. Go to `/assistant/login`.<br>2. Log in with assistant credentials from Section 8.2.<br>3. (Optional) Test **Sign in with Google** if assistant email is a Google account. | • Did login succeed with doctor-provided credentials?<br>• Was the correct clinic/doctor name shown? | | |
| **10.2 Assistant Dashboard** | 1. Review the home dashboard after login.<br>2. Check today's appointments and clinic stats. | • Are today's appointments listed correctly?<br>• Is the shift/time widget accurate? | | |
| **10.3 Walk-in Registration & Booking** | 1. Go to **Walk-in Desk**.<br>2. Register a new walk-in patient (name, phone, etc.).<br>3. Select an available slot and confirm booking. | • Was patient registration smooth?<br>• Did the slot book successfully?<br>• Did the appointment appear on the doctor's dashboard? | | |
| **10.4 Fixed Slot Desk** | 1. Go to **Fixed Slots** tab.<br>2. Browse available slots by date.<br>3. Book a slot for an existing or new patient. | • Were only unbooked slots selectable?<br>• Did booking reflect on doctor appointments with "clinic desk" source? | | |
| **10.5 Managing Appointments** | 1. Open **Appointments** in the assistant portal.<br>2. Update an appointment status (e.g., confirm or complete). | • Could you view and update appointment status?<br>• Did changes sync to the doctor portal? | | |
| **10.6 Assistant Logout** | 1. Log out from the assistant portal. | • Did logout clear the session?<br>• Were you redirected to the login page? | | |

---

# PART 4: ADMIN PANEL TESTING

> **Note:** Admin testing requires instructor-provided credentials and the configured admin path (e.g. `/master-panel`). Only assigned testers should complete this section.

## Section 11: Admin Verification & Platform Management

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **11.1 Admin Login** | 1. Go to the admin login page.<br>2. Log in with admin credentials. | • Did admin login work securely?<br>• Was the dashboard accessible? | | |
| **11.2 Doctor Verification** | 1. Open **Doctors** management.<br>2. Find a pending doctor application.<br>3. View/download the license document.<br>4. Approve or reject the application. | • Could you view license documents?<br>• Did approve/reject update the doctor's login status? | | |
| **11.3 Mark Doctor as Elite** | 1. Select an approved doctor.<br>2. Toggle **Elite** status. | • Did the doctor appear in the patient's Elite/Top-Rated tab? | | |
| **11.4 Patient Management** | 1. Open **Patients** directory.<br>2. View a patient profile.<br>3. Suspend or edit a test account (if instructed). | • Was patient data displayed correctly?<br>• Did suspend/unsuspend work? | | |
| **11.5 Broadcast Announcements** | 1. Go to **Broadcast**.<br>2. Send an announcement to patients and/or doctors.<br>3. Verify it appears on the respective portals (Sections 2.5 and 9.4). | • Was the broadcast sent successfully?<br>• Did target users see the announcement? | | |
| **11.6 Analytics Dashboard** | 1. Open **Analytics**.<br>2. Review platform metrics and charts. | • Do charts load without errors?<br>• Do numbers look reasonable? | | |
| **11.7 Review Moderation** | 1. Open **Reviews** management.<br>2. Remove or add a manual review (if supported). | • Did moderation actions save correctly? | | |

---

# PART 5: CROSS-PORTAL INTEGRATION TESTS

Complete these with **two testers** (one patient/assistant, one doctor) working together.

| Scenario / Task | Steps to Execute | Review Questions | Rating (1-5) | Tester Comments & Observations |
| :--- | :--- | :--- | :---: | :--- |
| **12.1 Patient Books → Doctor Confirms** | 1. Patient books an appointment.<br>2. Doctor receives notification and confirms.<br>3. Patient checks appointment status. | • Did the full flow work end-to-end?<br>• Did status change from Pending → Confirmed on both sides? | | |
| **12.2 Walk-in → Doctor Sees Booking** | 1. Assistant registers a walk-in and books a slot.<br>2. Doctor checks Appointments and Clinic Desk queue. | • Did the booking appear on the doctor dashboard?<br>• Was it labeled as clinic-desk / assistant booking? | | |
| **12.3 Complete Visit → Patient Sees Prescription** | 1. Doctor marks appointment completed with prescription.<br>2. Patient opens the appointment in their portal. | • Did prescription appear for the patient?<br>• Could the patient download the report? | | |
| **12.4 Signup → Admin Approve → Doctor Login** | 1. New doctor completes signup.<br>2. Admin approves.<br>3. Doctor logs in and accesses dashboard. | • Did the approval gate work correctly?<br>• Did rejected doctors see a clear rejection message? | | |

---

# PART 6: OVERALL SYSTEM RATING

Please rate the following dimensions on a scale of **1 to 5**:

| Metric | Rating (1-5) | Comments / Areas of Improvement |
| :--- | :---: | :--- |
| **Visual Aesthetics & Styling** (colors, premium feel, animations, theme responsiveness) | | |
| **Cross-Portal Consistency** (patient booking ↔ doctor dashboard ↔ clinic desk sync) | | |
| **Performance & Speed** (AI responses, schedule loading, status updates) | | |
| **Mobile Responsiveness** (all portals on phone screens) | | |
| **Error Handling** (clear messages, validation, boundary conditions) | | |
| **Accessibility** (Voice Guide, RTL languages, dark mode, contrast) | | |
| **Security & Trust** (verification, OTP flows, role-based access) | | |

### General Tester Feedback & Suggestions

- **What did you like most about the software?**

  _________________________________________________________________

- **What is the most critical bug or issue you discovered?**

  _________________________________________________________________

- **Which portal needs the most improvement?** ☐ Patient  ☐ Doctor  ☐ Assistant  ☐ Admin

- **Any other suggestions for future versions?**

  _________________________________________________________________

---

## Appendix: Quick Reference — New Features Since UAT v1.0

| Feature | Where to find it |
|---------|------------------|
| Google Sign-In | Patient login/signup, Assistant login |
| Forgot Password (OTP) | Patient & Doctor login pages |
| Voice Guide | Bottom corner on all portals |
| Elite / Top-Rated doctors | Patient navbar tab |
| Multi-step doctor signup (5 steps) | `/doctor/signup` |
| Manage Clinics (separate page) | Doctor sidebar → Clinics |
| Clinic Desk | Doctor sidebar → Clinic Desk |
| Assistant account creation | Clinic Desk → Assistants tab |
| Walk-in & slot booking | `/assistant/walk-in`, `/assistant/slots` |
| Prescriptions & PDF export | Doctor Appointments → Complete visit |
| Patient search (doctor navbar) | Doctor dashboard top bar |
| Sidebar language (EN/Urdu/Sindhi) | Doctor sidebar |
| Platform announcements | Admin Broadcast → Patient/Doctor banners |
| Admin doctor verification | Admin → Doctors |
| Real-time notifications | Doctor notification bell |

---

*Thank you for testing DocLink! Your feedback is invaluable to improving patient care.*
