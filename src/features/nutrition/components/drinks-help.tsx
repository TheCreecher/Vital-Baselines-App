import { Text, View } from 'react-native';

import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';

const POINTS: { title: string; body: string }[] = [
  {
    title: 'Paste text',
    body: 'Paste or type one drink per line ("Cola: 12 fl oz, 140 kcal, 39 g sugar"), a name followed by its values, or a copied table. Each drink becomes its own card to check, include or leave out. Lines that start with "Total" are left out so nothing counts twice.',
  },
  {
    title: 'Scan a label photo',
    body: 'Scan label reads the printed text on this phone: Apple Vision on iPhone, the Google ML Kit text reader bundled in the app on Android. Crop and rotate first. The photo is deleted when you save or close.',
  },
  {
    title: 'Open a file',
    body: 'In Paste drinks, Open a file reads a plain text, CSV or Markdown file on this phone. Only the drinks you log are kept.',
  },
  {
    title: 'Review before saving',
    body: 'Nothing is saved until you choose: log as separate items, combine as one entry, add to a recipe or save as presets. You can change volume, type and every value first.',
  },
  {
    title: 'Using another tool to prepare text',
    body: 'In many cases you can use an AI tool or a reference site you already use to gather a drink’s details and format them as clean text, one drink per line, then paste it here to review and log. Vital Baselines itself sends nothing anywhere and makes no AI calls. Text from elsewhere can be wrong, so check it against the label.',
  },
  {
    title: 'Water-based target',
    body: 'Water, sparkling or seltzer water, flavored water and other water-based drinks count toward the water-based target. Every drink counts toward total fluid. You can mark any drink either way.',
  },
];

function HelpPoints() {
  return (
    <View className="gap-3">
      {POINTS.map((p) => (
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
        Paste drinks, scan a label or open a text file. Everything is read on this phone and you check each drink before it is saved. You can also prepare clean text with an AI tool or reference you already use and paste it here; this app makes no AI or network calls.
      </Text>
      <View className="flex-row gap-2">
        <MintButton label="Learn more" icon="information-outline" variant="ghost" onPress={onMore} className="flex-1" />
        <MintButton label="Got it, hide" icon="check" variant="ghost" onPress={() => hide(true)} className="flex-1" />
      </View>
    </View>
  );
}

export function DrinksHelpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const hidden = useNutritionStore((s) => s.drinksHelpHidden);
  const setHidden = useNutritionStore((s) => s.setDrinksHelpHidden);
  if (!open) return null;
  return (
    <Sheet
      open
      onClose={onClose}
      title="How text, scan and upload work"
      subtitle="Everything is read and stored on this phone."
      footer={<MintButton label="Done" icon="check" onPress={onClose} />}>
      <HelpPoints />
      <MintButton
        label={hidden ? 'Show the notice on the card again' : 'Hide the notice on the card'}
        icon={hidden ? 'eye-outline' : 'eye-off-outline'}
        variant="ghost"
        onPress={() => setHidden(!hidden)}
      />
      <Text className="text-xs text-dim">Informational record only; not medical or dietary advice.</Text>
    </Sheet>
  );
}
