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
import { SectionSummary } from '@/features/log/components/section-summary';
import { latestEntryWith, useLogStore } from '@/features/log/store/log-store';
import type { Draft, FieldDef, LogEntry, SectionDef, Tier } from '@/features/log/types/log';
import { BODY_GROUPS, QUICK_TAGS } from '@/features/log/utils/catalog';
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
};

export function SectionDrawer({ section, draft, entries, profileID, units }: Props) {
  const [open, setOpen] = useState(false);
  const [tier, setTier] = useState<Tier>('core');
  const setDraftValue = useLogStore((s) => s.setDraftValue);
  const copyPrevious = useLogStore((s) => s.copyPrevious);
  const customFields = useLogStore((s) => s.customFields);

  const custom: FieldDef[] =
    section.id === 'body'
      ? customFields
          .filter((c) => c.profileID === profileID)
          .map((c) => ({ key: c.id, label: c.label, type: 'number', tier: 'core', unitKind: 'length', group: c.group }))
      : [];
  const visible = [...section.fields.filter((f) => tier === 'expanded' || f.tier === 'core'), ...custom];
  const hasSummary = (section.summary?.length ?? 0) > 0;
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
            <Text className={cn('text-base font-medium', section.subtitle && !hasSummary ? tintColor : 'text-foreground')} numberOfLines={1}>
              {section.title}
            </Text>
            {section.subtitle ? (
              <Text className="text-xs text-muted" numberOfLines={1}>
                {section.subtitle}
              </Text>
            ) : null}
          </View>
        </Pressable>
        <PillToggle
          values={['core', 'expanded'] as const}
          labels={['Core', 'Expanded']}
          value={tier}
          onChange={(v) => {
            setTier(v);
            setOpen(true);
          }}
        />
        <Pressable accessibilityRole="button" accessibilityLabel={open ? 'Collapse' : 'Expand'} onPress={() => setOpen(!open)} className="p-1">
          <Chevron direction={open ? 'up' : 'down'} color={Palette.lavender} />
        </Pressable>
      </View>

      {hasSummary && !open ? <SectionSummary section={section} values={draft.values} entries={entries} profileID={profileID} units={units} /> : null}

      {section.id === 'energy' ? <TagChips draft={draft} profileID={profileID} /> : null}

      {open ? (
        <Animated.View entering={fadeIn} className="gap-4 pt-1">
          <Pressable
            accessibilityRole="button"
            onPress={() => copyPrevious(profileID, visible.map((f) => f.key))}
            className="flex-row items-center gap-1.5 self-start rounded-full border border-border bg-inset px-3 py-1.5">
            <Icon name="content-copy" size={14} />
            <Text className="text-xs text-lavender">Copy previous values</Text>
          </Pressable>
          {section.id === 'hydration' ? <SodiumPotassium draft={draft} /> : null}
          {section.id === 'body' || section.id === 'vision' ? (
            <GroupedFields fields={visible} section={section} draft={draft} entries={entries} profileID={profileID} units={units} onChange={(k, v) => setDraftValue(profileID, k, v)} />
          ) : (
            visible.map((f) => (
              <FieldRow key={f.key} field={f} value={draft.values[f.key]} previous={latestEntryWith(entries, profileID, f.key)} units={units} onChange={(v) => setDraftValue(profileID, f.key, v)} />
            ))
          )}
          {section.id === 'body' ? <AddCustomMeasurement profileID={profileID} /> : null}
        </Animated.View>
      ) : null}
    </Card>
  );
}

type GroupedProps = Props & { fields: FieldDef[]; onChange: (key: string, v: number | string | undefined) => void };

function GroupedFields({ fields, draft, entries, profileID, units, onChange }: GroupedProps) {
  const removeCustomField = useLogStore((s) => s.removeCustomField);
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
                {f.key.startsWith('custom_') ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => confirmDelete({ title: `Remove ${f.label}?`, message: 'Past values stay in your saved entries.', confirmLabel: 'Remove', onConfirm: () => removeCustomField(f.key) })}
                    className="self-start py-0.5">
                    <Text className="text-xs text-rose">Remove measurement</Text>
                  </Pressable>
                ) : null}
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

function SodiumPotassium({ draft }: { draft: Draft }) {
  const na = draft.values.sodium;
  const k = draft.values.potassium;
  if (typeof na !== 'number' || typeof k !== 'number' || k === 0) return null;
  const ratio = na / k;
  return (
    <View className="flex-row items-center gap-2 rounded-xl bg-inset px-3 py-2.5">
      <Icon name="scale-balance" size={16} color={ratio <= 1 ? Palette.mint : Palette.amber} />
      <View className="flex-1">
        <Text className="text-sm text-foreground">Na:K ratio {trimNumber(ratio, 2)}</Text>
        <Text className="text-xs text-muted">Sodium to potassium by weight. Many guidelines aim for 1.0 or lower.</Text>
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

function AddCustomMeasurement({ profileID }: { profileID: string }) {
  const addCustomField = useLogStore((s) => s.addCustomField);
  const [label, setLabel] = useState('');
  const [group, setGroup] = useState<string>('Custom');
  return (
    <View className="gap-2 rounded-2xl border border-border bg-inset p-3">
      <Text className="text-sm font-medium text-foreground">Add a custom measurement</Text>
      <FieldInput value={label} onChangeText={setLabel} placeholder="e.g. Forearm at tattoo line" />
      <View className="flex-row flex-wrap gap-1.5">
        {BODY_GROUPS.filter((g) => g !== 'Posture & stiffness').map((g) => (
          <Chip key={g} label={g} tone="indigo" selected={group === g} onPress={() => setGroup(g)} />
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        isDisabled={!label.trim()}
        onPress={() => {
          addCustomField(profileID, label.trim(), group);
          setLabel('');
        }}
        className={cn('items-center rounded-full bg-indigo py-2', label.trim() ? null : 'opacity-50')}>
        <Text className="text-sm font-medium text-white">Add measurement</Text>
      </Pressable>
    </View>
  );
}
