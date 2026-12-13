import { ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Palette } from '@/constants/theme';
import type { SavedMeal } from '@/features/nutrition/types/nutrition';

type SavedLibraryCardProps = {
  saved: SavedMeal[];
  onLog: (s: SavedMeal) => void;
  onOpen: () => void;
};

const SHOWN = 8;

/** The entry to the Saved Library: the latest presets as one-tap chips, and the full library. */
export function SavedLibraryCard({ saved, onLog, onOpen }: SavedLibraryCardProps) {
  const latest = [...saved].sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')).slice(0, SHOWN);
  const drinks = saved.filter((s) => s.drink).length;
  return (
    <Card compact className="gap-3 px-3">
      <View className="flex-row items-center gap-2.5">
        <Icon name="bookmark" size={22} color={Palette.mint} />
        <Text className="flex-1 text-base font-semibold text-foreground">Saved Library</Text>
        <Text className="text-xs text-lavender">
          {saved.length - drinks} food · {drinks} drink{drinks === 1 ? '' : 's'}
        </Text>
      </View>
      {saved.length === 0 ? (
        <Text className="text-xs text-muted">Save a food or drink from any review or entry sheet to log it again in one tap.</Text>
      ) : (
        <View className="gap-1.5">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {latest.map((s) => (
              <Chip key={s.id} label={s.name} tone={s.drink ? 'indigo' : 'violet'} selected={false} onPress={() => onLog(s)} />
            ))}
          </ScrollView>
          <Text className="text-xs text-dim">Tap a chip to log one serving to the day shown.</Text>
        </View>
      )}
      <MintButton label="Open Saved Library" sublabel="Search, categories, edit" icon="bookmark-multiple-outline" variant="ghost" onPress={onOpen} />
    </Card>
  );
}
