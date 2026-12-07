---
name: v05-decisions
description: "Confirmed v0.5 choices - vision exams location, profile delete wipes everything behind a typed phrase, lab import aliases"
metadata:
  node_type: memory
  type: project
  originSessionId: 794a0c52-793b-4dce-87f1-330fb4bd363f
  modified: 2026-12-07T00:58:57.535Z
---

- Vision exams live on the Medical tab (src/app/labs.tsx). Vision comfort stays in the General Health Quick Log.
- Deleting a profile permanently wipes all of that profile's data in every store (wipeProfile in src/features/profile/utils/wipe-profile.ts). Gated by a typed phrase (settings.deletePhrase, default DELETE, trimmed and case-insensitive) and then confirmDelete.
- The Carilion, CentraCare and Privia lab-name aliases were approved as listed. scripts/check-lab-aliases.ts and scripts/check-lab-parser.ts must pass.
- Phase 2 (done 2026-12-07): panel forms use core plus a collapsed Expanded section, never save blanks (untouched blanks keep old values, explicit clears remove them). Out-of-panel markers save as separate results in their home panel, linked by a shared reportID. Custom markers use cm_ keys. Lab panel pins and retake dates live in labs-store.
- Clinician Book (clinicians-store) and in-app-only reminders (reminders-store, kinds appointment/refill/lab_retake/prep/referral, due soon = 3 days) are on Medical. Reports has a "Before your visit" card. Reminders never send OS notifications; the notice text must stay.
- Phase 3 (done 2026-12-07): Log is five Quick Log pop-up forms (Daily, Full Body & Tailor Audit, Mental Health, General Health, Custom) in quick-log-sheet.tsx. Each saves only its own keys via saveDraft({keys, session: true}); sleep/wake ride along with the first save. The Daily form fields are per profile (log-store dailyForm, in wipeProfile), edited in setup step 4, in the profile sheet and in Settings, through the global DailyFormSheet. Hydration moved to Nutrition (hydration-card.tsx, saves the hydration section keys). DisclaimerFooter is on all five tabs. Sheet has keyboardRoom for buttons that sit below a text field.
- Known pre-existing require cycle: nutrition-store, profile-store and selection-store (not added by Phase 3).

**Why:** The user confirmed these during v0.5 Phases 1-3.
**How to apply:** Any new per-profile store must be added to wipeProfile. Keep the typed phrase before confirmDelete. Re-run both check scripts after any parser or catalog change.
