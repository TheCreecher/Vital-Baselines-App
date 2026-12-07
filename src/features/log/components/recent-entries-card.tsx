import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon, IconBadge } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { useLogStore } from '@/features/log/store/log-store';
import type { LogEntry } from '@/features/log/types/log';
import { fieldByKey, sectionByID } from '@/features/log/utils/catalog';
import { confirmDelete } from '@/lib/confirm';
import { fmtDate, fmtTime } from '@/lib/dates';
import { trimNumber } from '@/lib/units';

/** The last five saved entries, newest first, each removable behind a confirm. */
export function RecentEntriesCard({ entries }: { entries: LogEntry[] }) {
  const customFields = useLogStore((s) => s.customFields);
  const deleteEntry = useLogStore((s) => s.deleteEntry);
  const label = (k: string) => fieldByKey(k)?.label ?? customFields.find((c) => c.id === k)?.label ?? k;
  const recent = [...entries].sort((a, b) => b.measuredAt.localeCompare(a.measuredAt)).slice(0, 5);

  return (
    <Card compact className="gap-1 px-3">
      <View className="flex-row items-center gap-2.5">
        <IconBadge icon="history" tint="indigo" />
        <View className="flex-1 gap-0.5">
          <Text className="text-sm font-semibold text-foreground">Recent entries</Text>
          <Text className="text-xs text-muted">Your last five saves</Text>
        </View>
      </View>
      {recent.length === 0 ? <Text className="py-2 text-sm text-muted">Nothing saved yet. Pick a Quick Log form above to start.</Text> : null}
      {recent.map((e, i) => {
        const keys = Object.keys(e.values);
        const parts = keys.map(label);
        if (e.sleepHours !== undefined) parts.unshift(`Sleep ${trimNumber(e.sleepHours, 1)} h`);
        const shown = parts.slice(0, 3).join(', ');
        const extra = parts.length > 3 ? ` +${parts.length - 3}` : '';
        const title = e.section ? (sectionByID(e.section)?.title ?? 'Entry') : 'Entry';
        return (
          <View key={e.id} className={i > 0 ? 'flex-row items-center gap-2 border-t border-border py-2.5' : 'flex-row items-center gap-2 py-2.5'}>
            <View className="flex-1 gap-0.5">
              <Text className="text-sm font-medium text-foreground">
                {fmtDate(e.measuredAt)} · {fmtTime(e.measuredAt)}
              </Text>
              <Text className="text-xs text-muted" numberOfLines={1}>
                {title} · {parts.length === 0 ? (e.tags.length > 0 ? e.tags.join(', ') : 'No values') : `${shown}${extra}`}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Delete entry from ${fmtDate(e.measuredAt)}`}
              onPress={() => confirmDelete({ title: 'Delete this entry?', message: "Its values leave your charts and reports. This can't be undone.", onConfirm: () => deleteEntry(e.id) })}
              className="p-2">
              <Icon name="trash-can-outline" size={16} color={Palette.muted} />
            </Pressable>
          </View>
        );
      })}
    </Card>
  );
}
