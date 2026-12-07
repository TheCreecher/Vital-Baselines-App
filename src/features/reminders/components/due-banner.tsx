import { useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon } from '@/components/icon-badge';
import { Palette } from '@/constants/theme';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { ReminderRow } from '@/features/reminders/components/reminder-row';
import { ReminderSheet } from '@/features/reminders/components/reminder-sheet';
import { useRemindersStore } from '@/features/reminders/store/reminders-store';
import type { Reminder } from '@/features/reminders/types/reminders';
import { dueStatus, openSorted } from '@/features/reminders/utils/due';
import { useNow } from '@/hooks/use-now';

/** Overdue and due-within-3-days reminders at the top of Medical. Hidden when nothing is due. */
export function DueBanner() {
  const profile = useActiveProfile();
  const all = useRemindersStore((s) => s.reminders);
  const now = useNow();
  const [target, setTarget] = useState<Reminder | null>(null);
  const due = openSorted(all.filter((r) => r.profileID === profile.id)).filter((r) => dueStatus(r, now) !== 'upcoming');
  if (due.length === 0) return null;
  const overdue = due.filter((r) => dueStatus(r, now) === 'overdue').length;

  return (
    <>
      <Card compact className={overdue > 0 ? 'border-2 border-rose' : 'border-2 border-mint'}>
        <View className="flex-row items-center gap-2">
          <Icon name={overdue > 0 ? 'alert-circle-outline' : 'bell-ring-outline'} size={20} color={overdue > 0 ? Palette.rose : Palette.mint} />
          <Text className="flex-1 text-base font-semibold text-foreground">{overdue > 0 ? `${overdue} overdue${due.length > overdue ? ` · ${due.length - overdue} due soon` : ''}` : `${due.length} due in the next 3 days`}</Text>
        </View>
        <View>
          {due.slice(0, 4).map((r, i) => (
            <View key={r.id} className={i > 0 ? 'border-t border-border' : undefined}>
              <ReminderRow reminder={r} now={now} onPress={() => setTarget(r)} />
            </View>
          ))}
        </View>
      </Card>
      <ReminderSheet target={target} onClose={() => setTarget(null)} />
    </>
  );
}
