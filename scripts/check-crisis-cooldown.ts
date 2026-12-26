import {
  CRISIS_COOLDOWN_MS,
  CRISIS_MAX_DISMISSALS,
  crisisInCooldown,
  emptyCrisisState,
  logEntryText,
  matchCrisis,
  recordCrisisDismissal,
  recordCrisisHandled,
  shouldShowCrisis,
} from '../src/features/mind/utils/crisis-state';

let passed = 0;
let failed = 0;

function check(name: string, fn: () => void): void {
  try {
    fn();
    passed += 1;
  } catch (e) {
    failed += 1;
    console.error(`FAIL ${name}: ${e instanceof Error ? e.message : String(e)}`);
  }
}

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(msg);
}

function assertEq(a: unknown, b: unknown, msg: string): void {
  if (a !== b) throw new Error(`${msg} (${String(a)} !== ${String(b)})`);
}

const HOUR = 60 * 60 * 1000;

check('empty state is armed with no history', () => {
  const s = emptyCrisisState();
  assertEq(s.handled.length, 0, 'handled empty');
  assertEq(s.dismissals.length, 0, 'dismissals empty');
  assertEq(s.cooldownUntil, '', 'cooldown empty');
});

check('matchCrisis hits unambiguous phrases case-insensitively', () => {
  for (const phrase of ['kill myself', 'end my life', 'suicidal', 'not worth living']) {
    assertEq(matchCrisis(phrase.toUpperCase()).hit, true, `hit: ${phrase}`);
  }
  assertEq(matchCrisis('I want to die').hit, true, 'want to die');
  assertEq(matchCrisis('felt hopeless all day').hit, false, 'no false hit on ordinary text');
});

check('first match shows the card and marks the entry handled', () => {
  let s = emptyCrisisState();
  assert(shouldShowCrisis(s, 'e1'), 'first match fires');
  s = recordCrisisHandled(s, 'e1');
  assert(!shouldShowCrisis(s, 'e1'), 'same entry never re-fires');
  assert(shouldShowCrisis(s, 'e2'), 'a different entry still fires');
});

check('two dismissals inside the window start the 8-hour cooldown', () => {
  let s = emptyCrisisState();
  const t0 = 1_800_000_000_000;
  s = recordCrisisDismissal(s, t0);
  assert(!crisisInCooldown(s, t0), 'one dismissal: no cooldown yet');
  s = recordCrisisDismissal(s, t0 + 1000);
  assert(crisisInCooldown(s, t0 + 1001), 'second dismissal starts cooldown');
  assert(!crisisInCooldown(s, t0 + 1000 + CRISIS_COOLDOWN_MS), 'cooldown expires after 8h');
});

check('cooldown suppresses even fresh matches, then re-arms', () => {
  let s = emptyCrisisState();
  const t0 = 1_800_000_000_000;
  s = recordCrisisDismissal(s, t0);
  s = recordCrisisDismissal(s, t0 + 1000);
  assert(!shouldShowCrisis(s, 'e9', t0 + 5000), 'fresh match suppressed during cooldown');
  assert(shouldShowCrisis(s, 'e9', t0 + 1000 + CRISIS_COOLDOWN_MS + 1), 're-armed after the window');
});

check('one dismissal then silence: the count does not carry past the window', () => {
  let s = emptyCrisisState();
  const t0 = 1_800_000_000_000;
  s = recordCrisisDismissal(s, t0);
  s = recordCrisisDismissal(s, t0 + CRISIS_COOLDOWN_MS + HOUR);
  assert(!crisisInCooldown(s, t0 + CRISIS_COOLDOWN_MS + HOUR + 1), 'stale count dropped');
  s = recordCrisisDismissal(s, t0 + CRISIS_COOLDOWN_MS + HOUR + 1000);
  assert(crisisInCooldown(s, t0 + CRISIS_COOLDOWN_MS + HOUR + 1001), 'fresh second dismissal triggers');
});

check('dismissal count resets when the cooldown starts', () => {
  let s = emptyCrisisState();
  const t0 = 1_800_000_000_000;
  s = recordCrisisDismissal(s, t0);
  s = recordCrisisDismissal(s, t0 + 1000);
  assertEq(s.dismissals.length, 0, 'count cleared at cooldown start');
});

check('handled list caps at 50 and keeps the most recent entries', () => {
  let s = emptyCrisisState();
  for (let i = 0; i < 60; i += 1) s = recordCrisisHandled(s, `e${i}`);
  assertEq(s.handled.length, 50, 'capped at 50');
  assert(!shouldShowCrisis(s, 'e59'), 'most recent still known');
  assert(shouldShowCrisis(s, 'e0'), 'oldest dropped from the cap');
});

check('logEntryText joins string values only', () => {
  const text = logEntryText({ bp_sys: 120, bp_dia: 80, mh_notes: 'rough day,  no reason to live ', tags: undefined });
  assert(text.includes('rough day,  no reason to live'), 'text values joined');
  assert(!text.includes('120'), 'numbers stay out');
  assert(!text.includes('bp_sys'), 'keys stay out');
});

check('logEntryText skips empty/whitespace values', () => {
  const text = logEntryText({ a: '  ', b: '', c: 'ok' });
  assertEq(text, 'ok', 'only non-empty strings join');
});

check('constants', () => {
  assertEq(CRISIS_MAX_DISMISSALS, 2, 'two dismissals');
  assertEq(CRISIS_COOLDOWN_MS, 8 * HOUR, 'eight hours');
});

console.log(`check-crisis-cooldown: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
