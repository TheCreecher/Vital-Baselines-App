import { ARCHETYPE_CARDS, QUIZ_QUESTIONS, seedPurposesForArchetype, suggestArchetype } from '../src/features/settings/utils/setup-archetype';

let failed = 0;
let passed = 0;
function eq(actual: unknown, expected: unknown, label: string) {
  if (JSON.stringify(actual) === JSON.stringify(expected)) {
    passed++;
  } else {
    failed++;
    console.log(`FAIL ${label}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
  }
}

// Cards: three archetypes, Custom carries the 20-45 minute note.
eq(ARCHETYPE_CARDS.map((c) => c.id), ['default', 'tailored', 'custom'], 'three cards');
eq(ARCHETYPE_CARDS.find((c) => c.id === 'custom')?.note.includes('20–45'), true, 'custom note has 20-45');
eq(ARCHETYPE_CARDS.find((c) => c.id === 'default')?.note.includes('3 minutes'), true, 'default note');
eq(ARCHETYPE_CARDS.find((c) => c.id === 'tailored')?.body.includes('Mental health'), true, 'tailored mentions Mental');

// Seeding: Default adds Fitness, Tailored adds Mental, Custom starts empty.
eq(seedPurposesForArchetype('default'), ['health', 'labs', 'fitness'], 'seed default');
eq(seedPurposesForArchetype('tailored'), ['health', 'labs', 'fitness', 'mental'], 'seed tailored');
eq(seedPurposesForArchetype('custom'), [], 'seed custom is empty');

// Quiz scoring: 2+ yes -> tailored, else default.
eq(suggestArchetype({ sensory: true, routine: true, recovery: true }), 'tailored', '3 yes -> tailored');
eq(suggestArchetype({ sensory: true, routine: true, recovery: false }), 'tailored', '2 yes -> tailored');
eq(suggestArchetype({ sensory: true, routine: false, recovery: false }), 'default', '1 yes -> default');
eq(suggestArchetype({}), 'default', '0 yes -> default');

// Wording invariants: no banned words anywhere in the card or quiz copy.
const copy = [...ARCHETYPE_CARDS.flatMap((c) => [c.title, c.body, c.note]), ...QUIZ_QUESTIONS.map((q) => q.text)].join(' ');
for (const banned of ['detect', 'predict', 'insight', 'improve your health', 'diagnose']) {
  if (copy.toLowerCase().includes(banned)) {
    failed++;
    console.log(`FAIL banned word: ${banned}`);
  } else {
    passed++;
  }
}

console.log(`check-setup-archetype: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
