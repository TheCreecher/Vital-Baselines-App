import { Text, View } from 'react-native';

import { Chevron } from '@/components/chevron';
import { Icon, type IconName } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { isActiveMed } from '@/features/labs/hooks/use-labs-screen';
import type { Med } from '@/features/labs/types/labs';
import { DoseDots } from '@/features/doses/components/dose-dots';
import { medOnDay, scheduledSlots } from '@/features/doses/utils/cycle';
import { useSelectedDay } from '@/features/day/hooks/use-selected-day';

const ICON: Record<Med['kind'], { name: IconName; color: string }> = {
  medication: { name: 'pill', color: Palette.rose },
  supplement: { name: 'leaf', color: Palette.mint },
  treatment: { name: 'bandage', color: Palette.sky },
  therapy: { name: 'account-voice', color: Palette.violet },
};

export function MedRow({ med, onPress }: { med: Med; onPress: () => void }) {
  const icon = med.name.toLowerCase().includes('statin') ? { name: 'pill' as IconName, color: Palette.amber } : ICON[med.kind];
  const active = isActiveMed(med);
  const today = useSelectedDay().key;
  const dots = scheduledSlots(med).length > 0 && medOnDay(med, today);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${med.name}, ${med.dose}`} onPress={onPress} className="flex-row items-center gap-2.5 py-2">
      <Icon name={icon.name} size={20} color={icon.color} />
      <View className="flex-1">
        <Text className={active ? 'text-sm font-semibold text-foreground' : 'text-sm font-semibold text-muted line-through'}>
          {med.name}
        </Text>
        {dots ? <DoseDots med={med} day={today} labels={false} /> : null}
        <Text className="text-xs text-lavender">{[active ? med.purpose : 'Stopped', med.category === 'mental' ? 'Mental health' : null, med.prescriber || null].filter(Boolean).join(' · ')}</Text>
      </View>
      <View className="w-20">
        <Text className="text-sm text-foreground">{med.dose}</Text>
        <Text className="text-xs text-lavender">{med.frequency}</Text>
      </View>
      <Text className="w-24 text-right text-xs text-lavender">{med.timing}</Text>
      <Chevron size={12} />
    </Pressable>
  );
}
