import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { FieldRow } from '@/features/log/components/field-row';
import { latestEntryWith, useLogStore } from '@/features/log/store/log-store';
import type { Draft, FieldDef, LogEntry } from '@/features/log/types/log';
import { BODY_GROUPS, QUICK_TAGS } from '@/features/log/utils/catalog';
import type { Units } from '@/features/profile/types/profile';
import { confirmDelete } from '@/lib/confirm';
import { cn } from '@/lib/cn';
import { trimNumber, unitSpec } from '@/lib/units';

/** Field bodies shared by the Quick Log forms and the hydration sheet. */

type GroupedProps = { fields: FieldDef[]; draft: Draft; entries: LogEntry[]; profileID: string; units: Units; onChange: (key: string, v: number | string | undefined) => void };

export function GroupedFields({ fields, draft, entries, profileID, units, onChange }: GroupedProps) {
  const groups = Array.from(new Set(fields.map((f) => f.group ?? 'Other')));
  const ordered = [...BODY_GROUPS.filter((g) => groups.includes(g)), ...groups.filter((g) => !(BODY_GROUPS as readonly string[]).includes(g))];
  return (
    <View className="gap-5">
      {ordered.map((g) => (
        <View key={g} className="gap-3">
          <Text className="text-xs font-semibold uppercase tracking-wider text-lavender">{g}</Text>
          {fields
            .filter((f) => (f.group ?? 'Other') === g)
            .map((f) => (
              <View key={f.key} className="gap-1">
                <FieldRow field={f} value={draft.values[f.key]} previous={latestEntryWith(entries, profileID, f.key)} units={units} onChange={(v) => onChange(f.key, v)} />
                {f.side === 'R' && f.pair ? <Symmetry pair={f.pair} draft={draft} units={units} /> : null}
                {f.key.startsWith('custom_') ? <RemoveCustom id={f.key} label={f.label} /> : null}
              </View>
            ))}
        </View>
      ))}
    </View>
  );
}

export function Symmetry({ pair, draft, units }: { pair: string; draft: Draft; units: Units }) {
  const l = draft.values[`${pair}_l`];
  const r = draft.values[`${pair}_r`];
  if (typeof l !== 'number' || typeof r !== 'number') return null;
  const spec = unitSpec('length', undefined, units);
  const diff = r - l;
  const pct = (Math.abs(diff) / Math.max(l, r)) * 100;
  const side = diff === 0 ? 'Even' : diff > 0 ? 'Right larger' : 'Left larger';
  return (
    <View className="flex-row items-center gap-1.5 rounded-xl bg-inset px-3 py-2">
      <Icon name="scale-balance" size={14} color={pct > 3 ? Palette.amber : Palette.mint} />
      <Text className="text-xs text-muted">
        L/R symmetry · {side} by {trimNumber(spec.toDisplay(Math.abs(diff)), 2)} {spec.label} ({trimNumber(pct, 1)}%)
      </Text>
    </View>
  );
}

/** Factual left/right difference for the edema form; no verdict or clinical label. */
export function RecordedDifference({ pair, draft, units }: { pair: string; draft: Draft; units: Units }) {
  const l = draft.values[`${pair}_l`];
  const r = draft.values[`${pair}_r`];
  if (typeof l !== 'number' || typeof r !== 'number') return null;
  const spec = unitSpec('length', undefined, units);
  return (
    <View className="flex-row items-center gap-1.5 rounded-xl bg-inset px-3 py-2">
      <Icon name="scale-balance" size={14} color={Palette.lavender} />
      <Text className="text-xs text-muted">
        Recorded difference: {trimNumber(spec.toDisplay(Math.abs(r - l)), 2)} {spec.label}
      </Text>
    </View>
  );
}

export function SodiumPotassium({ ratio }: { ratio: number | undefined }) {
  if (ratio === undefined) return null;
  return (
    <View className="flex-row items-center gap-2 rounded-xl bg-inset px-3 py-2.5">
      <Icon name="scale-balance" size={16} color={ratio <= 1 ? Palette.mint : Palette.amber} />
      <View className="flex-1">
        <Text className="text-sm text-foreground">Na:K ratio today {trimNumber(ratio, 2)}</Text>
        <Text className="text-xs text-muted">Sodium to potassium by weight, from today's saved and unsaved totals. Many guidelines aim for 1.0 or lower.</Text>
      </View>
    </View>
  );
}

export function TagChips({ draft, profileID }: { draft: Draft; profileID: string }) {
  const toggleTag = useLogStore((s) => s.toggleTag);
  const customTags = useLogStore((s) => s.customTags);
  const addCustomTag = useLogStore((s) => s.addCustomTag);
  const [text, setText] = useState('');
  const tags = [...QUICK_TAGS, ...customTags];
  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap gap-2">
        {tags.map((t) => (
          <Chip key={t} label={t} tone={t === 'good appetite' ? 'mint' : 'violet'} selected={draft.tags.includes(t)} onPress={() => toggleTag(profileID, t)} />
        ))}
      </View>
      <View className="flex-row items-center gap-2">
        <FieldInput className="flex-1" value={text} onChangeText={setText} placeholder="Add a tag" />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add tag"
          isDisabled={!text.trim()}
          onPress={() => {
            const tag = text.trim().toLowerCase();
            addCustomTag(tag);
            toggleTag(profileID, tag);
            setText('');
          }}
          className={cn('size-9 items-center justify-center rounded-full bg-indigo', text.trim() ? null : 'opacity-50')}>
          <Icon name="plus" size={18} color={Palette.white} />
        </Pressable>
      </View>
    </View>
  );
}

export function RemoveCustom({ id, label }: { id: string; label: string }) {
  const removeCustomField = useLogStore((s) => s.removeCustomField);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => confirmDelete({ title: `Remove ${label}?`, message: 'Past values stay in your saved entries.', confirmLabel: 'Remove', onConfirm: () => removeCustomField(id) })}
      className="self-start py-1">
      <Text className="text-xs text-rose">Remove custom metric</Text>
    </Pressable>
  );
}

export function WaistHip({ draft }: { draft: Draft }) {
  const w = draft.values.vitals_waist;
  const h = draft.values.vitals_hips;
  if (typeof w !== 'number' || typeof h !== 'number' || h === 0) return null;
  return (
    <View className="flex-row items-center gap-2 rounded-xl bg-inset px-3 py-2.5">
      <Icon name="human" size={16} color={Palette.sky} />
      <View className="flex-1">
        <Text className="text-sm text-foreground">Waist-to-hip ratio {trimNumber(w / h, 2)}</Text>
        <Text className="text-xs text-muted">Waist divided by hips. A reference number to bring to your clinician, not a verdict.</Text>
      </View>
    </View>
  );
}
