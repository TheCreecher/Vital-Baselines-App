---
name: vital-ledger-scope
description: "What Vital Baselines (formerly Vital Ledger) is and its hard constraints (offline, no login, manual entry, themes)"
metadata:
  node_type: memory
  type: project
  originSessionId: 794a0c52-793b-4dce-87f1-330fb4bd363f
  modified: 2026-12-10T21:58:21.766Z
---

Vital Baselines (renamed from Vital Ledger, Dec 2026; the name is editable in Settings) is Michael's personal offline-only health baseline app. Its tab bar order is Log, Nutrition, Dashboard (middle, still the startup screen via `unstable_settings.initialRouteName = 'index'`), Medical, Reports; Charts (the old Trends screen) opens from "View charts" as a full-screen overlay. Data lives in local SQLite (zustand persisted via expo-sqlite kv-store), with no login, no cloud and a prominent non-diagnostic disclaimer. It has an optional device lock. Themes are Light, Dark and System: since v0.5.5-alpha (Dec 10 2026), dark is midnight #070A14 / cards #0F1629 with a cyan #22D3EE accent (#041018 text on it) and violet #A855F7 / #C084FC, and light is warm cream #F6F4EF / cards #FFFDF9 with a teal #0E7490 accent (white text on it), violet #7C3AED, blue #2563EB, green #15803D and crimson #BE123C as danger. The tokens in src/global.css and Palettes in src/constants/theme.ts must always change together. Switches use Palette.sky (the accent).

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
- Built Dec 5 2026 (Phases 0–2 of the mental-health plan):
  - Chart notes print in the PDF as a Date/Note table and in the CSV, filtered to the date range. The Reports row only shows when the profile has a note.
  - The report-settings merge now goes key by key. Default presets are tracked in `seededPresetIDs`, so a deleted default stays deleted.
  - New optional purpose 'mental', "Mental health & behavioral", off by default and never in the defaults.
  - New Log section `mind` (Daily): mh_mood, mh_anxiety, mh_irritability, mh_focus, mh_motivation (core 1–5 ratings); mh_sleep_quality, mh_urges, mh_social (expanded); mh_episode (toggle); mh_notes (text). It is gated by the purpose even when a selection exists.
  - New quick button "Mood & behavior check-in" and an Add Node preset.
  - New "Psychiatry / Therapy" preset and a "Mental health & behavior" report section. "Include journal text" is off by default; while off, written text is reduced to a count.
- Built Dec 5 2026 (Phases 3–5):
  - Store 'vl-mind' (in backups, with restore counts) holds journal entries (slots Morning/Midday/Evening/Night/Shift-Trigger/Anytime, context tags), custom condition tags and per-profile active tags.
  - The Journal card is on Log › Daily. The Condition tags card is on Medical between Conditions and Doctor prep.
  - Both show when the mental purpose is on and either their pick (`mind:journal` / `mind:tags`) or any mind metric is selected, because older selections predate those picks.
  - Meds gained kind 'therapy', category 'mental', prescriber and adherence. Medical has an All / Mental health filter.
  - The Psychiatry / Therapy report section prints:
    - Ratings with custom mind metrics, and episodes as "Yes on N of M logged days".
    - Self-chosen tags, and journal slot and tag tallies.
    - The mental meds and therapy table, and Before the Visit.
    - Journal text and the matching CSV rows only when "Include journal text" is on.
  - Add no sample data for the mind module.
- Built Dec 6 2026 (per-section save, day totals, Hydration report):
  - Each expanded Log section card ends with "Save [Section]", which commits only that section's draft keys as an entry tagged `section`. Energy carries its tags. Sleep and fasting hours stay with the master "Save entry".
  - Cards show running day totals. Catalog `combine` flags are sum, latest and average. Fluids are counted per entry as the total, or water + zero-sugar + coffee, so a total and its parts never count twice. The summary shows "+X unsaved", and the badge reads "Na:K ratio today".
  - Hydration is its own report section and toggle. The Primary preset has it on. Custom presets saved earlier copy their Body setting into it once. The PDF shows averages over logged days, a daily totals table, custom metrics and notes. The CSV adds "Hydration (daily total)" rows.
  - The launch notice waits about 500 ms after setup closes. Before this, iOS left it as an invisible Modal that blocked every touch after onboarding.
- Built Dec 6 2026 (v0.4 Phase 1, labs catalog and ranges):
  - The catalog now covers CMP-derived markers (anion gap, BUN/creat, globulin, A/G, osmolality, eCrCl with no default range), CBC indices plus the full differential (% and absolute) and NRBC, the lipid ratios and non-HDL, and eAG.
  - CBC uses `group` subheadings. Each marker has `aliases` and `panels` (CommonPanelID chips from `utils/common-panels.ts`) but keeps a single home panelID.
  - Total cholesterol, LDL and triglycerides are now high-only ranges.
  - `LabResult.refs` holds the range printed on that report, in canonical units. `resolveRange` lets the report's range win as written; otherwise each bound falls back to the profile override, then the catalog. A strict `<` or `>` bound treats a value on the boundary as out of range.
  - Result entry has an optional "Printed range" field (parsed by `lab-import/parse-range.ts`). The panel sheet shows "(from this report)", "Included in" chips, an inline Common panels list and unsaved "Calculated from your entries" lines (`lab-derived.ts`, never eCrCl).
  - `lab-import/normalize.ts` (foldName, matchMarker, normalizeUnit, unitsCompatible) is ready for a later import phase.
  - Known and left alone: the Exams & Labs card's Expanded toggle only lists panels that are turned on in the tracking selection. "1 values" in test history and the duplicate "Within range" text predate this phase.
- Built Dec 6 2026 (v0.4 Phase 2, import + targets + body fat):
  - Labs "Import lab report" (on Labs and the Exams & Labs card): paste, clipboard or file (text, or text-layer FlateDecode PDF via `pdf-inflate.ts`/`pdf-text.ts`, 10 MB cap, no OCR). `parse-text.ts` reads rows; the review sheet edits each row, maps markers, warns on units, blocks duplicates and saves only on "Save N results".
  - `nutrition/utils/metabolic-form.ts` holds toForm/fromForm/buildMetabolic/targetsFrom, shared by the Daily targets sheet and setup. The sheet has "Use latest logged weight".
  - Setup Step 2 has an optional collapsed "Daily targets · optional" card (goal, formula, body fat, preset, live preview); targets are saved only if the card is open.
  - Body fat estimator (`body-fat-estimate.ts`: U.S. Navy and Deurenberg, 2–70%) opens inline under the Body fat field in the calculator and setup; prefills tape lengths from Log.
- Built Dec 6 2026 (v0.4 Phase 3, Dashboard + doses):
  - Shared ranges Today/7D/30D/90D/6M/1Y/All/Custom (`dashboard/utils/range.ts`, equal-length prior period) drive Dashboard and Charts.
  - Dashboard: today's dose card, range dose tally, per-group summaries (Today value or average of logged days, factual "+X unit vs the previous N days" wording only), metrics hidden unless logged in the last 7 days with a session-only "Show all", lab status (latest per marker in range, Below/Within/Above Range, text-only ranges not tagged), quick-log tiles that open Log on a section via UI store `focusSection`.
  - Meds have optional daily slot schedules (1×, 2× AM/PM, 3×, custom names; none for therapy) and "Allow combined dose". Dots cycle unmarked → taken → combined (if allowed) → missed. Store 'vl-doses' in backups, restore count "Dose marks", schema still v3; cleared with the med or profile. Reports print "Taken N of M scheduled doses (X combined, Y missed, Z unmarked)" in PDF and CSV.
  - Limits: daily slots only (no weekly schedules); Charts nutrition still skips today, the Dashboard counts it.
  - Polish pass: Charts opens on the Dashboard's range (UI store `chartsRange` via `openCharts({range, custom})`); a quick-log tile scrolls Log to the expanded section (72 px top offset).
- Support and feedback email is support@vitalbaselines.com (app Settings › Feedback and the website Support and Privacy pages).

Log is organized by tracking cadence: Daily, Periodic and Exams & Labs. Every view keeps its Core/Expanded toggles. On Android, Settings is drawn in the main window, not in a Modal, so a theme switch also updates the status bar.
