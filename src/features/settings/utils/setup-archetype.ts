import type { Purpose, SetupArchetype } from '@/features/settings/types/settings-state';

/**
 * Archetype seeding and self-check quiz scoring for first-launch setup.
 * Pure functions, no react-native imports — check scripts run these under bun.
 */

export const ARCHETYPE_CARDS: {
  id: SetupArchetype;
  icon: string;
  title: string;
  body: string;
  note: string;
}[] = [
  {
    id: 'default',
    icon: 'shield-check-outline',
    title: 'Neurotypical-Default',
    body: 'Standard setup: Health, Labs and Fitness modules on. Daily form on. About 3 minutes.',
    note: 'About 3 minutes.',
  },
  {
    id: 'tailored',
    icon: 'head-heart-outline',
    title: 'Neurodivergent-Tailored',
    body: 'Everything in Default plus Mental health module on. Daily form on. About 3 minutes.',
    note: 'About 3 minutes.',
  },
  {
    id: 'custom',
    icon: 'tune',
    title: 'Custom-Unsure',
    body: 'You pick every module yourself on the next screen. Plan 20–45 minutes.',
    note: 'Plan 20–45 minutes.',
  },
];

/** The purposes each archetype seeds the purpose step with. Custom starts empty. */
export function seedPurposesForArchetype(a: SetupArchetype): Purpose[] {
  if (a === 'default') return ['health', 'labs', 'fitness'];
  if (a === 'tailored') return ['health', 'labs', 'fitness', 'mental'];
  return [];
}

export const QUIZ_QUESTIONS: { id: string; text: string }[] = [
  { id: 'sensory', text: 'Do bright lights, loud places, or crowds wear you out faster than they seem to wear out people around you?' },
  { id: 'routine', text: 'Do you follow the same routines day to day, and does a sudden change of plans feel worse for you than it seems to feel for others?' },
  { id: 'recovery', text: 'After social time, do you need quiet time alone to recover?' },
];

export type QuizAnswers = Record<string, boolean>;

/** Two or more yes answers point to the Tailored suggestion; anything else, Default. */
export function suggestArchetype(answers: QuizAnswers): SetupArchetype {
  const yes = Object.values(answers).filter(Boolean).length;
  return yes >= 2 ? 'tailored' : 'default';
}

export const QUIZ_RESULT_TAILORED = 'Your answers point to the Tailored suggestion. This is a suggestion, not a diagnosis. You choose below.';
export const QUIZ_RESULT_DEFAULT = 'Your answers point to the Default suggestion. This is a suggestion, not a diagnosis. You choose below.';
