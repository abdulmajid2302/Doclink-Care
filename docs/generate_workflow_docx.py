"""Generate docs/WORKFLOW.docx"""
from docx import Document
from docx.shared import Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from pathlib import Path

OUT = Path(__file__).resolve().parent / "WORKFLOW.docx"
doc = Document()

title = doc.add_heading("DocLink — Platform Workflow", 0)
title.alignment = WD_ALIGN_PARAGRAPH.CENTER

meta = doc.add_paragraph()
meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
meta.add_run("Operational Workflow Document\n").bold = True
meta.add_run("Product: doclink.life  |  Market: Pakistan\n")
meta.add_run(
    "This document describes how work flows through DocLink — from patient discovery "
    "to appointment completion — across all user roles."
)
doc.add_paragraph()

doc.add_heading("Table of Contents", level=1)
for item in [
    "1. Overview", "2. Patient Workflow", "3. Doctor Workflow",
    "4. Clinic Assistant Workflow", "5. Admin Workflow",
    "6. Appointment Lifecycle", "7. AI Discovery Workflow",
    "8. Verification Workflow", "9. Summary",
]:
    doc.add_paragraph(item, style="List Number")
doc.add_page_break()

def add_table(headers, rows):
    t = doc.add_table(rows=1 + len(rows), cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(headers):
        t.rows[0].cells[i].text = h
        for r in t.rows[0].cells[i].paragraphs[0].runs:
            r.bold = True
    for ri, row in enumerate(rows, start=1):
        for ci, val in enumerate(row):
            t.rows[ri].cells[ci].text = val
    doc.add_paragraph()

doc.add_heading("1. Overview", level=1)
doc.add_paragraph("DocLink connects four roles in a single healthcare workflow.")
add_table(
    ["Role", "Portal", "Primary Responsibility"],
    [
        ("Patient", "/patient", "Find doctors, book appointments, manage care"),
        ("Doctor", "/doctor", "Profile, clinics, schedule, appointments, patients"),
        ("Assistant", "/assistant", "Walk-ins, slot desk, clinic appointments"),
        ("Admin", "Admin panel", "Doctor verification, users, analytics, broadcasts"),
    ],
)

doc.add_heading("2. Patient Workflow", level=1)
doc.add_heading("2.1 Registration & Login", level=2)
for s in ["Visit doclink.life", "Register (email / Google) OR Login",
          "Complete profile", "Access Patient Dashboard"]:
    doc.add_paragraph(s, style="List Bullet")

doc.add_heading("2.2 Finding a Doctor", level=2)
doc.add_paragraph("Path A — AI: MediGenius → symptoms → specialty → doctor list")
doc.add_paragraph("Path B — Search: name / specialty / category")
doc.add_paragraph("Path C — Near Me: location → proximity → distance sort")

doc.add_heading("2.3 Booking", level=2)
for s in ["View doctor profile", "Choose clinic and slot", "Confirm booking", "Attend and review"]:
    doc.add_paragraph(s, style="List Number")

doc.add_heading("3. Doctor Workflow", level=1)
doc.add_heading("3.1 Registration", level=2)
for s in [
    "Step 1: Personal info (CNIC, phone)", "Step 2: PMDC / license",
    "Step 3: Clinic type", "Step 4: Clinic info (city, fee, location)",
    "Step 5: Schedule & terms", "Admin approval → Dashboard access",
]:
    doc.add_paragraph(s, style="List Number")

doc.add_heading("3.2 Daily Operations", level=2)
for s in ["Dashboard", "Appointments", "Patients", "Manage Clinics",
          "Clinic Desk", "Reviews", "Settings"]:
    doc.add_paragraph(s, style="List Bullet")

doc.add_heading("3.3 Schedule & Slots", level=2)
for s in ["Set hours + session duration", "Auto-calculate slots",
          "Optional daily cap override", "Slots open for booking"]:
    doc.add_paragraph(s, style="List Number")

doc.add_heading("4. Clinic Assistant Workflow", level=1)
for s in ["Login → Dashboard", "Walk-In registration", "Slot Desk", "Appointments"]:
    doc.add_paragraph(s, style="List Bullet")

doc.add_heading("5. Admin Workflow", level=1)
for s in ["Verify pending doctors", "Manage doctors & patients",
          "Analytics", "Broadcast", "Review moderation"]:
    doc.add_paragraph(s, style="List Bullet")

doc.add_heading("6. Appointment Lifecycle", level=1)
add_table(
    ["Status", "Who Acts", "What Happens"],
    [
        ("Pending", "System", "Slot reserved after booking"),
        ("Confirmed", "Doctor / Assistant", "Visit acknowledged"),
        ("Completed", "Doctor", "Consultation finished"),
        ("Cancelled", "Patient / Doctor", "Slot released"),
    ],
)

doc.add_heading("7. AI Discovery Workflow", level=1)
for s in ["Open MediGenius", "Describe symptoms", "Gemini triage",
          "Specialty match", "Doctor list", "Book appointment"]:
    doc.add_paragraph(s, style="List Number")

doc.add_heading("8. Verification Workflow", level=1)
for s in ["Doctor signup + documents", "Status: Pending", "Admin review",
          "Approve → listed publicly", "Reject → not listed"]:
    doc.add_paragraph(s, style="List Number")

doc.add_heading("9. Summary", level=1)
add_table(
    ["Workflow", "Start", "End"],
    [
        ("Patient", "Register / login", "Book → attend → review"),
        ("Doctor", "Signup → approval", "Manage clinics → serve patients"),
        ("Assistant", "Login at clinic", "Walk-ins & slots"),
        ("Admin", "Login to panel", "Verify & govern platform"),
        ("Appointment", "Slot booked", "Completed or cancelled"),
        ("AI", "Symptom input", "Doctor list for booking"),
        ("Verification", "Doctor applies", "Admin approves or rejects"),
    ],
)

footer = doc.add_paragraph()
footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = footer.add_run("DocLink — Verified care, intelligent discovery, seamless booking.")
r.bold = True
r.font.color.rgb = RGBColor(0x38, 0xB6, 0xFF)

doc.save(str(OUT))
print("OK:", OUT, "size:", OUT.stat().st_size)
