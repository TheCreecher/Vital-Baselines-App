import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { PillToggle } from '@/components/pill-toggle';
import { BodyFatSheet } from '@/features/nutrition/components/body-fat-sheet';
import type { MetabolicForm, MetabolicInputs } from '@/features/nutrition/types/nutrition';
import { ACTIVITY, GOAL_OFFSET, bmr, calorieEstimate, tdee } from '@/features/nutrition/utils/plan';
import type { Units } from '@/features/profile/types/profile';
import { formatNumber } from '@/lib/units';

interface Props {
  form: MetabolicForm;
  metabolic: MetabolicInputs;
  units: Units;
  profileID: string;
  onChange: (patch: Partial<MetabolicForm>) => void;
  onUseEstimate: (kcal: number) => void;
}

export function CalorieCalculator({ form, metabolic, units, profileID, onChange, onUseEstimate }: Props) {
  const [estimating, setEstimating] = useState(false);
  const b = bmr(metabolic);
  const t = tdee(metabolic);
  const est = calorieEstimate(metabolic);
  const needs = metabolic.formula === 'katch' ? 'Needs weight and body fat %.' : 'Needs height, weight and age.';
  return (
    <View className="gap-3 rounded-2xl border border-border bg-inset p-3">
      <View className="gap-0.5">
        <Text className="text-sm font-semibold text-foreground">Calorie estimate (optional)</Text>
        <Text className="text-xs text-muted">Arithmetic only. Type your own number over it any time.</Text>
      </View>
      <View className="flex-row flex-wrap gap-y-3">
        <View className="w-1/2 pr-2">
          <FieldInput label="Height" unit={units.length} numeric value={form.height} onChangeText={(height) => onChange({ height })} />
        </View>
        <View className="w-1/2 pr-2">
          <FieldInput label="Age" unit="yr" numeric value={form.age} onChangeText={(age) => onChange({ age })} />
        </View>
        <View className="w-1/2 pr-2">
          <FieldInput label="Current weight" unit={units.weight} numeric value={form.weight} onChangeText={(weight) => onChange({ weight })} />
        </View>
        <View className="w-1/2 pr-2">
          <FieldInput label="Goal weight" unit={units.weight} numeric value={form.goalWeight} onChangeText={(goalWeight) => onChange({ goalWeight })} />
        </View>
        <View className="w-1/2 pr-2">
          <FieldInput label="Body fat" unit="%" numeric value={form.bodyFat} onChangeText={(bodyFat) => onChange({ bodyFat })} />
        </View>
        <View className="w-1/2 justify-end pr-2">
          <MintButton label="Estimate (rough)" variant="ghost" icon="tape-measure" onPress={() => setEstimating(!estimating)} />
        </View>
      </View>
      <BodyFatSheet
        open={estimating}
        form={form}
        profile={form.profile}
        units={units}
        profileID={profileID}
        onUse={(pct) => onChange({ bodyFat: String(pct) })}
        onClose={() => setEstimating(false)}
      />
      <Text className="text-xs text-muted">Profile type</Text>
      <PillToggle values={['male', 'female', 'custom'] as const} labels={['Male', 'Female', 'Custom']} value={form.profile} onChange={(profile) => onChange({ profile })} size="md" fill />
      <Text className="text-xs text-muted">Formula</Text>
      <PillToggle
        values={['mifflin', 'katch'] as const}
        labels={['Mifflin-St Jeor', 'Katch-McArdle']}
        value={form.formula}
        onChange={(formula) => onChange({ formula })}
        size="md"
        fill
      />
      <Text className="text-xs text-muted">Activity level</Text>
      <View className="flex-row flex-wrap gap-2">
        {ACTIVITY.map((a) => (
          <Chip key={a.value} label={a.label} selected={form.activity === a.value} onPress={() => onChange({ activity: a.value })} />
        ))}
      </View>
      <Text className="text-xs text-muted">Goal offset</Text>
      <PillToggle
        values={['cut', 'maintain', 'gain'] as const}
        labels={['Cut', 'Maintain', 'Gain']}
        value={form.goal}
        onChange={(goal) => onChange({ goal, offset: String(GOAL_OFFSET[goal]) })}
        size="md"
        fill
      />
      <FieldInput label="Offset added to TDEE" unit="kcal" numeric signed value={form.offset} onChangeText={(offset) => onChange({ offset })} />
      <View className="flex-row gap-2">
        <Stat label="BMR" value={b !== undefined ? formatNumber(b) : '—'} />
        <Stat label="TDEE" value={t !== undefined ? formatNumber(t) : '—'} />
        <Stat label="Estimate" value={est !== undefined ? formatNumber(est) : '—'} />
      </View>
      {est === undefined ? <Text className="text-xs text-muted">{needs}</Text> : null}
      {est !== undefined ? <MintButton label={`Use ${formatNumber(est)} kcal as my target`} variant="ghost" icon="calculator-variant-outline" onPress={() => onUseEstimate(Math.round(est))} /> : null}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 gap-0.5 rounded-xl bg-field p-2.5">
      <Text className="text-xs text-muted">{label}</Text>
      <Text className="text-base font-semibold text-foreground">{value}</Text>
    </View>
  );
}
