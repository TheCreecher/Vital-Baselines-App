import { useMicros } from '@/features/nutrition/hooks/use-micros';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MetricDef, Tier } from '@/features/nutrition/types/nutrition';
import { CORE_PRIMARY, defaultTier, MACRO_METRICS } from '@/features/nutrition/utils/metric-catalog';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useSelection, useSelectionStore } from '@/features/selection/store/selection-store';
import { seedSelection } from '@/features/selection/utils/seed-selection';

export type Placement = Tier | 'hidden';

export interface PlacedMetric {
  /** Selection key: macro:<key> or micro:<key>. */
  id: string;
  def: MetricDef;
  placement: Placement;
}

const asMetric = (m: { key: string; label: string; unit: string; hint?: string } & Partial<MetricDef>): MetricDef => ({
  kind: 'micro',
  group: 'Custom',
  tier: 'secondary',
  aliases: [],
  ...m,
});

/**
 * Where each nutrition metric sits for the active profile: Primary (targets card, core meal fields),
 * Secondary (micros card, expanded fields) or Hidden (off in Choose tracked metrics, values kept).
 */
export function useMetricTiers() {
  const profile = useActiveProfile();
  const sel = useSelection();
  const tiers = useNutritionStore((s) => s.tiers[profile.id]);
  const setTier = useNutritionStore((s) => s.setTier);
  const micros = useMicros();

  const tierOf = (id: string): Tier => tiers?.[id] ?? defaultTier(id);
  const placementOf = (id: string): Placement => (sel.isOn(id) ? tierOf(id) : 'hidden');

  const all: PlacedMetric[] = [
    ...MACRO_METRICS.map((def) => ({ id: `macro:${def.key}`, def, placement: placementOf(`macro:${def.key}`) })),
    ...micros.map((m) => {
      const def = asMetric(m);
      return { id: `micro:${m.key}`, def, placement: placementOf(`micro:${m.key}`) };
    }),
  ];

  const place = (id: string, to: Placement) => {
    const store = useSelectionStore.getState();
    if (to === 'hidden') {
      // Profiles from before the picker see everything; give them an explicit list first.
      seedSelection(all.map((m) => m.id));
      store.setMany(profile.id, [id], false);
      return;
    }
    if (!sel.isOn(id)) store.setMany(profile.id, [id], true);
    setTier(profile.id, id, to);
  };

  // Clears the profile's own picks (the core six plus Calories are the defaults) and turns the core back on.
  const resetToCore = () => {
    useNutritionStore.getState().resetTiersToCore(profile.id);
    useSelectionStore.getState().enable(profile.id, [...CORE_PRIMARY]);
  };

  return {
    all,
    resetToCore,
    primary: all.filter((m) => m.placement === 'primary'),
    secondary: all.filter((m) => m.placement === 'secondary'),
    tierOf,
    placementOf,
    place,
  };
}
