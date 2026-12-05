import { useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { IconBadge } from '@/components/icon-badge';
import { PillToggle } from '@/components/pill-toggle';
import type { LogEntry, Tier } from '@/features/log/types/log';
import { PAP_WINDOWS, papSummary, type PapKey, type PapWindow } from '@/features/log/utils/pap-summary';
import { cn } from '@/lib/cn';
import { fmtDate } from '@/lib/dates';
import { trimNumber } from '@/lib/units';

type Cell = { label: string; key?: PapKey; text?: string; digits?: number; unit?: string };

/** Sleep apnea & PAP summary over a 30, 90 or 365-day report window. */
export function PapSummaryCard({ entries, now }: { entries: LogEntry[]; now: number }) {
  const [win, setWin] = useState<PapWindow>('30');
  const [tier, setTier] = useState<Tier>('core');
  const s = papSummary(entries, win, now);
  const v = s.values;
  const f = (key: PapKey | undefined, digits = 1) => (key && v[key] !== undefined ? trimNumber(v[key] ?? 0, digits) : '—');
  const ahi = v.ahi;
  const ahiTone = ahi === undefined ? 'text-foreground' : ahi < 5 ? 'text-mint' : ahi < 15 ? 'text-amber' : 'text-rose';

  const core: Cell[] = [
    { label: 'Avg usage', key: 'pap_usage', unit: 'h' },
    { label: 'Nights ≥ 4 h', text: s.compliance !== undefined ? `${trimNumber(s.compliance * 100, 0)}%` : '—' },
    { label: 'Awakenings', key: 'awakenings', digits: 1, unit: '/night' },
    { label: 'Pressure min–max', text: v.pressure_min !== undefined ? `${f('pressure_min')}–${f('pressure_max')}` : '—', unit: 'cmH₂O' },
    { label: '95th pressure', key: 'pressure_p95', unit: 'cmH₂O' },
    { label: 'At wake-up', key: 'pressure_wake', unit: 'cmH₂O' },
  ];
  const expanded: Cell[] = [
    { label: 'Obstructive', key: 'oai', unit: '/hr' },
    { label: 'Central', key: 'cai', unit: '/hr' },
    { label: 'Mixed', key: 'mai', unit: '/hr' },
    { label: 'Hypopnea', key: 'hi', unit: '/hr' },
    { label: 'Leak avg', key: 'leak_avg', unit: 'L/min' },
    { label: 'Leak 95th', key: 'leak_p95', unit: 'L/min' },
    { label: 'SpO₂ avg', key: 'spo2_avg', unit: '%' },
    { label: 'SpO₂ nadir', text: s.spo2Nadir !== undefined ? trimNumber(s.spo2Nadir, 0) : '—', unit: '%' },
    { label: 'Below 90%', key: 'spo2_below90', unit: 'min' },
  ];
  const cells = tier === 'core' ? core : [...core, ...expanded];
  const rows: Cell[][] = [];
  for (let i = 0; i < cells.length; i += 3) rows.push(cells.slice(i, i + 3));

  return (
    <Card compact className="gap-2.5 px-3">
      <View className="flex-row items-center gap-2.5">
        <IconBadge icon="weather-night" tint="indigo" />
        <View className="flex-1 gap-0.5">
          <Text className="text-sm font-semibold text-foreground">Sleep apnea & PAP summary</Text>
          <Text className="text-xs text-muted" numberOfLines={1}>
            {s.source === 'report' ? `From your ${win}-day report · ${fmtDate(s.reportDate ?? now)}` : `${s.nights} nights logged in ${win} days`}
          </Text>
        </View>
        <PillToggle values={['core', 'expanded'] as const} labels={['Core', 'Expanded']} value={tier} onChange={setTier} />
      </View>
      <PillToggle values={PAP_WINDOWS} labels={['30 days', '90 days', '365 days']} value={win} onChange={setWin} fill size="md" />
      <View className="flex-row items-end gap-2 rounded-xl bg-inset px-3 py-2">
        <View className="flex-1">
          <Text className="text-xs text-muted">Average AHI</Text>
          <Text className={cn('text-2xl font-bold', ahiTone)}>
            {f('ahi')} <Text className="text-xs font-normal text-muted">events/hr</Text>
          </Text>
        </View>
        <Text className="text-xs text-dim">{ahi === undefined ? 'No PAP data in this window' : ahi < 5 ? 'Under 5 · well controlled range' : 'Worth reviewing with your sleep clinic'}</Text>
      </View>
      <View className="gap-2">
        {rows.map((row) => (
          <View key={row[0].label} className="flex-row gap-2">
            {row.map((c) => (
              <View key={c.label} className="flex-1 gap-0.5 rounded-xl bg-inset px-2.5 py-1.5">
                <Text className="text-xs text-muted" numberOfLines={1}>
                  {c.label}
                </Text>
                <Text className="text-sm font-semibold text-foreground" numberOfLines={1}>
                  {c.text ?? f(c.key, c.digits ?? 1)}
                  {c.unit ? <Text className="text-xs font-normal text-dim"> {c.unit}</Text> : null}
                </Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </Card>
  );
}
