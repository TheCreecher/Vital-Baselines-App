import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { markersFor, useLabsStore } from '@/features/labs/store/labs-store';
import type { PanelID } from '@/features/labs/types/labs';
import { panelByID } from '@/features/labs/utils/lab-catalog';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { cn } from '@/lib/cn';

/** Pick the marker a panel row shows. The panel default stays first so a pin is easy to undo. */
export function PinMarkerList({ panelID, onDone }: { panelID: PanelID; onDone?: () => void }) {
  const profile = useActiveProfile();
  const custom = useLabsStore((s) => s.customMarkers);
  const pin = useLabsStore((s) => s.pins[profile.id]?.[panelID]);
  const setPin = useLabsStore((s) => s.setPin);
  const panel = panelByID(panelID);
  const markers = markersFor(panelID, custom, profile.id);
  const def = markers.find((mk) => mk.key === panel.keyMarker) ?? markers[0];
  const choose = (key: string | null) => {
    setPin(profile.id, panelID, key);
    Presets.System.selection();
    onDone?.();
  };
  if (markers.length === 0) return <Text className="text-xs text-muted">This panel has no markers yet.</Text>;
  return (
    <View className="gap-1.5">
      <Option label={`Panel default${def ? ` · ${def.label}` : ''}`} selected={pin === undefined} onPress={() => choose(null)} />
      {markers.map((mk) => (
        <Option key={mk.key} label={mk.label} selected={pin === mk.key} onPress={() => choose(mk.key)} />
      ))}
    </View>
  );
}

function Option({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn('flex-row items-center gap-2 rounded-xl border px-3 py-2.5', selected ? 'border-indigo bg-inset' : 'border-border')}>
      <Icon name={selected ? 'pin' : 'pin-outline'} size={16} color={selected ? Palette.indigo : Palette.muted} />
      <Text className={cn('flex-1 text-sm', selected ? 'font-semibold text-foreground' : 'text-foreground')}>{label}</Text>
    </Pressable>
  );
}
