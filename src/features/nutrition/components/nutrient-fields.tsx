import { useState } from 'react';
import { Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { PillToggle } from '@/components/pill-toggle';
import { NUTRIENT_MACROS, type useNutrientForm } from '@/features/nutrition/hooks/use-nutrient-form';
import { effectiveMicros, netCarbs, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MetricDef } from '@/features/nutrition/types/nutrition';
import { METRIC_GROUPS } from '@/features/nutrition/utils/metric-catalog';
import { describeRule } from '@/features/nutrition/utils/net-carbs';
import { parseNumber, trimNumber } from '@/lib/units';

type NutrientFieldsProps = {
  nf: ReturnType<typeof useNutrientForm>;
};

/** Macros and Primary micros, with every Secondary metric under Expanded. Net carbs follow the shared rule. */
export function NutrientFields({ nf }: NutrientFieldsProps) {
  const rule = useNutritionStore((s) => s.netCarbRule);
  const [tier, setTier] = useState<'core' | 'expanded'>('core');
  const draft = nf.build();
  const draftMicros = effectiveMicros(draft.micros);

  const microField = (m: MetricDef) => {
    const derivedNatural = m.key === 'natural_sugar' && draftMicros.natural_sugar !== undefined ? trimNumber(draftMicros.natural_sugar, 1) : undefined;
    return (
      <View key={m.key} className="w-1/2 pr-2">
        <FieldInput
          label={m.label}
          value={nf.form[`micro_${m.key}`] ?? ''}
          onChangeText={nf.set(`micro_${m.key}`)}
          unit={m.unit}
          numeric
          placeholder={derivedNatural ?? '—'}
          hint={derivedNatural ? 'Calculated from total − added' : m.hint}
        />
      </View>
    );
  };
  const groups = [...METRIC_GROUPS, 'Custom'].map((g) => ({ g, items: nf.secondary.filter((m) => m.group === g) })).filter((x) => x.items.length > 0);

  return (
    <View className="gap-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-semibold text-foreground">Nutrients</Text>
        <PillToggle values={['core', 'expanded'] as const} labels={['Core', 'Expanded']} value={tier} onChange={setTier} />
      </View>
      <View className="flex-row flex-wrap gap-y-3">
        {NUTRIENT_MACROS.map((m) => (
          <View key={m.key} className="w-1/2 pr-2">
            <FieldInput
              label={m.label}
              value={nf.form[m.key] ?? ''}
              onChangeText={nf.set(m.key)}
              unit={m.unit}
              numeric
              placeholder={m.key === 'fiberTotal' ? trimNumber((parseNumber(nf.form.fiberSoluble ?? '') ?? 0) + (parseNumber(nf.form.fiberInsoluble ?? '') ?? 0), 1) : '0'}
              hint={m.key === 'fiberTotal' ? 'Used over soluble + insoluble when entered' : undefined}
            />
          </View>
        ))}
        {nf.primary.map(microField)}
      </View>
      <View className="gap-0.5 rounded-xl bg-inset px-3 py-2.5">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-muted">Net carbs</Text>
          <Text className="text-base font-semibold text-sky">{trimNumber(netCarbs(draft, rule), 1)} g</Text>
        </View>
        <Text className="text-xs text-dim">{describeRule(rule)}</Text>
      </View>
      {tier === 'expanded' ? (
        <View className="gap-4">
          {groups.length === 0 ? <Text className="text-xs text-muted">No Secondary metrics. Choose them in Nutrition › Metrics.</Text> : null}
          {groups.map(({ g, items }) => (
            <View key={g} className="gap-2">
              <Text className="text-xs font-semibold uppercase text-lavender">{g}</Text>
              <View className="flex-row flex-wrap gap-y-3">{items.map(microField)}</View>
            </View>
          ))}
        </View>
      ) : (
        <Text className="text-xs text-dim">{nf.secondary.length} more in Expanded.</Text>
      )}
    </View>
  );
}
