import { StatCell, StatRow } from '@/components/stat-cell';
import type { IconName } from '@/components/icon-badge';
import { Palette } from '@/constants/theme';
import { latestEntryWith } from '@/features/log/store/log-store';
import type { FieldValue, LogEntry, SectionDef } from '@/features/log/types/log';
import { fieldByKey } from '@/features/log/utils/catalog';
import type { Units } from '@/features/profile/types/profile';
import { fmtHoursMinutes, fmtShort } from '@/lib/dates';
import { formatNumber, trimNumber, unitSpec } from '@/lib/units';

type Props = {
  section: SectionDef;
  values: Record<string, FieldValue>;
  entries: LogEntry[];
  profileID: string;
  units: Units;
};

const num = (v: FieldValue | undefined) => (typeof v === 'number' ? v : undefined);

/** The collapsed-card stat row: today's draft values with the previous reading under them. */
export function SectionSummary({ section, values, entries, profileID, units }: Props) {
  const tint = section.tint === 'mint' ? Palette.mint : Palette.lavender;
  return (
    <StatRow>
      {(section.summary ?? []).map((s) => {
        const cell = summaryCell(s.key, values, units);
        const prev = s.key === 'weight' ? latestEntryWith(entries, profileID, 'weight') : undefined;
        const prevValue = num(prev?.values.weight);
        const sub = prev && prevValue !== undefined ? `${trimNumber(unitSpec('weight', undefined, units).toDisplay(prevValue), 1)} · ${fmtShort(prev.measuredAt)}` : cell.sub;
        return <StatCell key={s.key} label={s.label} icon={s.icon as IconName} iconColor={tint} value={cell.value} unit={cell.unit} sub={sub} />;
      })}
    </StatRow>
  );
}

function summaryCell(key: string, values: Record<string, FieldValue>, units: Units): { value: string; unit?: string; sub?: string } {
  if (key === 'bp') {
    const sys = num(values.bp_sys);
    const dia = num(values.bp_dia);
    return { value: sys !== undefined && dia !== undefined ? `${sys}/${dia}` : '—', sub: 'mmHg' };
  }
  if (key === 'pressure_range') {
    const lo = num(values.pressure_min);
    const hi = num(values.pressure_max);
    return { value: lo !== undefined && hi !== undefined ? `${trimNumber(lo, 1)}–${trimNumber(hi, 1)}` : '—', sub: 'cmH₂O' };
  }
  if (key === 'fluids_total') {
    const parts = ['fluid_water', 'fluid_zero', 'fluid_coffee'].map((k) => num(values[k]) ?? 0);
    const total = num(values.fluid_total) ?? parts.reduce((a, b) => a + b, 0);
    const spec = unitSpec('fluid', undefined, units);
    return { value: total > 0 ? formatNumber(spec.toDisplay(total), spec.digits) : '—', unit: total > 0 ? spec.label : undefined };
  }
  if (key === 'pap_usage') {
    const h = num(values.pap_usage);
    return { value: h !== undefined ? fmtHoursMinutes(h) : '—', sub: 'last night' };
  }
  const field = fieldByKey(key);
  const v = values[key];
  if (!field || v === undefined) return { value: '—' };
  if (field.type === 'rating') return { value: `${v}/5` };
  if (typeof v === 'string') return { value: v };
  const spec = unitSpec(field.unitKind, field.unit, units, field.digits ?? 1);
  if (key === 'ahi') return { value: trimNumber(v, 1), sub: 'events/hr' };
  if (spec.label === '%') return { value: `${trimNumber(v, 1)}%` };
  return { value: formatNumber(spec.toDisplay(v), spec.digits), unit: spec.label || undefined };
}
