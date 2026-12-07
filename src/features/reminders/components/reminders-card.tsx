import { useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon, IconBadge } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { ReminderRow } from '@/features/reminders/components/reminder-row';
import { ReminderSheet } from '@/features/reminders/components/reminder-sheet';
import { useRemindersStore } from '@/features/reminders/store/reminders-store';
import type { Reminder, ReminderKind } from '@/features/reminders/types/reminders';
import { openSorted } from '@/features/reminders/utils/due';
import { useNow } from '@/hooks/use-now';

/** Appointments, refills, retakes, visit prep and referrals for this profile. In-app only. */
export function RemindersCard() {
  const profile = useActiveProfile();
  const all = useRemindersStore((s) => s.reminders);
  const now = useNow();
  const [target, setTarget] = useState<Reminder | ReminderKind | null>(null);
  const [showDone, setShowDone] = useState(false);
  const mine = all.filter((r) => r.profileID === profile.id);
  const open = openSorted(mine);
  const done = mine.filter((r) => r.doneAt).sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? ''));

  return (
    <>
      <Card compact>
        <View className="flex-row items-center gap-2.5">
          <IconBadge icon="bell-outline" tint="violet" />
          <Text className="flex-1 text-base font-semibold text-foreground">Reminders</Text>
          <Text className="text-xs text-muted">{open.length} open</Text>
        </View>
        <View className="flex-row items-start gap-2 rounded-xl bg-inset px-3 py-2">
          <Icon name="information-outline" size={16} color={Palette.muted} />
          <Text className="flex-1 text-xs text-muted">Reminders show inside this app only. They do not send alerts when the app is closed.</Text>
        </View>
        {open.length === 0 ? <Text className="py-1 text-xs text-muted">No open reminders.</Text> : null}
        <View>
          {open.map((r, i) => (
            <View key={r.id} className={i > 0 ? 'border-t border-border' : undefined}>
              <ReminderRow reminder={r} now={now} onPress={() => setTarget(r)} />
            </View>
          ))}
        </View>
        {done.length > 0 ? (
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showDone }} onPress={() => setShowDone(!showDone)}>
            <Text className="text-xs font-semibold text-lavender">{showDone ? 'Hide done' : `Show done (${done.length})`}</Text>
          </Pressable>
        ) : null}
        {showDone ? (
          <View>
            {done.slice(0, 20).map((r, i) => (
              <View key={r.id} className={i > 0 ? 'border-t border-border' : undefined}>
                <ReminderRow reminder={r} now={now} onPress={() => setTarget(r)} />
              </View>
            ))}
          </View>
        ) : null}
        <Pressable accessibilityRole="button" onPress={() => setTarget('appointment')} className="flex-row items-center justify-center gap-1.5 rounded-xl border border-border py-2">
          <Icon name="plus" size={16} color={Palette.mint} />
          <Text className="text-sm font-semibold text-mint">Add reminder</Text>
        </Pressable>
      </Card>
      <ReminderSheet target={target} onClose={() => setTarget(null)} />
    </>
  );
}
