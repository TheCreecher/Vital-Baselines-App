import { useState } from 'react';

import { useLabsStore } from '@/features/labs/store/labs-store';
import type { LogEntry } from '@/features/log/types/log';
import { profileEntries, useLogStore } from '@/features/log/store/log-store';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useActiveProfile, useUnits } from '@/features/profile/store/profile-store';
import type { CustomRange } from '@/features/dashboard/types/range';
import { defaultCustom, resolveRange } from '@/features/dashboard/utils/range';
import type { ChartMarker, RangeID } from '@/features/trends/types/trends';
import { METRICS, buildSeries, deltas, metricKey, inRange, perEntryChanges } from '@/features/trends/utils/metrics';
import { useSelection } from '@/features/selection/store/selection-store';
import { useUIStore } from '@/features/settings/store/settings-store';
import { useAnnotationsStore } from '@/features/trends/store/annotations-store';
import { useWearablesStore } from '@/features/wearables/store/wearables-store';
import { examDateOf } from '@/features/exams/utils/rx';
import { panelByID } from '@/features/labs/utils/lab-catalog';
import { endOfDay, fmtShort, localTime, startOfDay } from '@/lib/dates';
import { trimNumber } from '@/lib/units';

export function useTrendsScreen() {
  const profile = useActiveProfile();
  const units = useUnits();
  const allEntries = useLogStore((s) => s.entries);
  const meals = useNutritionStore((s) => s.meals);
  const meds = useLabsStore((s) => s.meds);
  const conditions = useLabsStore((s) => s.conditions);
  const results = useLabsStore((s) => s.results);
  const ouraDays = useWearablesStore((s) => s.days);
  const allNotes = useAnnotationsStore((s) => s.notes);
  const addNote = useAnnotationsStore((s) => s.addNote);
  const removeNote = useAnnotationsStore((s) => s.removeNote);
  // Charts mounts fresh each time it opens, so it starts on the range the opener handed over.
  const [range, setRange] = useState<RangeID>(() => useUIStore.getState().chartsRange?.range ?? '7D');
  const [custom, setCustom] = useState<CustomRange>(() => useUIStore.getState().chartsRange?.custom ?? defaultCustom(Date.now()));
  const [pickedA, setMetricA] = useState('weight');
  const [pickedB, setMetricB] = useState<string | null>('n_net');
  const sel = useSelection();
  const metrics = METRICS.filter((m) => {
    const k = metricKey(m.id);
    return k === null || sel.isOn(k);
  });
  const nothingSelected = metrics.every((m) => metricKey(m.id) === null);
  const ids = metrics.map((m) => m.id);
  const metricA = ids.includes(pickedA) ? pickedA : (ids[0] ?? 'weight');
  const metricB = pickedB && ids.includes(pickedB) && pickedB !== metricA ? pickedB : null;

  const now = Date.now();
  const entries = profileEntries(allEntries, profile.id);
  const resolved = resolveRange(range, now, custom);
  const start = resolved.start;
  const end = resolved.end;
  const ctx = { labs: results, oura: ouraDays };
  const seriesA = buildSeries(metricA, entries, meals, profile.id, units, ctx);
  const seriesB = metricB ? buildSeries(metricB, entries, meals, profile.id, units, ctx) : null;
  const visibleA = inRange(seriesA.points, resolved);
  const visibleB = seriesB ? inRange(seriesB.points, resolved) : [];
  const chartStart = Number.isFinite(start) ? start : (seriesA.points[0]?.t ?? now - 86400000);
  const chartEnd = Math.min(end, Math.max(now, start));
  // A custom range that ends in the past compares against what was known by its last day.
  const upToEnd = (pts: typeof seriesA.points) => pts.filter((p) => p.t <= end);

  const notes = allNotes.filter((n) => n.profileID === profile.id).sort((x, y) => y.date.localeCompare(x.date));
  const allMarkers: ChartMarker[] = [
    ...meds
      .filter((m) => m.profileID === profile.id)
      .map((m) => ({
        id: m.id,
        t: localTime(m.startDate),
        label: m.name,
        detail: m.dose,
        tone: m.kind === 'medication' ? ('violet' as const) : ('mint' as const),
        kind: m.kind,
      })),
    ...conditions
      .filter((c) => c.profileID === profile.id)
      .map((c) => ({ id: c.id, t: localTime(c.diagnosedAt), label: c.name, detail: 'Diagnosed', tone: c.tone, kind: 'condition' as const })),
    ...examMarkers(entries),
    ...labMarkers(results, profile.id),
    ...notes.map((n) => ({ id: `note-${n.id}`, t: localTime(n.date), label: n.label, detail: 'Note', tone: 'amber' as const, kind: 'note' as const })),
  ].sort((a, b) => a.t - b.t);
  const markers = allMarkers.filter((m) => m.t >= startOfDay(chartStart).getTime() && m.t <= endOfDay(chartEnd).getTime());
  const isMed = (m: ChartMarker) => m.kind === 'medication' || m.kind === 'supplement' || m.kind === 'treatment' || m.kind === 'therapy';
  const medEvents = (markers.some(isMed) ? markers : allMarkers).filter(isMed).slice(-4).reverse();
  const isExam = (m: ChartMarker) => m.kind === 'exam' || m.kind === 'lab';
  const examEvents = allMarkers.filter(isExam).slice(-4).reverse();

  const dA = deltas(upToEnd(seriesA.points), visibleA);
  const dB = seriesB ? deltas(upToEnd(seriesB.points), visibleB) : null;
  const changes = perEntryChanges(visibleA);

  const insight = buildInsight(seriesA.metric.label, seriesA.unit, seriesA.digits, dA, seriesB?.metric.label, dB);

  return {
    metrics,
    nothingSelected,
    range,
    setRange,
    custom,
    setCustom,
    rangeLabel: resolved.label,
    metricA,
    metricB,
    setMetricA,
    setMetricB,
    seriesA,
    seriesB,
    visibleA,
    visibleB,
    chartStart,
    now: chartEnd,
    markers,
    medEvents,
    examEvents,
    notes,
    addNote: (date: string, label: string) => addNote(profile.id, date, label),
    removeNote,
    dA,
    dB,
    changes,
    insight,
    animateKey: `${range}-${range === 'Custom' ? `${custom.from}${custom.to}` : ''}-${metricA}-${metricB ?? ''}-${visibleA.length}`,
  };
}

function examMarkers(entries: LogEntry[]): ChartMarker[] {
  return entries
    .filter((e) => typeof e.values.exam_date === 'string' || Object.keys(e.values).some((k) => k.startsWith('gl_') || k.startsWith('cl_')))
    .map((e) => ({
      id: `exam-${e.id}`,
      t: localTime(examDateOf(e)),
      label: 'Eye exam',
      detail: typeof e.values.exam_kind === 'string' ? e.values.exam_kind : 'Rx updated',
      tone: 'amber' as const,
      kind: 'exam' as const,
    }));
}

function labMarkers(results: { id: string; profileID: string; panelID: Parameters<typeof panelByID>[0]; date: string }[], profileID: string): ChartMarker[] {
  const byDay = new Map<string, { t: number; panels: string[]; id: string }>();
  for (const r of results) {
    if (r.profileID !== profileID) continue;
    const day = r.date.slice(0, 10);
    const cur = byDay.get(day) ?? { t: localTime(day), panels: [], id: r.id };
    cur.panels.push(panelByID(r.panelID).short);
    byDay.set(day, cur);
  }
  return [...byDay.values()].map((d) => ({ id: `lab-${d.id}`, t: d.t, label: 'Lab draw', detail: d.panels.join(' · '), tone: 'rose' as const, kind: 'lab' as const }));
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
