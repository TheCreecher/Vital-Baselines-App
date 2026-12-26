---
name: e-phase-crisis-archetype-resume
description: "v0.14.0-alpha Phase E — 988 crisis card state machine and surfaces, archetype setup step, save-as-you-go resume, picker header fix, and the setup-gating rule that bit device verification"
metadata:
  node_type: memory
  type: project
  originSessionId: 794a0c52-793b-4dce-87f1-330fb4bd363f
  modified: 2026-12-26T09:37:20.206Z
---

v0.14.0-alpha (build 1400) Phase E, committed 0577a84 on dev:

**E1 — Crisis (988) card, local-only.** Match runs ONLY on the newest journal entry
(>JournalCard on Log tab), never on Daily-form "Mood & behavior notes" — that surface
intentionally does NOT trigger the card. Implementation avoids touching journal-card.tsx
or mind-store: `use-crisis-watcher.ts` hook watches `entries[entries.length-1]` from the
mind store, `journal-with-crisis.tsx` wraps JournalCard on log.tsx. Pure state machine in
`crisis-state.ts` (20 unambiguous phrases, substring, lowercased): 2 dismissals → 8h
cooldown (CRISIS_COOLDOWN_MS), handled-entry IDs capped at 50, re-arms on any FRESH
matching entry. State persists in new store `vl-crisis` (additive, no migration). Card:
Call 988 (tel:) / Text 988 (sms:988) / Not now; phrase never displayed. Tests:
scripts/check-crisis-cooldown.ts (9 clock-injected assertions).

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

**Why:** memory of what triggers the crisis card matters for any future surface that
accepts free text; the gating rule explains a confusing "forced setup" observation.
**How to apply:** when adding text surfaces, decide explicitly whether crisis matching
applies; when a device check reports forced setup, check for a missing profile row first.
