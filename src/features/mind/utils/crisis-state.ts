/**
 * Local-only 988 support card state machine for journal entries and saved log-entry
 * text (Daily/Mind form notes, symptom notes, custom text fields): phrase matching,
 * dismissals, cooldown. Pure functions, no react-native imports — check scripts
 * run these directly under bun.
 */

export interface CrisisState {
  /** Source row IDs already shown the card, so editing an old row never re-fires it. */
  handled: string[];
  /** ISO timestamps of card dismissals, kept only within the 8-hour window. */
  dismissals: string[];
  /** ISO timestamp after which the card may fire again. Empty string = armed now. */
  cooldownUntil: string;
}

export const CRISIS_COOLDOWN_MS = 8 * 60 * 60 * 1000;
export const CRISIS_MAX_DISMISSALS = 2;
const HANDLED_CAP = 50;

export function emptyCrisisState(): CrisisState {
  return { handled: [], dismissals: [], cooldownUntil: '' };
}

/** Drops dismissals older than the window and caps the handled list. */
export function pruneCrisis(state: CrisisState, now = Date.now()): CrisisState {
  const dismissals = state.dismissals.filter((ts) => now - new Date(ts).getTime() < CRISIS_COOLDOWN_MS);
  return { ...state, dismissals, handled: state.handled.slice(-HANDLED_CAP) };
}

/** True while the card is suppressed by the 8-hour cooldown. */
export function crisisInCooldown(state: CrisisState, now = Date.now()): boolean {
  if (!state.cooldownUntil) return false;
  return now < new Date(state.cooldownUntil).getTime();
}

/** A fresh match may show the card unless this row was already handled or cooldown is running. */
export function shouldShowCrisis(state: CrisisState, rowID: string, now = Date.now()): boolean {
  if (crisisInCooldown(state, now)) return false;
  return !state.handled.includes(rowID);
}

/** Records that a row was shown the card, so editing it later never re-fires. */
export function recordCrisisHandled(state: CrisisState, rowID: string): CrisisState {
  return { ...pruneCrisis(state), handled: [...state.handled, rowID].slice(-HANDLED_CAP) };
}

/**
 * Records a dismissal. The second dismissal inside the 8-hour window starts the cooldown
 * and clears the count, so the next fresh match after the window re-arms immediately.
 */
export function recordCrisisDismissal(state: CrisisState, now = Date.now()): CrisisState {
  const pruned = pruneCrisis(state, now);
  const dismissals = [...pruned.dismissals, new Date(now).toISOString()];
  if (dismissals.length >= CRISIS_MAX_DISMISSALS) {
    return { ...pruned, dismissals: [], cooldownUntil: new Date(now + CRISIS_COOLDOWN_MS).toISOString() };
  }
  return { ...pruned, dismissals };
}

/**
 * Unambiguous crisis phrases, matched case-insensitively anywhere in the saved text.
 * Intentionally short: a missed match is worse than a rare false positive.
 */
export const CRISIS_PHRASES: string[] = [
  'kill myself',
  'killing myself',
  'end my life',
  'ending my life',
  'end it all',
  'want to die',
  'wish i was dead',
  'wish i were dead',
  'better off dead',
  'hurt myself',
  'hurting myself',
  'harm myself',
  'harming myself',
  'suicidal',
  'suicide',
  'no reason to live',
  'cannot go on',
  "can't go on",
  'not worth living',
  'take my own life',
];

export interface CrisisMatch {
  hit: boolean;
  /** The matched phrase, shown as context on the card. Never logged or synced. */
  phrase?: string;
}

/** First matching phrase in the text, lowercased on both sides. */
export function matchCrisis(text: string): CrisisMatch {
  const norm = text.toLowerCase();
  for (const phrase of CRISIS_PHRASES) {
    if (norm.includes(phrase)) return { hit: true, phrase };
  }
  return { hit: false };
}

/**
 * Joins every free-text value of a saved log entry so matching sees one line, the way
 * the person wrote it. Only string values join; numbers and toggles stay out.
 */
export function logEntryText(values: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const v of Object.values(values)) {
    if (typeof v === 'string' && v.trim()) parts.push(v.trim());
  }
  return parts.join(' ');
}
