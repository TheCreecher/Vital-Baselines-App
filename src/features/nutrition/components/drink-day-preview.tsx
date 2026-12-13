import { Text, View } from 'react-native';

import { ProgressBar } from '@/components/progress-bar';
import { useLogStore } from '@/features/log/store/log-store';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { drinkDay, waterTargetOz } from '@/features/nutrition/utils/drink-day';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { dayKey } from '@/lib/dates';
import { trimNumber, unitSpec } from '@/lib/units';

type DrinkDayPreviewProps = {
  profileID: string;
  at: Date;
  /** Fl oz being added, and the water-based part of it. */
  addOz: number;
  addWaterOz: number;
  /** The drink being edited, so it isn't counted twice. */
  excludeMealID?: string;
};

/** The day's fluids with these drinks added: water-based against its target, and total fluid. */
export function DrinkDayPreview({ profileID, at, addOz, addWaterOz, excludeMealID }: DrinkDayPreviewProps) {
  const profile = useActiveProfile();
  const meals = useNutritionStore((s) => s.meals);
  const target = waterTargetOz(useNutritionStore((s) => s.targets[profileID]));
  const entries = useLogStore((s) => s.entries);
  const day = drinkDay(meals, entries, profileID, dayKey(at), excludeMealID);
  const spec = unitSpec('fluid', undefined, profile.units);
  const show = (oz: number) => `${trimNumber(spec.toDisplay(oz), spec.digits)} ${spec.label}`;
  const water = day.waterOz + addWaterOz;

  return (
    <View className="gap-1.5 rounded-xl bg-inset px-3 py-2.5">
      <Text className="text-xs font-semibold uppercase tracking-wider text-lavender">Day after these drinks</Text>
      <View className="flex-row items-baseline justify-between">
        <Text className="text-sm text-foreground">Water-based</Text>
        <Text className="text-sm text-muted">
          {show(water)} of {show(target)}
        </Text>
      </View>
      <ProgressBar value={target > 0 ? water / target : 0} tone="sky" />
      <View className="flex-row items-baseline justify-between">
        <Text className="text-sm text-foreground">Total fluid, all drinks</Text>
        <Text className="text-sm text-muted">{show(day.totalOz + addOz)}</Text>
      </View>
    </View>
  );
}
