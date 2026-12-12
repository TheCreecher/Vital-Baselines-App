import { Text } from 'react-native';

import { Card } from '@/components/card';
import { IconBadge } from '@/components/icon-badge';
import { ListRow } from '@/components/list-row';
import { Sheet } from '@/components/sheet';

export type AddChoice = 'manual' | 'paste' | 'scan' | 'recipe' | 'preset' | 'quick';

type AddMenuSheetProps = {
  open: boolean;
  onClose: () => void;
  onPick: (choice: AddChoice) => void;
  hasPresets: boolean;
};

const soon = <Text className="text-xs font-medium text-muted">Coming soon</Text>;

/** Every way to add food to the day. Scan label arrives in a later update. */
export function AddMenuSheet({ open, onClose, onPick, hasPresets }: AddMenuSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title="Add food" subtitle="Everything is read on this phone. Nothing is sent anywhere.">
      <Card list>
        <ListRow title="Manual" subtitle="Type the numbers in yourself" left={<IconBadge icon="pencil-outline" tint="violet" size="sm" />} onPress={() => onPick('manual')} />
        <ListRow
          title="Paste text"
          subtitle="A label, an AI summary, a website table"
          left={<IconBadge icon="clipboard-text-outline" tint="mint" size="sm" />}
          onPress={() => onPick('paste')}
        />
        <ListRow title="Quick log" subtitle="Calories and macros only" left={<IconBadge icon="lightning-bolt" tint="amber" size="sm" />} onPress={() => onPick('quick')} />
        <ListRow
          title="From preset"
          subtitle={hasPresets ? 'A meal you saved before' : 'No saved meals yet'}
          left={<IconBadge icon="bookmark-outline" tint="indigo" size="sm" />}
          onPress={hasPresets ? () => onPick('preset') : undefined}
        />
        <ListRow title="Scan label" subtitle="Read a Nutrition Facts photo" left={<IconBadge icon="barcode-scan" tint="inset" size="sm" />} right={soon} />
        <ListRow title="From recipe" subtitle="Log servings of a Cookbook recipe" left={<IconBadge icon="chef-hat" tint="mint" size="sm" />} onPress={() => onPick('recipe')} />
      </Card>
    </Sheet>
  );
}
