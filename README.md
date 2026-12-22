# ClassMark — Teacher & Admin Marks Portal

A comfortable, teacher-friendly web application for schools to record grades (Nursery to Class 2) and numeric marks with automatic percentage, A1–D grading, and class position (Class 3 to Class 12), synced in the background to **Google Sheets**.

## Class Rules & Grading

- **Nursery, LKG, UKG (Grade-Only, No Marks)**:
  - Default subjects: **Hindi, English, Maths**.
  - Teachers select grades (`A+`, `A`, `B+`, `B`, `C`, `D`, or `AB` for Absent) per subject; overall grade is calculated automatically without numeric marks, percentage, or rank.
- **Class 1 & Class 2 (Grade-Only, No Marks)**:
  - Default subjects: **Hindi, English, Maths, EVS**.
  - Uses Grade-Only mode (no numeric marks).
- **Class 3 to Class 12 (Marks + A1–D Grading + Class Position)**:
  - Default subjects: **Hindi, English, Maths, Science, Social Studies, Computer** (plus **Sanskrit** from **Class 5 onwards**).
  - Grading scale:
    - `90–100`: **A1**
    - `80–89`: **A2**
    - `70–79`: **B1**
    - `60–69`: **B2**
    - `50–59`: **C1**
    - `40–49`: **C2**
    - `33–39`: **D**
    - `Below 33`: **No Grade**

## Key Features
- **Teacher Comfort**: Sticky student name/roll columns, student search box, `+ 1 Student` & `+ 5 Students` buttons, keyboard `Enter`/`Arrow` vertical navigation, and a sticky bottom **Save & Sync Data** bar.
- **Teacher Editing**: Teachers can load and edit previously saved classes from the top dropdown without seeing Google Sheet URLs.
- **Admin Dashboard**: Protected via server-side verification in `Code.gs`; view/edit all entered sheets, manage class-wise subject visibility, Grade-Only classes, exam-wise max marks, and publish to the `Marks Portal - Master Config` Google Sheet.

## Redeploy `Code.gs`
After updating [google-apps-script/Code.gs](google-apps-script/Code.gs):
1. Open your project at [script.google.com](https://script.google.com/).
2. Paste the updated `Code.gs` and optionally run `initializeMasterPortal` once from the editor.
3. Click **Deploy → Manage deployments → Edit (pencil icon) → Version: New version → Deploy**.
