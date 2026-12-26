/**
 * Purpose-gating checks for purposesForKeys. Run with: bun scripts/check-purpose-gating.ts
 *
 * purposesForKeys is the shared derivation both setup's finish step and the Settings
 * picker apply: any section with a ticked key contributes its first purpose, plus
 * labs/mental/health for the non-section families. These checks pin that contract so
 * a future key family or section edit cannot silently leave a ticked metric's form
 * hidden on the Skip path.
 */
import { purposesForKeys } from "../src/features/selection/utils/pick-catalog";
import type { CustomField } from "../src/features/log/types/log";

let passed = 0;
let failed = 0;

function eq(actual: string[], expected: string[], label: string) {
  const a = [...actual].sort();
  const e = [...expected].sort();
  const same = a.length === e.length && a.every((v, i) => v === e[i]);
  if (same) {
    passed += 1;
    return;
  }
  failed += 1;
  console.log(`FAIL ${label}: got [${actual.join(", ")}], want [${expected.join(", ")}]`);
}

const PROFILE = "p_check";

// Family-level seeds
eq(purposesForKeys(PROFILE, [], []), [], "empty keys -> no purposes");

// Section keys: one purpose each
eq(purposesForKeys(PROFILE, ["edema_notes"], []), ["tailoring"], "edema_notes -> tailoring");
eq(purposesForKeys(PROFILE, ["ankle_l"], []), ["tailoring"], "ankle_l -> tailoring");
eq(purposesForKeys(PROFILE, ["exercise_notes"], []), ["fitness"], "exercise_notes -> fitness");
eq(purposesForKeys(PROFILE, ["weight"], []), ["health"], "weight -> health");
eq(purposesForKeys(PROFILE, ["rhr"], []), ["health"], "rhr -> health");
eq(purposesForKeys(PROFILE, ["bp_sys"], []), ["health"], "bp_sys -> health");
eq(purposesForKeys(PROFILE, ["pap_usage"], []), ["health"], "pap_usage -> health");
eq(purposesForKeys(PROFILE, ["ahi"], []), ["health"], "ahi -> health");
eq(purposesForKeys(PROFILE, ["eye_notes"], []), ["health"], "eye_notes -> health");
eq(purposesForKeys(PROFILE, ["fluid_total"], []), ["health"], "fluid_total -> health");

// All six Edema & Swelling metrics together stay in one purpose
const EDEMA_KEYS = ["edema_notes", "ankle_l", "ankle_r", "wrist_l", "wrist_r", "pitting"];
eq(purposesForKeys(PROFILE, EDEMA_KEYS, []), ["tailoring"], "all 6 edema metrics -> tailoring only");

// Mind section
eq(purposesForKeys(PROFILE, ["mh_notes"], []), ["mental"], "mh_notes -> mental");
eq(purposesForKeys(PROFILE, ["mind:journal"], []), ["mental"], "mind:journal -> mental");
eq(purposesForKeys(PROFILE, ["mind:tags"], []), ["mental"], "mind:tags -> mental");

// Labs families
eq(purposesForKeys(PROFILE, ["va_od_cc"], []), ["labs"], "va_od_cc -> labs");
eq(purposesForKeys(PROFILE, ["lab:quick"], []), ["labs"], "lab:quick -> labs");
eq(purposesForKeys(PROFILE, ["panel:cmp"], []), ["labs"], "panel:cmp -> labs");

// Non-section families count as health
eq(purposesForKeys(PROFILE, ["macro:calories"], []), ["health"], "macro:calories -> health");
eq(purposesForKeys(PROFILE, ["session:sleep"], []), ["health"], "session:sleep -> health");

// Mixed set: every family contributes, no duplicates
eq(purposesForKeys(PROFILE, ["edema_notes", "mh_notes", "panel:cmp"], []), ["tailoring", "mental", "labs"], "mixed families -> 3 purposes");

// Body + Edema share a purpose: no duplicate tailoring
eq(purposesForKeys(PROFILE, ["weight", "edema_notes"], []), ["health", "tailoring"], "body+edema -> no dup purposes");

// Custom fields participate through sectionKeys
const CUSTOM: CustomField[] = [
  { id: "cfe1", profileID: "p_check", label: "Left calf", group: "Edema", section: "edema" },
];
eq(purposesForKeys(PROFILE, ["cfe1"], CUSTOM), ["tailoring"], "custom edema field -> tailoring");

console.log(`check-purpose-gating: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
