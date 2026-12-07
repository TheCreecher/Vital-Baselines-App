---
name: v05-decisions
description: "Confirmed v0.5 choices - vision exams location, profile delete wipes everything behind a typed phrase, lab import aliases"
metadata:
  node_type: memory
  type: project
  originSessionId: 794a0c52-793b-4dce-87f1-330fb4bd363f
  modified: 2026-12-07T00:09:57.604Z
---

- Vision exams live on the Medical tab (src/app/labs.tsx). Vision comfort stays in the General Health Quick Log.
- Deleting a profile permanently wipes all of that profile's data in every store (wipeProfile in src/features/profile/utils/wipe-profile.ts). Gated by a typed phrase (settings.deletePhrase, default DELETE, trimmed and case-insensitive) and then confirmDelete.
- The Carilion, CentraCare and Privia lab-name aliases were approved as listed. scripts/check-lab-aliases.ts and scripts/check-lab-parser.ts must pass.

**Why:** The user confirmed these during v0.5 Phase 1.
**How to apply:** Any new per-profile store must be added to wipeProfile. Keep the typed phrase before confirmDelete. Re-run both check scripts after any parser or catalog change.
