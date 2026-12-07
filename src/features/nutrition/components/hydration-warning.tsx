import { Text, View } from 'react-native';

import { Icon } from '@/components/icon-badge';
import { Palette } from '@/constants/theme';
import type { FieldValue } from '@/features/log/types/log';
import { entryFluid } from '@/features/log/utils/day-totals';
import type { Units } from '@/features/profile/types/profile';
import { trimNumber, unitSpec } from '@/lib/units';

/** Fluids are stored in ounces; one entry above this gets a double-check note. */
const LARGE_ENTRY_OZ = 256;

/** A non-blocking note when one hydration entry holds more fluid than a person usually drinks at once. Saving still works. */
export function HydrationWarning({ values, units }: { values: Record<string, FieldValue>; units: Units }) {
  const fluid = entryFluid(values);
  if (fluid === undefined || fluid <= LARGE_ENTRY_OZ) return null;
  const spec = unitSpec('fluid', undefined, units);
  return (
    <View accessibilityRole="alert" className="flex-row items-start gap-2 rounded-xl bg-surface-secondary p-3">
      <Icon name="alert-outline" size={18} color={Palette.amber} />
      <Text className="flex-1 text-sm text-amber">
        {`That's over ${trimNumber(spec.toDisplay(LARGE_ENTRY_OZ), spec.digits)} ${spec.label} in one entry. Double-check the amount; you can still save it.`}
      </Text>
    </View>
  );
}
