import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { FieldRow } from '@/features/log/components/field-row';
import { SaveEntryButton } from '@/features/log/components/save-entry-button';
import { useLogStore } from '@/features/log/store/log-store';
import type { FieldDef, FieldValue, LogEntry } from '@/features/log/types/log';
import { sectionByID } from '@/features/log/utils/catalog';
import { HydrationWarning } from '@/features/nutrition/components/hydration-warning';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { confirmDelete } from '@/lib/confirm';
import { fmtDate, fmtTime } from '@/lib/dates';

const FIELDS: FieldDef[] = sectionByID('hydration')?.fields ?? [];

/** Edits one saved hydration entry in place. Clearing a field removes it from the entry; delete asks first. */
export function HydrationEditSheet({ entry, onClose }: { entry: LogEntry; onClose: () => void }) {
  const profile = useActiveProfile();
  const updateEntry = useLogStore((s) => s.updateEntry);
  const deleteEntry = useLogStore((s) => s.deleteEntry);
  const [values, setValues] = useState<Record<string, FieldValue>>(entry.values);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);
  const hasValues = Object.values(values).some((v) => v !== undefined && v !== '');
  const shown = FIELDS.filter((f) => f.tier === 'core' || entry.values[f.key] !== undefined);
  const others = FIELDS.filter((f) => !shown.includes(f));

  const setValue = (key: string, v: FieldValue | undefined) => {
    const next = { ...values };
    if (v === undefined) delete next[key];
    if (v !== undefined) next[key] = v;
    setValues(next);
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title="Edit hydration"
      subtitle={`Saved ${fmtDate(entry.measuredAt)} at ${fmtTime(entry.measuredAt)}`}
      footer={
        <SaveEntryButton
          label="Save changes"
          savedLabel="Saved"
          disabled={!hasValues}
          onSave={() => {
            updateEntry(entry.id, values);
            closeTimer.current = setTimeout(onClose, 1100);
            return true;
          }}
        />
      }>
      {[...shown, ...others].map((f) => (
        <View key={f.key} className="gap-2">
          <FieldRow field={f} value={values[f.key]} previous={undefined} units={profile.units} onChange={(v) => setValue(f.key, v)} />
          {f.key === 'fluid_total' ? <HydrationWarning values={values} units={profile.units} /> : null}
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete this hydration entry"
        onPress={() =>
          confirmDelete({
            title: 'Delete this hydration entry?',
            message: 'It is removed from today’s totals. This cannot be undone.',
            onConfirm: () => {
              deleteEntry(entry.id);
              onClose();
            },
          })
        }
        className="self-start py-2">
        <Text className="text-sm font-semibold text-rose">Delete entry</Text>
      </Pressable>
    </Sheet>
  );
}
