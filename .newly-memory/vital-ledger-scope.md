---
name: vital-ledger-scope
description: "What Vital Baselines (formerly Vital Ledger) is and its hard constraints (offline, no login, manual entry, themes)"
metadata:
  node_type: memory
  type: project
  originSessionId: 794a0c52-793b-4dce-87f1-330fb4bd363f
  modified: 2026-12-05T21:44:53.242Z
---

Vital Baselines (renamed from Vital Ledger, Dec 2026; the name is editable in Settings) is Michael's personal offline-only health baseline app. Its tabs are Log, Nutrition, Trends, Medical and Reports. Data lives in local SQLite (zustand persisted via expo-sqlite kv-store), with no login, no cloud and a prominent non-diagnostic disclaimer. It has an optional device lock. Themes are Light, Dark and System: the dark accent is cyan #22D3EE with #04131A text on it, and the light accent is crimson #BE123C with white text on it.

**Why:** He asked explicitly for no accounts or cloud, and for liability guardrails: no diagnosis, medication advice, OAuth, OCR or clinical rules. Data is manual entry only, and range tags read Below/Within/Above Range.
**How to apply:**
- Never add a backend, sign-in or an account integration unless he asks. Local Oura JSON/CSV file import is allowed (his Dec 2026 spec); the card "Oura Ring · file import" shows on Log › Daily when the wearable section is selected.
- First launch is two steps: purposes (with "Skip · Health & Labs default"), then "Create Your Profile" (name, Male/Female/Custom, units). Nothing is auto-created.
- Zero fake data: a fresh install has no rows and no personal name. "Default Profile" is used only when the name is skipped. Sample data loads only from Settings → Sample data (`seed-` ids), and removing it goes through confirmDelete.
- Reports has visit presets.
- First launch is now 3 steps: purposes, Create Profile, then the metric picker (Daily/Periodic/Exams & Labs/Nutrition, with Select all, Clear and "+ Add custom"). Unselected items are hidden, never deleted. The selection (store key 'vl-selection', per profile) filters Log, Nutrition, Trends, Labs and the report sections and presets. A profile with no selection shows everything. Settings › Choose tracked metrics reopens the picker.
- Reports has "Transfer Between Devices" (a dated JSON snapshot plus the "How to Transfer to Another Device" 3-step card). Backups include 'vl-selection'. Restore refuses a backup whose schemaVersion is newer than the app's, and shows the schema and record counts before restoring.
- A launch disclaimer modal ("Before you start" / "I Understand") is in place.
- Built Dec 2026: "+ Add Node" on Log (Start Blank or Load Preset → family → cadence → Select All/Core Only/Custom; cadence saved in log store `nodeCadence`, shown as "Logged weekly" on the section); Trends "Chart notes" (store 'vl-annotations', in backups, drawn as amber chart markers); optional Step 2 body basics (height, weight, age, activity) saved to nutrition targets.metabolic; Reports tile "Restore from JSON Backup". On Android, setup draws in the main window (not a Modal) so the keyboard can't cover it.
- Not built: chart notes in the PDF report.
- The feedback mailto recipient is blank until he gives an address.

Log is organized by tracking cadence: Daily, Periodic and Exams & Labs. Every view keeps its Core/Expanded toggles. On Android, Settings is drawn in the main window, not in a Modal, so a theme switch also updates the status bar.
