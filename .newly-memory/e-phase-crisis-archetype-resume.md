---
name: e-phase-crisis-archetype-resume
description: "v0.14.0-alpha Phase E — 988 crisis card state machine and surfaces, archetype setup step, save-as-you-go resume, picker header fix, and the setup-gating rule that bit device verification"
metadata:
  node_type: memory
  type: project
  originSessionId: 794a0c52-793b-4dce-87f1-330fb4bd363f
  modified: 2026-12-26T17:13:25.179Z
---

v0.14.0-alpha (build 1400) Phase E, committed 0577a84 on dev:

**E1 — Crisis (988) card, local-only.** REWORKED in commit e035a7d (2026-12-26): the card
is decoupled from archetype/module gating. `use-crisis-watcher.ts` watches BOTH stores'
newest entries (mind journal vs. log entry, sorted by createdAt/updatedAt/measuredAt);
log-entry text is joined by `logEntryText(values)` (string values only, trimmed, joined
with spaces) so any free-text surface — Daily "Mood & behavior notes" (mh_notes), Symptom
notes, Edema notes, custom text fields — triggers the card. `journal-with-crisis.tsx`
was DELETED; `crisis-card-host.tsx` mounts `<CrisisCardHost>` unconditionally on log.tsx
(after the gated JournalCard, before DisclaimerFooter). Match runs on the NEWEST saved
row overall. Pure state machine in `crisis-state.ts` (20 unambiguous phrases, substring,
lowercased): 2 dismissals → 8h cooldown (CRISIS_COOLDOWN_MS), handled-row IDs capped at
50, re-arms on any FRESH matching row. State persists in store `vl-crisis` (additive, no
migration, excluded from STORE_KEYS backup/restore and wipeProfile — device-local
transient state). Card: Call 988 (tel:) / Text 988 (sms:988) / Not now; phrase never
displayed. Tests: scripts/check-crisis-cooldown.ts (11 clock-injected assertions).

Device-verified (Android emulator, 2026-12-26): with Neurotypical-Default + mental
module OFF (no Journal card on Log), an Edema & Swelling entry whose "Edema notes" held
a crisis phrase raised the card with fixed copy, no phrase echo, and the privacy line
"Not now" dismiss → second matching entry re-raised it → second dismiss → third
matching entry STAYED SUPPRESSED (cooldown confirmed on-device; check rebuilt the
premise from scratch because the emulator's app storage had been wiped between
sessions — profile "M" and both prior entries were gone, so the agent re-created the
cycle fresh: card appeared, dismissed, appeared, dismissed, third entry hidden).
Test entries all deleted afterward; Log tab left empty with no crisis card. The Daily
form on the check device had only the default 8 fields (no mh_notes), which is why
edema notes were the proving surface. The crisis card's "Not now" button sits under
the floating tab bar until scrolled further — minor, consistent with known behavior.

**E2 — Archetype step + resume.** Setup is now 5 steps: archetype → purpose → profile →
metrics → daily. Archetype (Step 1): Neurotypical-Default (seeds health/labs/fitness) /
Neurodivergent-Tailored (+mental) / Custom-Unsure (seeds nothing, 20–45 min note), plus
optional 3-question self-check that ONLY suggests (≥2 yes → tailored; result copy says
"suggestion, not a diagnosis"). No skip on the archetype step itself; PurposeStep keeps
its "Skip · Health & Labs default". Resume: `setupResume { step; picked; archetype }`
persisted in settings store, written on every advance, cleared in finishMetrics. Profile
fields deliberately NOT persisted ("nothing saved until profile step finishes" holds).
Known gating rule: `SetupScreen` visible when `!onboarded || !hasProfile || setupOpen ||
metricsPending` — a device with NO profile row (fresh/wiped store) force-runs setup even
with onboarded=true. That is by design; it made the leased simulator re-run setup during
v0.14 verification. Tests: scripts/check-setup-archetype.ts (16 assertions).

**E3** — metric-picker CategoryCard header: Card now `gap-0 px-3 py-2`, header Pressable
`py-1.5`, so taps in the padding strip below the title no longer collapse the card
(device-verified pass/fail both directions).

**Journal visibility rule (device-confirmed twice, 2026-12-26):** the Journal card ITSELF
still renders on the Log tab only when the Mental health module is on AND its keys are
selected — `showJournal = mentalOn && (sel.isOn('mind:journal') || mindVisible)` in log.tsx;
`useSectionVisible('mind')` also requires one of the section's own keys (mh_* ratings) to be
picked. Journal/condition-tags ride in MIND_EXTRA_ITEMS on the 'mind' pick category. Since
commit e035a7d the 988 card is NO LONGER tied to that gate — CrisisCardHost is unconditional
on log.tsx, so crisis matching fires regardless of module/archetype. For device checks with
Neurotypical-Default + "Skip · Health & Labs default" (no Journal card on Log): the Edema &
Swelling quick form is never filtered by selection (`form !== 'edema'` in quick-log-sheet)
and always carries free-text edema notes — that is the proving surface for the crisis card.
Also: a profile-less device re-runs the full 5-step setup, which consumed ~20+ device calls
of the verification budget both passes. Pre-enable the archetype or accept the cost when
budgeting check-app calls.

**Why:** memory of what triggers the crisis card matters for any future surface that
accepts free text; the gating rule explains a confusing "forced setup" observation.
**How to apply:** when adding text surfaces, decide explicitly whether crisis matching
applies; when a device check reports forced setup, check for a missing profile row first.
