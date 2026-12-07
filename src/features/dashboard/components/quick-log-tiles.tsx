import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import type { SectionID } from '@/features/log/types/log';
import { useSectionVisible } from '@/features/selection/hooks/use-section-visible';
import { useUIStore } from '@/features/settings/store/settings-store';

interface Tile {
  id: string;
  label: string;
  icon: IconName;
  section?: SectionID;
  route?: '/nutrition' | '/labs';
}

const TILES: Tile[] = [
  { id: 'vitals', label: 'Vitals', icon: 'heart-pulse', section: 'vitals' },
  { id: 'hydration', label: 'Hydration', icon: 'cup-water', section: 'hydration', route: '/nutrition' },
  { id: 'energy', label: 'Energy & mood', icon: 'battery-medium', section: 'energy' },
  { id: 'mind', label: 'Mood check-in', icon: 'head-heart-outline', section: 'mind' },
  { id: 'body', label: 'Body measurements', icon: 'tape-measure', section: 'body' },
  { id: 'apnea', label: 'Sleep & PAP', icon: 'weather-night', section: 'apnea' },
  { id: 'meal', label: 'Meal', icon: 'silverware-fork-knife', route: '/nutrition' },
  { id: 'labs', label: 'Lab panel', icon: 'flask-outline', route: '/labs' },
];

function TileButton({ tile }: { tile: Tile }) {
  const setFocusSection = useUIStore((s) => s.setFocusSection);
  const visible = useSectionVisible(tile.section ?? 'vitals');
  if (tile.section && !visible) return null;
  const open = () => {
    if (tile.route) {
      router.navigate(tile.route);
      return;
    }
    setFocusSection(tile.section ?? null);
    router.navigate('/log');
  };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Log ${tile.label}`} onPress={open} className="grow basis-2/5 flex-row items-center gap-2 rounded-xl border border-border bg-field px-3 py-3">
      <Icon name={tile.icon} size={18} color={Palette.violet} />
      <Text className="flex-1 text-sm font-medium text-foreground" numberOfLines={1}>
        {tile.label}
      </Text>
    </Pressable>
  );
}

/** Shortcuts that open Log on one section, or Nutrition / Medical. */
export function QuickLogTiles() {
  return (
    <View className="gap-2">
      <Text className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">Quick log</Text>
      <View className="flex-row flex-wrap gap-2">
        {TILES.map((t) => (
          <TileButton key={t.id} tile={t} />
        ))}
      </View>
    </View>
  );
}
