import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { useCliniciansStore } from '@/features/clinicians/store/clinicians-store';
import { useLabsStore } from '@/features/labs/store/labs-store';
import { useRemindersStore } from '@/features/reminders/store/reminders-store';
import type { Reminder } from '@/features/reminders/types/reminders';
import { KIND_ICON, KIND_LABEL, dueLabel, dueStatus } from '@/features/reminders/utils/due';
import { cn } from '@/lib/cn';

const TONE = { overdue: 'text-rose', soon: 'text-mint', upcoming: 'text-muted', done: 'text-muted' } as const;

/** One reminder: what, when, who, and a Done (or Reopen) action. */
export function ReminderRow({ reminder: r, now, onPress }: { reminder: Reminder; now: number; onPress: () => void }) {
  const clinician = useCliniciansStore((s) => s.clinicians.find((c) => c.id === r.clinicianID));
  const markDone = useRemindersStore((s) => s.markDone);
  const reopen = useRemindersStore((s) => s.reopen);
  const status = dueStatus(r, now);
  const done = () => {
    Presets.System.notificationSuccess();
    markDone(r.id);
    if (!r.panelID) return;
    const next = useRemindersStore.getState().reminders.find((x) => x.id === r.id);
    useLabsStore.getState().setRetake(r.profileID, r.panelID, next && !next.doneAt ? next.dueAt : null);
  };
  return (
    <View className="flex-row items-center gap-2.5 py-2">
      <Icon name={KIND_ICON[r.kind]} size={20} color={status === 'overdue' ? Palette.rose : Palette.lavender} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${r.title}`} onPress={onPress} className="flex-1 gap-0.5">
        <Text className={cn('text-sm font-semibold', status === 'done' ? 'text-muted line-through' : 'text-foreground')} numberOfLines={1}>
          {r.title}
        </Text>
        <Text className="text-xs text-muted" numberOfLines={1}>
          <Text className={cn('font-semibold', TONE[status])}>{dueLabel(r, now)}</Text>
          {` · ${KIND_LABEL[r.kind]}`}
          {clinician ? ` · ${clinician.name}` : ''}
          {r.repeatDays ? ` · every ${r.repeatDays} d` : ''}
        </Text>
      </Pressable>
      {status === 'done' ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Reopen ${r.title}`} onPress={() => reopen(r.id)} className="rounded-full border border-border px-3 py-1.5">
          <Text className="text-xs font-semibold text-muted">Reopen</Text>
        </Pressable>
      ) : (
        <Pressable accessibilityRole="button" accessibilityLabel={`Mark ${r.title} done`} onPress={done} className="flex-row items-center gap-1 rounded-full border border-mint px-3 py-1.5">
          <Icon name="check" size={14} color={Palette.mint} />
          <Text className="text-xs font-semibold text-mint">Done</Text>
        </Pressable>
      )}
    </View>
  );
}
