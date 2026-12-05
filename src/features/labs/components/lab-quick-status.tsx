import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { IconBadge } from '@/components/icon-badge';
import { useLabsStore } from '@/features/labs/store/labs-store';
import type { PanelID } from '@/features/labs/types/labs';
import { PANELS } from '@/features/labs/utils/lab-catalog';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { fmtDate } from '@/lib/dates';

export function LabQuickStatus({ onJump }: { onJump: (id: PanelID) => void }) {
  const profile = useActiveProfile();
  const results = useLabsStore((s) => s.results);
  const mine = results.filter((r) => r.profileID === profile.id).sort((a, b) => b.date.localeCompare(a.date));
  const latest = mine[0];
  const sameDay = latest ? mine.filter((r) => r.date.slice(0, 10) === latest.date.slice(0, 10)) : [];
  const fasting = sameDay.find((r) => r.fastingHours !== undefined)?.fastingHours;
  return (
    <Card compact>
      <View className="flex-row items-center gap-2.5">
        <IconBadge icon="calendar-check" tint="mint" />
        <Text className="flex-1 text-base font-semibold text-foreground">Lab quick status</Text>
      </View>
      <View className="flex-row gap-2">
        <View className="flex-1 gap-0.5 rounded-xl bg-inset p-3">
          <Text className="text-xs text-muted">Latest draw</Text>
          <Text className="text-base font-semibold text-foreground">{latest ? fmtDate(latest.date) : 'None yet'}</Text>
        </View>
        <View className="flex-1 gap-0.5 rounded-xl bg-inset p-3">
          <Text className="text-xs text-muted">Fasting at draw</Text>
          <Text className="text-base font-semibold text-foreground">{fasting !== undefined ? `${fasting} h` : 'Not recorded'}</Text>
        </View>
      </View>
      <Text className="text-xs text-muted">Jump to a panel</Text>
      <View className="flex-row flex-wrap gap-2">
        {PANELS.map((p) => (
          <Chip key={p.id} label={p.short} selected={sameDay.some((r) => r.panelID === p.id)} tone="mint" onPress={() => onJump(p.id)} />
        ))}
      </View>
    </Card>
  );
}
