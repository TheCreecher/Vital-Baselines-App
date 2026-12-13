import type { TourStep } from '@/features/nutrition/types/tour';

/** Bump when the steps change, so people who finished an older tour see the new one once. */
export const TOUR_VERSION = 2;

export const NUTRITION_TOUR: TourStep[] = [
  {
    target: 'header',
    icon: 'shield-lock-outline',
    title: 'Local-First & Private',
    body: 'Every record stays on this phone. There is no account, no sync and no analytics, and Vital Baselines sends nothing and makes no AI calls.',
    points: [
      'You can prepare text anywhere, in your notes or with an outside AI tool, then paste or import it here.',
      'Pasted text, scanned labels and opened files are read on this phone and shown for review before anything is saved.',
    ],
  },
  {
    target: 'day',
    icon: 'calendar-today',
    title: 'Log Meals, Drinks & Vitals by Day',
    body: 'The Date Bar picks the day you are recording: today, or any past day you want to fill in or correct. Meals and drinks go in your meal slots below; vitals go in the Log tab.',
    points: ['To prepare days ahead, use the Meal planner. Planned meals never count until you log them.'],
  },
  {
    target: 'targets',
    icon: 'bullseye-arrow',
    title: 'Your 6 Core Nutrition Targets',
    body: 'Calories sit on top, with the 6 core metrics charted against the targets you set. Secondary metrics are a tap away under the metrics button.',
    points: ['Edit sets your own numbers, including an optional total carbs target. Blank means no target.'],
  },
  {
    target: 'library',
    icon: 'chef-hat',
    title: 'Saved Library, Cookbook & Grocery List',
    body: 'Save foods and drinks once and log them again in a tap. The Cookbook keeps recipes you can scale and cook step by step.',
    points: [
      'The Grocery list gathers ingredients from planned meals, adding matching items together in compatible units.',
      'What fits sorts your own saved food and recipes by the room left against your targets.',
    ],
  },
  {
    target: 'top',
    icon: 'chart-line',
    title: 'Charts, Labs & Backups',
    body: 'The Dashboard charts recorded changes across weeks, months and years. Medical keeps medications, conditions and lab draws. Reports exports a full backup or restores one at any time.',
    points: ['Replay this tour any time with the Nutrition tour button.'],
  },
];
