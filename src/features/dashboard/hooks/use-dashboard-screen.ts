import { useState } from 'react';

import type { DailySeries } from '@/features/dashboard/types/dashboard';
import type { CustomRange, RangeID } from '@/features/dashboard/types/range';
import { activeMetrics } from '@/features/dashboard/utils/active-metrics';
import { dosesSummary } from '@/features/dashboard/utils/doses-summary';
import { labStatus } from '@/features/dashboard/utils/labs-summary';
import { nutritionDaily } from '@/features/dashboard/utils/nutrition-summary';
import { ouraDaily } from '@/features/dashboard/utils/oura-summary';
import { defaultCustom, resolveRange } from '@/features/dashboard/utils/range';
import { logDaily, summarize } from '@/features/dashboard/utils/summary';
import { useLabsStore } from '@/features/labs/store/labs-store';
import { useActiveProfile, useUnits } from '@/features/profile/store/profile-store';
import { useSelection } from '@/features/selection/store/selection-store';
import { useUIStore } from '@/features/settings/store/settings-store';
import { METRICS, metricKey } from '@/features/trends/utils/metrics';
import { useWearablesStore } from '@/features/wearables/store/wearables-store';
import { useEntries, useMarks, useMeals } from '@/hooks/use-history';
import { useToday } from '@/hooks/use-today';
import { dayKey } from '@/lib/dates';

export function useDashboardScreen() {
  const profile = useActiveProfile();
  const units = useUnits();
  const today = useToday();
  const ouraDays = useWearablesStore((s) => s.days);
  const results = useLabsStore((s) => s.results);
  const customMarkers = useLabsStore((s) => s.customMarkers);
  const overrides = useLabsStore((s) => s.ranges[profile.id]);
  const meds = useLabsStore((s) => s.meds);
  const showAll = useUIStore((s) => s.showAllMetrics);
  const setShowAll = useUIStore((s) => s.setShowAllMetrics);
  const openCharts = useUIStore((s) => s.openCharts);
  const sel = useSelection();
  const [range, setRange] = useState<RangeID>('7D');
  const [custom, setCustom] = useState<CustomRange>(() => defaultCustom(Date.now()));

  // useToday re-renders this screen at midnight and on foreground, so the range follows the calendar.
  const resolved = resolveRange(range, Date.now(), custom);
  // The comparison covers the period before the range too, so 90D reaches back 180 days into the archive.
  const first = resolved.prior?.start ?? resolved.start;
  const fromDay = Number.isFinite(first) ? dayKey(first) : null;
  const entries = useEntries(fromDay);
  const meals = useMeals(fromDay);
  const marks = useMarks(fromDay);

  const tracked = METRICS.filter((m) => {
    if (m.group === 'Labs') return false;
    const k = metricKey(m.id);
    return k === null || sel.isOn(k);
  });
  const series = tracked
    .map((m): DailySeries | null => {
      if (m.id.startsWith('n_')) return nutritionDaily(m, meals, profile.id);
      if (m.id.startsWith('oura_')) return ouraDaily(m, ouraDays, profile.id);
      return logDaily(m, entries, profile.id, units);
    })
    .filter((s): s is DailySeries => s !== null);
  // Oura metrics are never picked in the selection, so they only appear once there is imported data.
  const candidates = series.filter((s) => !s.id.startsWith('oura_') || Object.keys(s.days).length > 0);
  const { shown, hidden } = activeMetrics(candidates, today, showAll);
  const summaries = shown.map((s) => summarize(s, resolved));
  const groups = [...new Set(summaries.map((s) => s.group))].map((group) => ({ group, items: summaries.filter((s) => s.group === group) }));
  const anyData = series.some((s) => Object.keys(s.days).length > 0);

  const labs = labStatus(results, customMarkers, overrides, profile.id, resolved, units);
  const hasAnyLabs = results.some((r) => r.profileID === profile.id);
  const doses = dosesSummary(meds, marks, profile.id, resolved, today);

  return {
    profile,
    today,
    range,
    setRange,
    custom,
    setCustom,
    resolved,
    groups,
    hidden,
    showAll,
    toggleShowAll: () => setShowAll(!showAll),
    anyData,
    labs,
    hasAnyLabs,
    doses,
    openCharts: () => openCharts({ range, custom }),
  };
}
