import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon, IconBadge } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { displayOf } from '@/features/log/components/field-row';
import { useLogStore } from '@/features/log/store/log-store';
import type { FieldDef, FieldValue, LogEntry } from '@/features/log/types/log';
import { fieldByKey, sectionByID } from '@/features/log/utils/catalog';
import { customToField } from '@/features/log/utils/custom-field';
import type { Units } from '@/features/profile/types/profile';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { confirmDelete } from '@/lib/confirm';
import { fmtDate, fmtTime } from '@/lib/dates';
import { trimNumber, unitSpec } from '@/lib/units';

/** "Weight: 72 kg", in the profile's units. */
function valueText(field: FieldDef | undefined, key: string, v: FieldValue, units: Units): string {
  if (!field) return `${key}: ${typeof v === 'string' ? v : String(v)}`;
  const spec = unitSpec(field.unitKind, field.unit, units, field.digits ?? 1);
  const shown = displayOf(v, field, spec.toDisplay, spec.digits);
  const unit = field.type === 'number' && spec.label !== '' ? ` ${spec.label}` : '';
  return `${field.label}: ${shown}${unit}`;
}

/** The last five saved entries, newest first, each removable behind a confirm. */
export function RecentEntriesCard({ entries }: { entries: LogEntry[] }) {
  const customFields = useLogStore((s) => s.customFields);
  const deleteEntry = useLogStore((s) => s.deleteEntry);
  const profile = useActiveProfile();
  const fieldOf = (k: string): FieldDef | undefined => {
    const custom = customFields.find((c) => c.id === k);
    return fieldByKey(k) ?? (custom ? customToField(custom) : undefined);
  };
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
        const parts = Object.entries(e.values).map(([k, v]) => valueText(fieldOf(k), k, v, profile.units));
        if (e.sleepHours !== undefined) parts.unshift(`Sleep: ${trimNumber(e.sleepHours, 1)} h`);
        const shown = parts.slice(0, 3).join(' · ');
        const extra = parts.length > 3 ? ` +${parts.length - 3}` : '';
        const title = e.section ? (sectionByID(e.section)?.title ?? 'Entry') : 'Entry';
        return (
          <View key={e.id} className={i > 0 ? 'flex-row items-center gap-2 border-t border-border py-2.5' : 'flex-row items-center gap-2 py-2.5'}>
            <View className="flex-1 gap-0.5">
              <Text className="text-sm font-medium text-foreground">
                {fmtDate(e.measuredAt)} · {fmtTime(e.measuredAt)}
              </Text>
              <Text className="text-xs text-muted" numberOfLines={2}>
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
