import { useState } from 'react';
import { Text, View } from 'react-native';

import { MintButton } from '@/components/mint-button';
import { Segmented } from '@/components/segmented';
import { Sheet } from '@/components/sheet';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';

export type GuideTopic = 'food' | 'drinks' | 'recipes' | 'plans';

type Point = { title: string; body: string };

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
      title: 'Ingredients from text',
      body: 'In the Cookbook, a recipe’s Paste text option reads a label or nutrition table for one ingredient or several. From any food review you can also tap Add to recipe to start or fill a recipe.',
    },
    {
      title: 'Files and JSON',
      body: 'Paste text in a recipe opens .txt, .md, .csv and .json files the same way, one ingredient per row. You check each ingredient before it is added.',
    },
    SHARED[2],
  ],
  plans: [
    {
      title: 'Planning ahead',
      body: 'Meal planner lays out meals for the days ahead from a recipe, a saved preset or values you type in. A planned meal never counts toward a day until you log it.',
    },
    {
      title: 'Logging a plan',
      body: 'Log a planned meal when you eat it; it is recorded on that day in its meal slot, and the plan shows planned against what was logged.',
    },
    SHARED[2],
  ],
};

const TOPIC_VALUES = ['food', 'drinks', 'recipes', 'plans'] as const;
const TOPIC_LABELS = ['Food', 'Drinks', 'Recipes', 'Plans'] as const;

function HelpPoints({ points }: { points: Point[] }) {
  return (
    <View className="gap-3">
      {points.map((p) => (
        <View key={p.title} className="gap-0.5">
          <Text className="text-sm font-semibold text-foreground">{p.title}</Text>
          <Text className="text-sm text-muted">{p.body}</Text>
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
