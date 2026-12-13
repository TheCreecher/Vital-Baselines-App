import { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { dayKey } from '@/lib/dates';
import { DayBadge } from '@/features/day/components/day-badge';
import { selectedDayDefault } from '@/features/day/hooks/use-selected-day';

import { Chip } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { useLabsStore } from '@/features/labs/store/labs-store';
import type { Condition } from '@/features/labs/types/labs';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { confirmDelete } from '@/lib/confirm';

const TONES: Condition['tone'][] = ['rose', 'violet', 'mint', 'amber'];
const TONE_LABEL: Record<Condition['tone'], string> = { rose: 'Heart', violet: 'Drop', mint: 'Leaf', amber: 'Bolt' };

export function ConditionSheet({ target, onClose }: { target: Condition | 'new' | null; onClose: () => void }) {
  const profile = useActiveProfile();
  const upsert = useLabsStore((s) => s.upsertCondition);
  const remove = useLabsStore((s) => s.deleteCondition);
  const cond = target === 'new' || target === null ? undefined : target;
  const [name, setName] = useState('');
  const [tone, setTone] = useState<Condition['tone']>('rose');
  const [date, setDate] = useState(new Date());
  const [resolved, setResolved] = useState(false);
  const [resolvedAt, setResolvedAt] = useState(new Date());

  useEffect(() => {
    if (target === null) return;
    setName(cond?.name ?? '');
    setTone(cond?.tone ?? 'rose');
    setDate(cond ? new Date(cond.diagnosedAt) : selectedDayDefault());
    setResolved(Boolean(cond?.resolvedAt));
    setResolvedAt(cond?.resolvedAt ? new Date(cond.resolvedAt) : new Date());
  }, [target, cond]);

  const save = () => {
    upsert({ id: cond?.id, profileID: profile.id, name: name.trim(), tone, diagnosedAt: date.toISOString(), resolvedAt: resolved ? resolvedAt.toISOString() : undefined });
    onClose();
  };

  return (
    <Sheet
      open={target !== null}
      onClose={onClose}
      title={cond ? cond.name : 'Add condition'}
      footer={
        <View className="gap-2">
          <MintButton label={cond ? 'Save changes' : 'Add condition'} icon="check" onPress={save} disabled={name.trim() === ''} />
          {cond ? (
            <MintButton
              label="Delete"
              variant="ghost"
              onPress={() =>
                confirmDelete({
                  title: `Delete ${cond.name}?`,
                  onConfirm: () => {
                    remove(cond.id);
                    onClose();
                  },
                })
              }
            />
          ) : null}
        </View>
      }>
      <View className="gap-3">
        <FieldInput label="Condition" value={name} onChangeText={setName} placeholder="Hypertension" />
        <DateField label="Diagnosed" value={date} onChange={setDate} maximumDate={new Date()} />
        <DayBadge dayKey={dayKey(date)} today={dayKey(new Date())} />
        <View className="gap-1.5">
          <Text className="text-xs text-muted">Icon</Text>
          <View className="flex-row gap-1.5">
            {TONES.map((t) => (
              <Chip key={t} label={TONE_LABEL[t]} selected={tone === t} onPress={() => setTone(t)} />
            ))}
          </View>
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-foreground">Resolved</Text>
          <Switch value={resolved} onValueChange={setResolved} trackColor={{ true: Palette.sky, false: Palette.inset }} thumbColor={Palette.white} />
        </View>
        {resolved ? <DateField label="Resolved on" value={resolvedAt} onChange={setResolvedAt} /> : null}
      </View>
    </Sheet>
  );
}
