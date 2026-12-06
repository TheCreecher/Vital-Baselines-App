import { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Chevron } from '@/components/chevron';
import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Segmented } from '@/components/segmented';
import { BodyFatSheet } from '@/features/nutrition/components/body-fat-sheet';
import type { BMRFormula, BodyProfile, GoalOffset, MetabolicInputs } from '@/features/nutrition/types/nutrition';
import { targetsFrom } from '@/features/nutrition/utils/metabolic-form';
import { PRESETS, macroKcal, macroPct, presetByID } from '@/features/nutrition/utils/plan';
import type { Units } from '@/features/profile/types/profile';
import { formatNumber } from '@/lib/units';

interface Props {
  open: boolean;
  onToggle: () => void;
  /** Height, weight and age as typed in Body basics, in the chosen units. */
  basics: { height: string; weight: string; age: string };
  profile: BodyProfile;
  units: Units;
  metabolic: MetabolicInputs;
  goal: GoalOffset;
  onGoal: (g: GoalOffset) => void;
  formula: BMRFormula;
  onFormula: (f: BMRFormula) => void;
  bodyFat: string;
  onBodyFat: (s: string) => void;
  presetID: string;
  onPreset: (id: string) => void;
}

/** Optional daily targets while creating a profile: a goal, a formula, a template, and a live preview of the arithmetic. */
export function SetupTargetsCard(p: Props) {
  const [estimating, setEstimating] = useState(false);
  const { targets, estimated } = targetsFrom(p.metabolic, p.presetID);
  const preset = presetByID(p.presetID);
  const kcal = macroKcal(targets);
  const dismiss = (fn: () => void) => () => {
    Keyboard.dismiss();
    fn();
  };

  return (
    <Card className="gap-4">
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: p.open }} onPress={dismiss(p.onToggle)} className="flex-row items-center gap-3">
        <View className="flex-1 gap-1">
          <Text className="text-base font-semibold text-foreground">Daily targets · optional</Text>
          <Text className="text-xs text-muted">{p.open ? 'Saved with the profile. Edit them any time on Nutrition.' : 'Skip it and the defaults are used. Change them later on Nutrition.'}</Text>
        </View>
        <Chevron direction={p.open ? 'up' : 'down'} size={14} />
      </Pressable>
      {p.open ? (
        <View className="gap-4">
          <View className="gap-2">
            <Text className="text-xs text-muted">Goal</Text>
            <Segmented values={['cut', 'maintain', 'gain'] as const} labels={['Cut', 'Maintain', 'Gain']} value={p.goal} onChange={dismiss2(p.onGoal)} />
          </View>
          <View className="gap-2">
            <Text className="text-xs text-muted">BMR formula</Text>
            <Segmented values={['mifflin', 'katch'] as const} labels={['Mifflin-St Jeor', 'Katch-McArdle']} value={p.formula} onChange={dismiss2(p.onFormula)} />
          </View>
          <View className="flex-row items-end gap-3">
            <FieldInput className="flex-1" label="Body fat" unit="%" numeric value={p.bodyFat} onChangeText={p.onBodyFat} placeholder="Optional" />
            <MintButton className="flex-1" label="Estimate (rough)" variant="ghost" icon="tape-measure" onPress={() => setEstimating(!estimating)} />
          </View>
          <BodyFatSheet open={estimating} form={p.basics} profile={p.profile} units={p.units} profileID="" onUse={(pct) => p.onBodyFat(String(pct))} onClose={() => setEstimating(false)} />
          <View className="gap-2">
            <Text className="text-xs text-muted">Lifestyle preset</Text>
            <View className="flex-row flex-wrap gap-1.5">
              {PRESETS.map((x) => (
                <Chip key={x.id} label={x.name} tone="indigo" selected={p.presetID === x.id} onPress={dismiss(() => p.onPreset(x.id))} />
              ))}
            </View>
            {preset ? <Text className="text-xs text-lavender">{preset.note}</Text> : null}
          </View>
          <View className="gap-2 rounded-xl bg-inset p-3">
            <Text className="text-xs font-semibold text-foreground">Preview</Text>
            <Text className="text-2xl font-bold text-foreground">{formatNumber(targets.calories)} kcal</Text>
            <Text className="text-xs text-muted">
              Protein {targets.protein} g · Net carbs {targets.netCarbs} g · Fat {targets.fat} g · {formatNumber(macroPct(kcal, targets.calories))}% of calories
            </Text>
            {estimated ? null : <Text className="text-xs text-muted">{p.formula === 'katch' ? 'Add weight and body fat' : 'Add height, weight and age'} for an estimate. Until then the default calorie target is used.</Text>}
            <Text className="text-xs text-muted">Templates and arithmetic only, not advice.</Text>
          </View>
        </View>
      ) : null}
    </Card>
  );
}

function dismiss2<T>(fn: (v: T) => void) {
  return (v: T) => {
    Keyboard.dismiss();
    fn(v);
  };
}
