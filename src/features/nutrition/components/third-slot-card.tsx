import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { IconBadge } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';

/** Shown to a profile with two meal slots, until a third is added or the card is dismissed. */
export function ThirdSlotCard({ onAdd, onDismiss }: { onAdd: () => void; onDismiss: () => void }) {
  return (
    <Card compact className="gap-3 px-3">
      <View className="flex-row items-center gap-2.5">
        <IconBadge icon="playlist-plus" tint="sky" size="sm" />
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-semibold text-foreground">Add a third meal slot</Text>
          <Text className="text-xs text-muted">New profiles start with three. Add one at 1:00 PM, rename or reorder it any time.</Text>
        </View>
      </View>
      <View className="flex-row gap-2">
        <MintButton label="Add slot" icon="plus" variant="indigo" onPress={onAdd} className="flex-1" />
        <MintButton label="Dismiss" icon="close" variant="ghost" onPress={onDismiss} className="flex-1" />
      </View>
    </Card>
  );
}
