import { StatCell, StatRow } from '@/components/stat-cell';
import type { IconName } from '@/components/icon-badge';
import { Palette } from '@/constants/theme';
import { latestEntryWith } from '@/features/log/store/log-store';
import type { FieldValue, LogEntry, SectionDef } from '@/features/log/types/log';
import { fieldByKey } from '@/features/log/utils/catalog';
import { type DayTotals, FLUIDS_KEY } from '@/features/log/utils/day-totals';
import type { Units } from '@/features/profile/types/profile';
import { fmtHoursMinutes, fmtShort } from '@/lib/dates';
import { formatNumber, trimNumber, unitSpec } from '@/lib/units';

type Props = {
  section: SectionDef;
  totals: DayTotals;
  entries: LogEntry[];
  profileID: string;
  units: Units;
};

const num = (v: FieldValue | undefined) => (typeof v === 'number' ? v : undefined);

/** The collapsed-card stat row: the day's running totals (saved plus draft), with unsaved amounts marked under them. */
export function SectionSummary({ section, totals, entries, profileID, units }: Props) {
  const values = totals.combined;
  const tint = section.tint === 'mint' ? Palette.mint : Palette.lavender;
  return (
    <StatRow>
      {(section.summary ?? []).map((s) => {
        const cell = summaryCell(s.key, values, units);
        const prev = s.key === 'weight' ? latestEntryWith(entries, profileID, 'weight') : undefined;
        const prevValue = num(prev?.values.weight);
        const pending = unsavedText(s.key, totals.unsaved[s.key], units);
        const prevText = prev && prevValue !== undefined ? `${trimNumber(unitSpec('weight', undefined, units).toDisplay(prevValue), 1)} · ${fmtShort(prev.measuredAt)}` : undefined;
        return <StatCell key={s.key} label={s.label} icon={s.icon as IconName} iconColor={tint} value={cell.value} unit={cell.unit} sub={pending ?? prevText ?? cell.sub} />;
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
  if (key === FLUIDS_KEY) {
    const total = num(values[FLUIDS_KEY]) ?? 0;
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

function unsavedText(key: string, amount: number | undefined, units: Units): string | undefined {
  if (amount === undefined) return undefined;
  const field = key === FLUIDS_KEY ? undefined : fieldByKey(key);
  const spec = key === FLUIDS_KEY ? unitSpec('fluid', undefined, units) : unitSpec(field?.unitKind, field?.unit, units, field?.digits ?? 1);
  const unit = spec.label ? ` ${spec.label}` : '';
  return `+${formatNumber(spec.toDisplay(amount), spec.digits)}${unit} unsaved`;
}
