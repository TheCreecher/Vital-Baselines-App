import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon, IconBadge } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { useCliniciansStore } from '@/features/clinicians/store/clinicians-store';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useRemindersStore } from '@/features/reminders/store/reminders-store';
import { KIND_ICON, KIND_LABEL, dueLabel, openSorted } from '@/features/reminders/utils/due';
import { useNow } from '@/hooks/use-now';
import { fmtDate } from '@/lib/dates';

/** Reports: the next appointment and any open visit prep or referrals, so the packet goes with a plan. */
export function BeforeVisitCard() {
  const profile = useActiveProfile();
  const all = useRemindersStore((s) => s.reminders);
  const clinicians = useCliniciansStore((s) => s.clinicians);
  const now = useNow();
  const open = openSorted(all.filter((r) => r.profileID === profile.id));
  const next = open.find((r) => r.kind === 'appointment');
  const prep = open.filter((r) => r.kind === 'prep' || r.kind === 'referral').slice(0, 5);
  const who = next ? clinicians.find((c) => c.id === next.clinicianID) : undefined;

  return (
    <Card compact>
      <View className="flex-row items-center gap-2.5">
        <IconBadge icon="clipboard-text-clock-outline" tint="indigo" />
        <View className="flex-1">
          <Text className="text-base font-semibold text-foreground">Before your visit</Text>
          <Text className="text-xs text-lavender">Next appointment and what to prepare</Text>
        </View>
      </View>
      {next ? (
        <View className="gap-0.5 rounded-xl bg-inset px-3 py-2">
          <Text className="text-sm font-semibold text-foreground" numberOfLines={1}>
            {next.title}
          </Text>
          <Text className="text-xs text-muted" numberOfLines={2}>
            {[`${fmtDate(next.dueAt)} (${dueLabel(next, now)})`, who?.name, who?.location].filter(Boolean).join(' · ')}
          </Text>
        </View>
      ) : (
        <Text className="text-xs text-muted">No upcoming appointment saved.</Text>
      )}
      {prep.map((r) => (
        <View key={r.id} className="flex-row items-center gap-2">
          <Icon name={KIND_ICON[r.kind]} size={16} color={Palette.lavender} />
          <Text className="flex-1 text-sm text-foreground" numberOfLines={1}>
            {r.title}
          </Text>
          <Text className="text-xs text-muted">{`${KIND_LABEL[r.kind]} · ${dueLabel(r, now)}`}</Text>
        </View>
      ))}
      <Pressable accessibilityRole="link" onPress={() => router.navigate('/labs')}>
        <Text className="text-xs font-semibold text-mint">Manage reminders and clinicians on Medical</Text>
      </Pressable>
    </Card>
  );
}
