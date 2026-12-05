---
name: vital-ledger-scope
description: What Vital Ledger is and its hard constraints (offline, no login, design source)
metadata:
  type: project
---

Vital Ledger is Michael's personal offline-first health app: Log, Nutrition, Trends, Labs & Meds, Export tabs. Data lives in local SQLite (zustand persisted via expo-sqlite kv-store), no login, no cloud, non-diagnostic disclaimer. Always dark; the picked design images in design/*.jpg are the visual source of truth.

**Why:** He asked explicitly for no accounts or cloud and wants doctor-ready PDF exports.
**How to apply:** Never add a backend or sign-in unless he asks; keep layouts compact so everything fits above the tab bar.

Log is organized by tracking cadence (Michael's request, Dec 2026): Daily (vitals, hydration, energy, vision comfort, training, Oura card), Periodic (body measurements with Monthly/Bi-Annual badge, PAP summary with 30/90/365-day windows), Exams & Labs (Rx summary, Rx drawer, lab panels). Every view keeps Core/Expanded toggles. Oura comes in as an offline import of his unzipped Oura data export, not a live API.
