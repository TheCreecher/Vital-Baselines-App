import { useState } from 'react';

import { useLabsStore } from '@/features/labs/store/labs-store';
import { profileEntries, useLogStore } from '@/features/log/store/log-store';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useActiveProfile, useUnits } from '@/features/profile/store/profile-store';
import type { ChartMarker, RangeID } from '@/features/trends/types/trends';
import { buildSeries, deltas, inRange, perEntryChanges, rangeStart } from '@/features/trends/utils/metrics';
import { fmtShort } from '@/lib/dates';
import { trimNumber } from '@/lib/units';

export function useTrendsScreen() {
  const profile = useActiveProfile();
  const units = useUnits();
  const allEntries = useLogStore((s) => s.entries);
  const meals = useNutritionStore((s) => s.meals);
  const meds = useLabsStore((s) => s.meds);
  const conditions = useLabsStore((s) => s.conditions);
  const [range, setRange] = useState<RangeID>('7D');
  const [metricA, setMetricA] = useState('weight');
  const [metricB, setMetricB] = useState<string | null>('n_net');

  const now = Date.now();
  const entries = profileEntries(allEntries, profile.id);
  const start = rangeStart(range, now);
  const seriesA = buildSeries(metricA, entries, meals, profile.id, units);
  const seriesB = metricB ? buildSeries(metricB, entries, meals, profile.id, units) : null;
  const visibleA = inRange(seriesA.points, start);
  const visibleB = seriesB ? inRange(seriesB.points, start) : [];
  const chartStart = Number.isFinite(start) ? start : (seriesA.points[0]?.t ?? now - 86400000);

  const allMarkers: ChartMarker[] = [
    ...meds
      .filter((m) => m.profileID === profile.id)
      .map((m) => ({
        id: m.id,
        t: new Date(m.startDate).getTime(),
        label: m.name,
        detail: m.dose,
        tone: m.kind === 'medication' ? ('violet' as const) : ('mint' as const),
        kind: m.kind,
      })),
    ...conditions
      .filter((c) => c.profileID === profile.id)
      .map((c) => ({ id: c.id, t: new Date(c.diagnosedAt).getTime(), label: c.name, detail: 'Diagnosed', tone: c.tone, kind: 'condition' as const })),
  ].sort((a, b) => a.t - b.t);
  const markers = allMarkers.filter((m) => m.t >= chartStart && m.t <= now);
  const medEvents = (markers.length ? markers : allMarkers.slice(-3)).filter((m) => m.kind !== 'condition').slice(-4).reverse();

  const dA = deltas(seriesA.points, visibleA);
  const dB = seriesB ? deltas(seriesB.points, visibleB) : null;
  const changes = perEntryChanges(visibleA);

  const insight = buildInsight(seriesA.metric.label, seriesA.unit, seriesA.digits, dA, seriesB?.metric.label, dB);

  return {
    range,
    setRange,
    metricA,
    metricB,
    setMetricA,
    setMetricB,
    seriesA,
    seriesB,
    visibleA,
    visibleB,
    chartStart,
    now,
    markers,
    medEvents,
    dA,
    dB,
    changes,
    insight,
    animateKey: `${range}-${metricA}-${metricB ?? ''}-${visibleA.length}`,
  };
}

function buildInsight(
  labelA: string,
  unitA: string,
  digitsA: number,
  dA: ReturnType<typeof deltas>,
  labelB: string | undefined,
  dB: ReturnType<typeof deltas> | null,
): string {
  if (!dA.latest || !dA.baseline || dA.vsBaseline === undefined) return `Log a few more entries to see how your ${labelA.toLowerCase()} is moving.`;
  const change = dA.vsBaseline;
  const pct = dA.baseline.v !== 0 ? Math.abs((change / dA.baseline.v) * 100) : 0;
  const dir = Math.abs(change) < 1e-9 ? 'held steady' : change < 0 ? 'trended down' : 'trended up';
  const amount = Math.abs(change) < 1e-9 ? '' : ` ${trimNumber(Math.abs(change), digitsA)} ${unitA} (${trimNumber(pct, 1)}%)`;
  let text = `Your ${labelA.toLowerCase()} has ${dir}${amount} since ${fmtShort(dA.baseline.t)}`;
  if (labelB && dB?.latest && dB.baseline && dB.vsBaseline !== undefined && dB.baseline.v !== 0) {
    const pb = (dB.vsBaseline / dB.baseline.v) * 100;
    text += `, and ${labelB.toLowerCase()} ${Math.abs(pb) < 1 ? 'is about the same' : `${pb < 0 ? 'are' : 'are'} ${trimNumber(Math.abs(pb), 0)}% ${pb < 0 ? 'lower' : 'higher'}`}`;
  }
  return `${text}.`;
}
