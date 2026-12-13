import type { TourStep } from '@/features/nutrition/types/tour';

export const NUTRITION_TOUR: TourStep[] = [
  {
    target: 'slots',
    icon: 'silverware-fork-knife',
    title: 'Log meals in your slots',
    body: 'Each card is a meal slot. Tap + on a slot to record a meal with its servings, or repeat the last one in a tap. Rename, reorder or add your own slots with Add slot.',
  },
  {
    target: 'add',
    icon: 'text-box-plus-outline',
    title: 'Paste, scan or open a file',
    body: 'Add a meal opens every way in. Everything is read on this phone and shown for review before it is saved.',
    points: [
      'Paste text: a list of several foods or drinks splits into review cards you can include or leave out.',
      'Scan label: Apple Vision on iPhone, Google ML Kit built into the app on Android. The photo is deleted after you save or close.',
      'Open a file: plain text, CSV or Markdown.',
      'You can prepare clean text with an outside AI tool or reference site and paste it in. Vital Baselines itself sends nothing and makes no AI calls.',
    ],
  },
  {
    target: 'cookbook',
    icon: 'chef-hat',
    title: 'Cookbook and Meal planner',
    body: 'Save recipes with several ingredients in the Cookbook. Plan meals for the week ahead in the Meal planner, then tap Log as actual when you eat one. Planned meals never count until they are logged.',
  },
  {
    target: 'drinks',
    icon: 'cup-water',
    title: 'Drinks Tracker',
    body: 'Record any drink the same way: water, sparkling or flavored water, coffee and tea, soda, sports and energy drinks, juice or alcohol. The gauge charts water-based drinks toward the target you set, next to total fluid from every drink.',
    points: ['The info button on the card has the full guide to text, scan and upload.'],
  },
];
