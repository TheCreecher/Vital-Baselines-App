import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { IconBadge } from '@/components/icon-badge';
import { ListRow } from '@/components/list-row';
import { MintButton } from '@/components/mint-button';
import { PillToggle } from '@/components/pill-toggle';
import { Sheet } from '@/components/sheet';
import { DayBadge } from '@/features/day/components/day-badge';
import type { EntryKind, EntryMethod } from '@/features/nutrition/types/nutrition';

type AddEntrySheetProps = {
  open: boolean;
  onClose: () => void;
  kind: EntryKind;
  onKind: (k: EntryKind) => void;
  onPick: (method: EntryMethod) => void;
  onGuide: () => void;
  dayKey: string;
  todayKey: string;
  slotName?: string;
  savedCount: number;
  /** Shown when a file could not be read. */
  fileNote?: string;
};

const KINDS = ['food', 'drink'] as const;

/** Every way to add food or a drink to the day picked in the Date Bar. */
export function AddEntrySheet({ open, onClose, kind, onKind, onPick, onGuide, dayKey, todayKey, slotName, savedCount, fileNote }: AddEntrySheetProps) {
  const drink = kind === 'drink';
  return (
    <Sheet open={open} onClose={onClose} title="Add food or drink" subtitle="Everything is read on this phone. Nothing is sent anywhere.">
      <View className="flex-row items-center gap-3">
        <PillToggle values={KINDS} labels={['Food', 'Drink']} value={kind} onChange={onKind} size="md" />
        <Text className="flex-1 text-right text-xs text-muted" numberOfLines={1}>
          {drink ? 'Goes to the Drinks Tracker' : slotName ? `Goes to ${slotName}` : null}
        </Text>
      </View>
      <DayBadge dayKey={dayKey} today={todayKey} />
      <Card list>
        <ListRow
          title="Paste text"
          subtitle={drink ? 'One drink per line, a label or a table' : 'A label, a copied table or JSON rows'}
          left={<IconBadge icon="clipboard-text-outline" tint="mint" size="sm" />}
          onPress={() => onPick('paste')}
        />
        <ListRow title="Scan label" subtitle="Photograph a Nutrition Facts panel" left={<IconBadge icon="barcode-scan" tint="amber" size="sm" />} onPress={() => onPick('scan')} />
        <ListRow title="Open a file" subtitle=".txt, .md, .csv or .json from this phone" left={<IconBadge icon="file-document-outline" tint="sky" size="sm" />} onPress={() => onPick('file')} />
        {drink ? null : (
          <ListRow title="Quick log" subtitle="Calories and macros only" left={<IconBadge icon="lightning-bolt" tint="amber" size="sm" />} onPress={() => onPick('quick')} />
        )}
        <ListRow title="Repeat recent" subtitle="Log a meal or drink you had before" left={<IconBadge icon="history" tint="sky" size="sm" />} onPress={() => onPick('recent')} />
        <ListRow
          title="Saved Library"
          subtitle={savedCount > 0 ? `${savedCount} saved ${drink ? 'drink' : 'food'}${savedCount === 1 ? '' : 's'}, one tap to log` : `No saved ${drink ? 'drinks' : 'foods'} yet`}
          left={<IconBadge icon="bookmark-outline" tint="indigo" size="sm" />}
          onPress={() => onPick('saved')}
        />
        {drink ? null : (
          <ListRow title="From recipe" subtitle="Log servings of a Cookbook recipe" left={<IconBadge icon="chef-hat" tint="mint" size="sm" />} onPress={() => onPick('recipe')} />
        )}
        <ListRow
          title={drink ? 'Type it in' : 'Manual'}
          subtitle={drink ? 'Volume, type and values' : 'Type the numbers in yourself'}
          left={<IconBadge icon="pencil-outline" tint="violet" size="sm" />}
          onPress={() => onPick('manual')}
        />
      </Card>
      {fileNote ? <Text className="text-xs text-amber">{fileNote}</Text> : null}
      <MintButton label="How text, scan and upload work" icon="information-outline" variant="ghost" onPress={onGuide} />
    </Sheet>
  );
}
