import { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import type { ChartNote } from '@/features/trends/types/annotations';
import { confirmDelete } from '@/lib/confirm';
import { dayKey, fmtDate, localTime } from '@/lib/dates';

interface ChartNotesCardProps {
  notes: ChartNote[];
  onAdd: (date: string, label: string) => void;
  onRemove: (id: string) => void;
}

/** Dated notes ("Started new job", "Changed PAP mask") drawn as markers on every chart. */
export function ChartNotesCard({ notes, onAdd, onRemove }: ChartNotesCardProps) {
  const [date, setDate] = useState(new Date());
  const [label, setLabel] = useState('');
  const canAdd = label.trim().length > 0;
  const add = () => {
    Keyboard.dismiss();
    if (!canAdd) return;
    onAdd(dayKey(date), label);
    setLabel('');
  };
  return (
    <Card compact>
      <View className="gap-3">
        <View className="flex-row items-center gap-2">
          <Icon name="note-text-outline" size={20} color={Palette.amber} />
          <Text className="flex-1 text-sm font-semibold text-foreground">Chart notes</Text>
          <Text className="text-xs text-muted">Shown on the chart</Text>
        </View>
        <Text className="text-xs text-muted">Mark a day so you can see what changed around it, such as a new routine, travel, or a new PAP mask.</Text>
        <DateField label="Date" value={date} onChange={setDate} maximumDate={new Date()} />
        <FieldInput label="Note" value={label} onChangeText={setLabel} placeholder="e.g. Started night shifts" />
        <MintButton label="Add Chart Note" icon="plus" onPress={add} disabled={!canAdd} />
        {notes.length === 0 ? <Text className="text-xs text-muted">No chart notes yet.</Text> : null}
        {notes.map((n) => (
          <View key={n.id} className="flex-row items-center gap-2 border-t border-border py-2">
            <Text className="w-24 text-xs text-muted">{fmtDate(localTime(n.date))}</Text>
            <Text className="flex-1 text-sm text-foreground">{n.label}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Delete note ${n.label}`}
              hitSlop={10}
              onPress={() =>
                confirmDelete({
                  title: 'Delete chart note?',
                  message: `"${n.label}" will be removed from your charts.`,
                  confirmLabel: 'Delete',
                  onConfirm: () => onRemove(n.id),
                })
              }>
              <Icon name="trash-can-outline" size={18} color={Palette.dim} />
            </Pressable>
          </View>
        ))}
      </View>
    </Card>
  );
}
