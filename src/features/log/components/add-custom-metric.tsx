import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { useLogStore } from '@/features/log/store/log-store';
import type { CustomType, NodeCadence, SectionID, Tier } from '@/features/log/types/log';
import { BODY_GROUPS } from '@/features/log/utils/catalog';
import { cn } from '@/lib/cn';
import { parseNumber } from '@/lib/units';

export const CADENCES: NodeCadence[] = ['Daily', 'Weekly', 'Monthly', 'Quarterly', 'Bi-Annual', 'Annually', 'As-Needed'];
const TYPES: { id: CustomType; label: string }[] = [
  { id: 'number', label: 'Number' },
  { id: 'text', label: 'Text' },
  { id: 'rating', label: '1–5 rating' },
  { id: 'toggle', label: 'Yes / no' },
];

type Props = { profileID: string; section: SectionID; defaultCadence: NodeCadence };

/** "+ Add custom" for any section: name, cadence, unit, type, bounds and Core or Expanded placement. */
export function AddCustomMetric({ profileID, section, defaultCadence }: Props) {
  const addCustomField = useLogStore((s) => s.addCustomField);
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [type, setType] = useState<CustomType>('number');
  const [unit, setUnit] = useState('');
  const [cadence, setCadence] = useState<NodeCadence>(defaultCadence);
  const [tier, setTier] = useState<Tier>('core');
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [group, setGroup] = useState('Custom');

  if (!open) {
    return (
      <Pressable accessibilityRole="button" onPress={() => setOpen(true)} className="flex-row items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border py-3">
        <Icon name="plus" size={16} color={Palette.sky} />
        <Text className="text-sm font-medium text-accent">Add custom</Text>
      </Pressable>
    );
  }

  const reset = () => {
    setLabel('');
    setUnit('');
    setMin('');
    setMax('');
    setOpen(false);
  };

  return (
    <View className="gap-3 rounded-2xl border border-border bg-inset p-3">
      <Text className="text-sm font-semibold text-foreground">New custom metric</Text>
      <Labeled label="Name">
        <FieldInput value={label} onChangeText={setLabel} placeholder={section === 'body' ? 'Forearm at tattoo line' : 'Name it the way you say it'} />
      </Labeled>
      <Labeled label="Type">
        <ChipRow>
          {TYPES.map((t) => (
            <Chip key={t.id} label={t.label} tone="indigo" selected={type === t.id} onPress={() => setType(t.id)} />
          ))}
        </ChipRow>
      </Labeled>
      {type === 'number' ? (
        <>
          <Labeled label="Unit">
            <FieldInput value={unit} onChangeText={setUnit} placeholder={section === 'body' ? 'Uses your length unit if blank' : 'mg, min, bpm…'} />
          </Labeled>
          <View className="flex-row gap-2">
            <Labeled label="Lowest expected" className="flex-1">
              <FieldInput value={min} onChangeText={setMin} numeric signed placeholder="Optional" />
            </Labeled>
            <Labeled label="Highest expected" className="flex-1">
              <FieldInput value={max} onChangeText={setMax} numeric signed placeholder="Optional" />
            </Labeled>
          </View>
        </>
      ) : null}
      <Labeled label="How often">
        <ChipRow>
          {CADENCES.map((c) => (
            <Chip key={c} label={c} tone="indigo" selected={cadence === c} onPress={() => setCadence(c)} />
          ))}
        </ChipRow>
      </Labeled>
      <Labeled label="Show in">
        <ChipRow>
          <Chip label="Core" tone="indigo" selected={tier === 'core'} onPress={() => setTier('core')} />
          <Chip label="Expanded" tone="indigo" selected={tier === 'expanded'} onPress={() => setTier('expanded')} />
        </ChipRow>
      </Labeled>
      {section === 'body' ? (
        <Labeled label="Body area">
          <ChipRow>
            {BODY_GROUPS.filter((g) => g !== 'Posture & stiffness').map((g) => (
              <Chip key={g} label={g} tone="indigo" selected={group === g} onPress={() => setGroup(g)} />
            ))}
          </ChipRow>
        </Labeled>
      ) : null}
      <View className="flex-row gap-2">
        <Pressable accessibilityRole="button" onPress={reset} className="flex-1 items-center rounded-full border border-border py-3">
          <Text className="text-sm font-medium text-muted">Cancel</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          isDisabled={!label.trim()}
          onPress={() => {
            addCustomField(profileID, {
              label: label.trim(),
              group: section === 'body' ? group : 'Custom',
              section,
              type,
              unit: unit.trim() || undefined,
              cadence,
              tier,
              min: parseNumber(min),
              max: parseNumber(max),
            });
            reset();
          }}
          className={cn('flex-1 items-center rounded-full bg-accent py-3', label.trim() ? null : 'opacity-50')}>
          <Text className="text-sm font-semibold text-on-accent">Add metric</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Labeled({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <View className={cn('gap-1.5', className)}>
      <Text className="text-xs font-medium text-muted">{label}</Text>
      {children}
    </View>
  );
}

function ChipRow({ children }: { children: React.ReactNode }) {
  return <View className="flex-row flex-wrap gap-1.5">{children}</View>;
}
