import { Text, View } from 'react-native';

import { Icon } from '@/components/icon-badge';
import { Palette } from '@/constants/theme';
import { useMetricTiers } from '@/features/nutrition/hooks/use-metric-tiers';
import { DEFAULT_TARGETS, netCarbs, sumNutrients, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Nutrients } from '@/features/nutrition/types/nutrition';
import { goalLine, goalOf } from '@/features/nutrition/utils/ceilings';
import { fiberOf } from '@/features/nutrition/utils/net-carbs';
import { dayKey } from '@/lib/dates';
import { trimNumber } from '@/lib/units';

type CeilingPreviewProps = {
  profileID: string;
  draft: Nutrients;
  at: Date;
  /** The meal being edited, so it isn't counted twice. */
  excludeMealID?: string;
  /** Heading, "Day after this meal" by default. */
  title?: string;
};

/** The day's totals with this meal added, for every Primary metric that has a ceiling set. */
export function CeilingPreview({ profileID, draft, at, excludeMealID, title = 'Day after this meal' }: CeilingPreviewProps) {
  const meals = useNutritionStore((s) => s.meals);
  const rule = useNutritionStore((s) => s.netCarbRule);
  const targets = useNutritionStore((s) => s.targets[profileID]) ?? DEFAULT_TARGETS;
  const tiers = useMetricTiers();
  const dayMeals = meals.filter((m) => m.profileID === profileID && m.id !== excludeMealID && dayKey(m.eatenAt) === dayKey(at));
  const after = sumNutrients([...dayMeals, { ...draft, id: 'draft', profileID, slotID: '', name: '', eatenAt: at.toISOString() }]);
  const macroValues: Record<string, number> = {
    calories: after.calories,
    protein: after.protein,
    fat: after.fat,
    carbs: after.carbs,
    netCarbs: netCarbs(after, rule),
    fiber: fiberOf(after),
  };
  const preview = tiers.primary
    .map((m) => {
      const key = m.def.key;
      const value = m.def.kind === 'macro' ? (macroValues[key] ?? 0) : (after.micros[key] ?? 0);
      const goal = goalOf(targets, m.def.kind, key);
      return { id: m.id, label: m.def.label, unit: m.def.unit, value, goal, line: goalLine(value, goal, m.def.unit) };
    })
    .filter((p) => p.goal.ceiling !== undefined);
  if (preview.length === 0) return null;
  const overs = preview.filter((p) => p.line.over);
  return (
    <View className="gap-1.5 rounded-xl border border-border px-3 py-2.5">
      <View className="flex-row items-center gap-1.5">
        <Icon name={overs.length > 0 ? 'alert-circle-outline' : 'check-circle-outline'} size={14} color={overs.length > 0 ? Palette.rose : Palette.mint} />
        <Text className="text-xs font-semibold text-foreground">{title}</Text>
      </View>
      {preview.map((p) => (
        <Text key={p.id} className={p.line.over ? 'text-xs font-medium text-rose' : 'text-xs text-muted'}>
          {p.label}: {trimNumber(p.value, p.value < 10 ? 1 : 0)} {p.unit} · {p.line.text}
        </Text>
      ))}
    </View>
  );
}
