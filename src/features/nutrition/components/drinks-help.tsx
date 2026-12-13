import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { MintButton } from '@/components/mint-button';
import { Segmented } from '@/components/segmented';
import { Sheet } from '@/components/sheet';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';

export type GuideTopic = 'food' | 'drinks' | 'recipes' | 'plans';

type Point = { title: string; body: string; example?: string };

const SHARED: Point[] = [
  {
    title: 'Scan a label photo',
    body: 'Scan label reads the printed text on this phone: Apple Vision on iPhone, the Google ML Kit text reader bundled in the app on Android. Crop and rotate first. The photo is deleted when you save or close.',
  },
  {
    title: 'Open a file',
    body: 'Open a file reads a .txt, .md, .csv or .json file on this phone. A JSON file can hold a list of rows, each with a name and its values, like {"name": "Greek yogurt", "calories": 100, "protein": 17}. Each row becomes its own card to check.',
  },
  {
    title: 'Using another tool to prepare text',
    body: 'In many cases you can use an AI tool or a reference site you already use to gather the details and format them as clean text or JSON rows, then paste it here to review. Vital Baselines itself sends nothing anywhere and makes no AI or network calls. Text from elsewhere can be wrong, so check it against the label.',
  },
];

const TOPICS: Record<GuideTopic, Point[]> = {
  food: [
    {
      title: 'Paste text',
      body: 'Paste a Nutrition or Supplement Facts panel, a per 100 g table, a bulleted summary or a copied table. Several foods in one paste each become their own card. Lines that start with "Total" are left out so nothing counts twice.',
    },
    ...SHARED,
    {
      title: 'Review before saving',
      body: 'Nothing is saved until you choose: log as separate items, combine as one meal, add to a recipe or save to the Saved Library. Every value can be changed first, and the meal lands on the day shown in the Date Bar.',
    },
  ],
  drinks: [
    {
      title: 'Paste text',
      body: 'Paste or type one drink per line ("Cola: 12 fl oz, 140 kcal, 39 g sugar"), a name followed by its values, or a copied table. Each drink becomes its own card to check, include or leave out. Lines that start with "Total" are left out so nothing counts twice.',
    },
    ...SHARED,
    {
      title: 'Review before saving',
      body: 'Nothing is saved until you choose: log as separate items, combine as one entry, add to a recipe or save as presets. You can change volume, type and every value first.',
    },
    {
      title: 'Water-based target',
      body: 'Water, sparkling or seltzer water, flavored water and other water-based drinks count toward the water-based target. Every drink counts toward total fluid. You can mark any drink either way.',
    },
  ],
  recipes: [
    {
      title: 'Import a recipe',
      body: 'In the Cookbook, Import reads pasted text or a .txt, .md, .csv or .json file. A title line, then Servings, Prep and Cook lines, an Ingredients section with one item per line and a Steps section with numbered lines. Several recipes in one file each get their own review card. Recipe JSON (including the schema.org Recipe format many sites use) is read too.',
      example: `# Turkey chili
Servings: 4
Prep: 10 min
Cook: 35 min
Category: Dinner

## Ingredients
- 1 lb ground turkey
- 1 can (15 oz) black beans, drained
- 1 can (14.5 oz) diced tomatoes
- 1 cup chopped onion
- 2 tbsp chili powder

## Steps
1. Brown the turkey in a large pot over medium heat.
2. Add the onion and cook 5 minutes.
3. Stir in the beans, tomatoes and chili powder. Simmer 25 minutes.

## Nutrition per serving
Calories 320, Protein 32 g, Fat 9 g, Carbs 28 g, Fiber 9 g, Sodium 610 mg`,
    },
    {
      title: 'Ingredients from text',
      body: 'Inside a recipe, Paste text reads a label or nutrition table for one ingredient or several. From any food review you can also tap Add to recipe to start or fill a recipe.',
    },
    {
      title: 'Review before saving',
      body: 'Every imported recipe opens in the editor first, with lines it could not read listed. Nothing is saved until you tap Save.',
    },
    SHARED[2],
  ],
  plans: [
    {
      title: 'Import a meal plan',
      body: 'In the Meal planner, Import a plan reads pasted text or a file. Start each day with a line of its own: a weekday ("Monday" is today if it is Monday, otherwise the next one), a date ("2026-12-20", "12/20", "Dec 20"), "Day 1" (today) or "Tomorrow". Under it, "Slot: item" lines, or a slot line with bullets. Future dates are fine.',
      example: `## Monday
Breakfast: Greek yogurt bowl
Lunch: Turkey chili x2
Dinner: Salmon and rice

## 2026-12-20
Breakfast:
- Scrambled eggs
- Toast
Dinner: Turkey chili`,
    },
    {
      title: 'Matching names',
      body: 'An item whose name matches a Cookbook recipe or Saved Library entry uses its nutrition; "x2" or "2 servings" sets servings. Other items are planned by name with no values. You check every item before it is added.',
    },
    {
      title: 'Planning and logging',
      body: 'A planned meal never counts toward a day until you log it. Log it when you eat it; it is recorded on that day in its meal slot. The Grocery list can gather the ingredients for any range of planned days.',
    },
    SHARED[2],
  ],
};

const TOPIC_VALUES = ['food', 'drinks', 'recipes', 'plans'] as const;
const TOPIC_LABELS = ['Food', 'Drinks', 'Recipes', 'Plans'] as const;

function HelpPoints({ points }: { points: Point[] }) {
  const [copied, setCopied] = useState('');
  const copy = (p: Point) => {
    void Clipboard.setStringAsync(p.example ?? '');
    setCopied(p.title);
  };
  return (
    <View className="gap-3">
      {points.map((p) => (
        <View key={p.title} className="gap-1">
          <Text className="text-sm font-semibold text-foreground">{p.title}</Text>
          <Text className="text-sm text-muted">{p.body}</Text>
          {p.example ? (
            <View className="gap-2 rounded-xl bg-inset px-3 py-2.5">
              <Text selectable className="font-mono text-xs text-foreground">
                {p.example}
              </Text>
              <MintButton label={copied === p.title ? 'Copied' : 'Copy example'} icon={copied === p.title ? 'check' : 'content-copy'} variant="ghost" onPress={() => copy(p)} />
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

/** The short notice on the card. Dismissed, it stays one tap away under the info button. */
export function DrinksHelpNotice({ onMore }: { onMore: () => void }) {
  const hide = useNutritionStore((s) => s.setDrinksHelpHidden);
  return (
    <View className="gap-2 rounded-xl bg-inset px-3 py-2.5">
      <Text className="text-sm font-semibold text-foreground">How text, scan and upload work</Text>
      <Text className="text-xs text-muted">
        Paste drinks, scan a label or open a .txt, .md, .csv or .json file. Everything is read on this phone and you check each drink before it is saved. You can also prepare clean text with an AI tool or reference you already use and paste it here; this app makes no AI or network calls.
      </Text>
      <View className="flex-row gap-2">
        <MintButton label="Learn more" icon="information-outline" variant="ghost" onPress={onMore} className="flex-1" />
        <MintButton label="Got it, hide" icon="check" variant="ghost" onPress={() => hide(true)} className="flex-1" />
      </View>
    </View>
  );
}

/** "How text, scan and upload work": one guide for foods, drinks, recipes and meal plans. */
export function ImportGuideSheet({ open, onClose, topic = 'food' }: { open: boolean; onClose: () => void; topic?: GuideTopic }) {
  if (!open) return null;
  return <GuideBody onClose={onClose} topic={topic} />;
}

function GuideBody({ onClose, topic }: { onClose: () => void; topic: GuideTopic }) {
  const hidden = useNutritionStore((s) => s.drinksHelpHidden);
  const setHidden = useNutritionStore((s) => s.setDrinksHelpHidden);
  const [shown, setShown] = useState<GuideTopic>(topic);
  return (
    <Sheet
      open
      onClose={onClose}
      title="How text, scan and upload work"
      subtitle="Everything is read and stored on this phone. Nothing is sent anywhere."
      footer={<MintButton label="Done" icon="check" onPress={onClose} />}>
      <Segmented values={TOPIC_VALUES} labels={TOPIC_LABELS} value={shown} onChange={setShown} />
      <HelpPoints points={TOPICS[shown]} />
      {shown === 'drinks' ? (
        <MintButton
          label={hidden ? 'Show the notice on the Drinks card again' : 'Hide the notice on the Drinks card'}
          icon={hidden ? 'eye-outline' : 'eye-off-outline'}
          variant="ghost"
          onPress={() => setHidden(!hidden)}
        />
      ) : null}
      <Text className="text-xs text-dim">Informational record only; not medical or dietary advice.</Text>
    </Sheet>
  );
}

export function DrinksHelpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <ImportGuideSheet open={open} onClose={onClose} topic="drinks" />;
}
