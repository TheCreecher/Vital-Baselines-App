import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Card } from '@/components/card';
import { Chevron } from '@/components/chevron';
import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { Icon, IconBadge, type IconName } from '@/components/icon-badge';
import { PillToggle } from '@/components/pill-toggle';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { FieldRow } from '@/features/log/components/field-row';
import { SaveEntryButton } from '@/features/log/components/save-entry-button';
import { SectionSummary } from '@/features/log/components/section-summary';
import { latestEntryWith, useLogStore } from '@/features/log/store/log-store';
import { AddCustomMetric } from '@/features/log/components/add-custom-metric';
import type { CustomField, Draft, FieldDef, LogEntry, NodeCadence, SectionDef, Tier } from '@/features/log/types/log';
import { useSelection } from '@/features/selection/store/selection-store';
import { useSettingsStore, useUIStore } from '@/features/settings/store/settings-store';
import { BODY_GROUPS, QUICK_TAGS } from '@/features/log/utils/catalog';
import { dayNaK, dayTotals, draftDay } from '@/features/log/utils/day-totals';
import type { Units } from '@/features/profile/types/profile';
import { confirmDelete } from '@/lib/confirm';
import { cn } from '@/lib/cn';
import { fadeIn } from '@/lib/motion';
import { trimNumber, unitSpec } from '@/lib/units';

type Props = {
  section: SectionDef;
  draft: Draft;
  entries: LogEntry[];
  profileID: string;
  units: Units;
  /** The screen's clock, so the running day totals roll over at midnight. */
  now: number;
  onSave: () => boolean;
  canSave: boolean;
  defaultOpen?: boolean;
  defaultTier?: Tier;
};

const DEFAULT_CADENCE: Record<SectionDef['id'], NodeCadence> = {
  vitals: 'Daily',
  hydration: 'Daily',
  energy: 'Daily',
  mind: 'Daily',
  eyes: 'Daily',
  training: 'Daily',
  wearable: 'Daily',
  body: 'Monthly',
  apnea: 'Monthly',
  vision: 'Annually',
};

export function SectionDrawer({ section, draft, entries, profileID, units, now, onSave, canSave, defaultOpen = false, defaultTier = 'core' }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const [tier, setTier] = useState<Tier>(defaultTier);
  const setDraftValue = useLogStore((s) => s.setDraftValue);
  const copyPrevious = useLogStore((s) => s.copyPrevious);
  const customFields = useLogStore((s) => s.customFields);
  const showSteps = useSettingsStore((s) => s.showSteps);

  const custom: FieldDef[] = customFields
    .filter((c) => c.profileID === profileID && (c.section ?? 'body') === section.id)
    .map((c) => customToField(c));
  const sel = useSelection();
  const nodeCadence = useLogStore((st) => st.nodeCadence[`${profileID}:${section.id}`]);
  const openPicker = useUIStore((s) => s.openMetricPicker);
  const visible = [...section.fields, ...custom].filter((f) => {
    if (sel.active) return sel.isOn(f.key);
    return (tier === 'expanded' || f.tier === 'core') && (f.optIn !== 'steps' || showSteps);
  });
  const hasSummary = (section.summary?.length ?? 0) > 0;
  const totals = dayTotals(entries, draft.values, profileID, [...section.fields, ...custom], draftDay(draft.measuredAt, now));
  const tintColor = section.tint === 'mint' ? 'text-mint' : 'text-foreground';

  return (
    <Card compact className="px-3">
      <View className="flex-row items-center gap-2.5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${section.title}, ${open ? 'collapse' : 'expand'}`}
          onPress={() => setOpen(!open)}
          className="flex-1 flex-row items-center gap-2.5">
          <IconBadge icon={section.icon as IconName} tint={section.tint} />
          <View className="flex-1 gap-0.5">
            <Text className={cn('text-base font-semibold', section.subtitle && !hasSummary ? tintColor : 'text-foreground')}>{section.title}</Text>
            {section.subtitle ? <Text className="text-xs text-muted">{section.subtitle}</Text> : null}
            {nodeCadence ? <Text className="text-xs text-accent">Logged {nodeCadence.toLowerCase()}</Text> : null}
          </View>
        </Pressable>
        {sel.active ? null : (
          <PillToggle
            values={['core', 'expanded'] as const}
            labels={['Core', 'Expanded']}
            value={tier}
            onChange={(v) => {
              setTier(v);
              setOpen(true);
            }}
          />
        )}
        <Pressable accessibilityRole="button" accessibilityLabel={open ? 'Collapse' : 'Expand'} onPress={() => setOpen(!open)} className="p-1">
          <Chevron direction={open ? 'up' : 'down'} color={Palette.lavender} />
        </Pressable>
      </View>

      {hasSummary && !open ? <SectionSummary section={section} totals={totals} entries={entries} profileID={profileID} units={units} /> : null}

      {section.id === 'energy' ? <TagChips draft={draft} profileID={profileID} /> : null}

      {open ? (
        <Animated.View entering={fadeIn} className="gap-4 pt-1">
          <View className="flex-row flex-wrap gap-2">
            <Pressable
              accessibilityRole="button"
              onPress={() => copyPrevious(profileID, visible.map((f) => f.key))}
              className="flex-row items-center gap-1.5 rounded-full border border-border bg-inset px-3 py-1.5">
              <Icon name="content-copy" size={14} />
              <Text className="text-xs text-lavender">Copy previous values</Text>
            </Pressable>
            {sel.active ? (
              <Pressable
                accessibilityRole="button"
                onPress={openPicker}
                className="flex-row items-center gap-1.5 rounded-full border border-border bg-inset px-3 py-1.5">
                <Icon name="tune-variant" size={14} />
                <Text className="text-xs text-lavender">Edit metrics</Text>
              </Pressable>
            ) : null}
          </View>
          {section.id === 'hydration' ? <SodiumPotassium ratio={dayNaK(totals)} /> : null}
          {section.id === 'vitals' ? <WaistHip draft={draft} /> : null}
          {section.id === 'body' || section.id === 'vision' ? (
            <GroupedFields fields={visible} section={section} draft={draft} entries={entries} profileID={profileID} units={units} onChange={(k, v) => setDraftValue(profileID, k, v)} />
          ) : (
            visible.map((f) => (
              <View key={f.key} className="gap-1">
                <FieldRow field={f} value={draft.values[f.key]} previous={latestEntryWith(entries, profileID, f.key)} units={units} onChange={(v) => setDraftValue(profileID, f.key, v)} />
                {f.key.startsWith('custom_') ? <RemoveCustom id={f.key} label={f.label} /> : null}
              </View>
            ))
          )}
          <AddCustomMetric profileID={profileID} section={section.id} defaultCadence={DEFAULT_CADENCE[section.id]} />
          <SaveEntryButton onSave={onSave} disabled={!canSave} label={`Save ${section.title}`} savedLabel="Saved" accessibilityLabel={`Save ${section.title} section`} />
        </Animated.View>
      ) : null}
    </Card>
  );
}

type GroupedProps = Omit<Props, 'now' | 'onSave' | 'canSave'> & { fields: FieldDef[]; onChange: (key: string, v: number | string | undefined) => void };

function GroupedFields({ fields, draft, entries, profileID, units, onChange }: GroupedProps) {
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

function Symmetry({ pair, draft, units }: { pair: string; draft: Draft; units: Units }) {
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

function SodiumPotassium({ ratio }: { ratio: number | undefined }) {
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

function TagChips({ draft, profileID }: { draft: Draft; profileID: string }) {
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

function RemoveCustom({ id, label }: { id: string; label: string }) {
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

function WaistHip({ draft }: { draft: Draft }) {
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

function customToField(c: CustomField): FieldDef {
  const type = c.type ?? 'number';
  const isBodyLength = (c.section ?? 'body') === 'body' && type === 'number' && !c.unit;
  return {
    key: c.id,
    label: c.label,
    type,
    tier: c.tier ?? 'core',
    unitKind: isBodyLength ? 'length' : undefined,
    unit: c.unit,
    group: c.group,
    min: c.min,
    max: c.max,
    cadence: c.cadence,
  };
}
