import { PrintPalette as C } from '@/constants/theme';
import type { ReportInput } from '@/features/export/types/export';
import { scheduledSlots, tallyDoses, tallyLine } from '@/features/doses/utils/cycle';
import type { Med } from '@/features/labs/types/labs';
import { isActiveCondition, isActiveMed } from '@/features/labs/hooks/use-labs-screen';
import { markersFor, panelResults } from '@/features/labs/store/labs-store';
import { fmtRange, fmtValue, readMarker } from '@/features/labs/utils/lab-display';
import { PANELS } from '@/features/labs/utils/lab-catalog';
import type { FieldDef, LogEntry, SectionID } from '@/features/log/types/log';
import { SECTIONS } from '@/features/log/utils/catalog';
import { entryFluid } from '@/features/log/utils/day-totals';
import { netCarbs, sumNutrients } from '@/features/nutrition/store/nutrition-store';
import type { Meal } from '@/features/nutrition/types/nutrition';
import { kindDef, waterPortion } from '@/features/nutrition/utils/drinks';
import { dayKey, fmtDate, fmtHoursMinutes, fmtTime, localTime } from '@/lib/dates';
import { csvCell } from '@/lib/csv';
import { trimNumber, unitSpec } from '@/lib/units';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function inWindow<T>(items: T[], at: (t: T) => string, start: Date, end: Date): T[] {
  const a = start.getTime();
  const b = end.getTime();
  return items.filter((x) => {
    const t = new Date(at(x)).getTime();
    return t >= a && t <= b;
  });
}

export function sliceInput(input: ReportInput) {
  const pid = input.profile.id;
  const entries = inWindow(
    input.entries.filter((e) => e.profileID === pid),
    (e) => e.measuredAt,
    input.start,
    input.end,
  ).sort((x, y) => x.measuredAt.localeCompare(y.measuredAt));
  const meals = inWindow(
    input.meals.filter((m) => m.profileID === pid),
    (m) => m.eatenAt,
    input.start,
    input.end,
  ).sort((x, y) => x.eatenAt.localeCompare(y.eatenAt));
  return { entries, meals };
}

/** Chart notes for the profile whose calendar day falls in the range. Dates are local YYYY-MM-DD, compared as strings. */
export function notesInRange(input: ReportInput) {
  const a = dayKey(input.start);
  const b = dayKey(input.end);
  return (input.notes ?? []).filter((n) => n.profileID === input.profile.id && n.date >= a && n.date <= b).sort((x, y) => x.date.localeCompare(y.date));
}

/** Free-text mind fields only print when the journal-text switch is on. */
const PRIVATE_TEXT = new Set(['mh_notes']);

export const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : undefined);

export function numbersFor(entries: LogEntry[], key: string): number[] {
  return entries.map((e) => e.values[key]).filter((v): v is number => typeof v === 'number');
}

interface FieldRow {
  label: string;
  unit: string;
  first: string;
  latest: string;
  change: string;
  range: string;
  n: number;
}

function fieldRows(fields: FieldDef[], entries: LogEntry[], input: ReportInput): FieldRow[] {
  const rows: FieldRow[] = [];
  for (const f of fields) {
    if (f.type === 'text' || f.type === 'select') {
      const last = [...entries].reverse().find((e) => typeof e.values[f.key] === 'string');
      if (!last) continue;
      rows.push({ label: f.label, unit: '', first: '', latest: String(last.values[f.key]), change: '', range: fmtDate(last.measuredAt), n: 1 });
      continue;
    }
    const spec = unitSpec(f.unitKind, f.unit, input.profile.units, f.digits ?? 1);
    const vals = numbersFor(entries, f.key).map(spec.toDisplay);
    if (vals.length === 0) continue;
    const first = vals[0];
    const latest = vals[vals.length - 1];
    const d = latest - first;
    rows.push({
      label: f.label,
      unit: spec.label,
      first: trimNumber(first, spec.digits),
      latest: trimNumber(latest, spec.digits),
      change: vals.length > 1 ? `${d > 0 ? '+' : ''}${trimNumber(d, spec.digits)}` : '—',
      range: `${trimNumber(Math.min(...vals), spec.digits)}–${trimNumber(Math.max(...vals), spec.digits)}`,
      n: vals.length,
    });
  }
  return rows;
}

function sectionFields(ids: SectionID[]): FieldDef[] {
  return SECTIONS.filter((s) => ids.includes(s.id)).flatMap((s) => s.fields);
}

function fieldTable(title: string, rows: FieldRow[]): string {
  if (rows.length === 0) return `<h3>${esc(title)}</h3><p class="muted">No entries in this period.</p>`;
  const body = rows
    .map((r) => `<tr><td>${esc(r.label)}</td><td class="nw">${esc(r.first)}</td><td><b>${esc(r.latest)}</b></td><td class="nw">${esc(r.change)}</td><td class="nw">${esc(r.range)}</td><td class="nw">${esc(r.unit)}</td><td class="nw">${r.n}</td></tr>`)
    .join('');
  return `<h3>${esc(title)}</h3><table><thead><tr><th>Metric</th><th>First</th><th>Latest</th><th>Change</th><th>Min–max</th><th>Unit</th><th>n</th></tr></thead><tbody>${body}</tbody></table>`;
}

function dailyNutrition(meals: Meal[]) {
  const byDay = new Map<string, Meal[]>();
  for (const m of meals) byDay.set(dayKey(m.eatenAt), [...(byDay.get(dayKey(m.eatenAt)) ?? []), m]);
  return [...byDay.entries()].map(([day, ms]) => ({ day, n: sumNutrients(ms), count: ms.length }));
}

const CSS = `
body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:${C.text};font-size:11px;line-height:1.4;margin:28px}
h1{font-size:22px;margin:0;color:${C.heading}}
h2{font-size:15px;color:${C.accent};border-bottom:2px solid ${C.rule};padding-bottom:4px;margin-top:22px;clear:both;page-break-after:avoid;break-after:avoid}
h3{font-size:12px;margin:12px 0 4px;clear:both;page-break-after:avoid;break-after:avoid}
section{display:block;clear:both}
table{width:100%;border-collapse:collapse;margin-bottom:6px;clear:both}thead{display:table-header-group}
tr{page-break-inside:avoid;break-inside:avoid}
th{text-align:left;background:${C.head};font-weight:600;color:${C.headText};white-space:nowrap}
th,td{padding:4px 6px;border-bottom:1px solid ${C.line};vertical-align:top}td{overflow-wrap:break-word;word-break:normal}
.nw{white-space:nowrap}.muted{color:${C.muted}}.pill{display:inline-block;padding:1px 6px;border-radius:8px;font-size:10px;font-weight:600;white-space:nowrap}
.Normal{background:${C.okBg};color:${C.ok}}.High,.Low{background:${C.badBg};color:${C.bad}}
.kpis{display:block;clear:both;margin-bottom:6px}
.kpi{display:inline-block;vertical-align:top;box-sizing:border-box;width:31%;min-width:110px;margin:0 8px 8px 0;background:${C.tile};border-radius:8px;padding:8px 8px 9px;page-break-inside:avoid;break-inside:avoid}
.kpi span{display:block;line-height:1.5;padding-bottom:1px;white-space:nowrap}
.kpi b{display:block;font-size:15px;line-height:1.35;color:${C.heading}}.disclaimer{margin-top:24px;padding:10px;background:${C.noteBg};border-radius:8px;color:${C.note}}
`;

const kpi = (label: string, value: string) => `<div class="kpi"><span class="muted">${esc(label)}</span><b>${esc(value)}</b></div>`;

/** Mind fields for the profile: the built-in ones plus custom metrics filed under the mind section. */
function mindFields(input: ReportInput): FieldDef[] {
  const custom = (input.customFields ?? [])
    .filter((c) => c.profileID === input.profile.id && c.section === 'mind')
    .map((c): FieldDef => ({ key: c.id, label: c.label, type: c.type ?? 'number', tier: c.tier ?? 'core', unit: c.unit, group: c.group }));
  return [...sectionFields(['mind']), ...custom];
}

const HYDRATION_KEYS = ['fluid_total', 'fluid_water', 'fluid_zero', 'fluid_coffee', 'sodium', 'potassium', 'magnesium', 'calcium', 'urine_color', 'hydration_notes'];

export interface HydrationDay {
  day: string;
  fluids?: number;
  sodium?: number;
  potassium?: number;
  magnesium?: number;
  calcium?: number;
  nak?: number;
  urine?: number;
}

const sumOf = (entries: LogEntry[], key: string): number | undefined => {
  const v = numbersFor(entries, key);
  return v.length ? v.reduce((a, b) => a + b, 0) : undefined;
};

/** Hydration added up per calendar day: each entry's fluids (its total, or the sum of its parts), summed electrolytes, the day's Na:K and its latest urine color. Only days with a hydration value are returned. */
export function dailyHydration(entries: LogEntry[]): HydrationDay[] {
  const byDay = new Map<string, LogEntry[]>();
  for (const e of entries) {
    if (!HYDRATION_KEYS.some((k) => e.values[k] !== undefined && e.values[k] !== '')) continue;
    byDay.set(dayKey(e.measuredAt), [...(byDay.get(dayKey(e.measuredAt)) ?? []), e]);
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, es]) => {
      const fluidVals = es.map((e) => entryFluid(e.values)).filter((v): v is number => v !== undefined);
      const sodium = sumOf(es, 'sodium');
      const potassium = sumOf(es, 'potassium');
      const urines = numbersFor(es, 'urine_color');
      return {
        day,
        fluids: fluidVals.length ? fluidVals.reduce((a, b) => a + b, 0) : undefined,
        sodium,
        potassium,
        magnesium: sumOf(es, 'magnesium'),
        calcium: sumOf(es, 'calcium'),
        nak: sodium !== undefined && potassium !== undefined && sodium > 0 && potassium > 0 ? sodium / potassium : undefined,
        urine: urines.length ? urines[urines.length - 1] : undefined,
      };
    });
}

/** Average of one daily value over the days that logged it. */
export function hydrationAvg(days: HydrationDay[], pick: (d: HydrationDay) => number | undefined): { value?: number; n: number } {
  const v = days.map(pick).filter((x): x is number => x !== undefined);
  return { value: avg(v), n: v.length };
}

function hydrationCustom(input: ReportInput): FieldDef[] {
  return (input.customFields ?? [])
    .filter((c) => c.profileID === input.profile.id && c.section === 'hydration')
    .map((c): FieldDef => ({ key: c.id, label: c.label, type: c.type ?? 'number', tier: c.tier ?? 'core', unit: c.unit, group: c.group }));
}

function hydrationSection(input: ReportInput, entries: LogEntry[]): string {
  const u = input.profile.units;
  const fl = unitSpec('fluid', undefined, u);
  const days = dailyHydration(entries);
  const custom = hydrationCustom(input);
  const textKeys = ['hydration_notes', ...custom.filter((c) => c.type === 'text').map((c) => c.key)];
  const notes = entries.flatMap((e) =>
    textKeys
      .filter((k) => typeof e.values[k] === 'string' && String(e.values[k]).trim() !== '')
      .map((k) => ({ at: e.measuredAt, label: k === 'hydration_notes' ? 'Note' : (custom.find((c) => c.key === k)?.label ?? 'Note'), text: String(e.values[k]) })),
  );
  const customNumbers = custom.filter((c) => c.type !== 'text');
  const customRows = fieldRows(customNumbers, entries, input).filter((r) => r.n > 0);
  const out: string[] = ['<h2>Hydration &amp; electrolytes</h2>'];
  if (days.length === 0 && customRows.length === 0 && notes.length === 0) {
    out.push('<p class="muted">No hydration entries in this period.</p>');
    return out.join('');
  }
  const mg = (v: number | undefined) => (v === undefined ? '—' : `${trimNumber(v, 0)} mg`);
  if (days.length > 0) {
    const f = hydrationAvg(days, (d) => d.fluids);
    const na = hydrationAvg(days, (d) => d.sodium);
    const k = hydrationAvg(days, (d) => d.potassium);
    const r = hydrationAvg(days, (d) => d.nak);
    out.push(
      `<div class="kpis">${kpi('Avg fluids / day', f.value === undefined ? '—' : `${trimNumber(fl.toDisplay(f.value), fl.digits)} ${fl.label}`)}${kpi('Avg sodium / day', mg(na.value))}${kpi('Avg potassium / day', mg(k.value))}${kpi('Avg Na:K', r.value === undefined ? '—' : trimNumber(r.value, 2))}${kpi('Days logged', String(days.length))}</div>`,
    );
    out.push(`<p class="muted">Averages count only days with that value logged (fluids: ${plural(f.n, 'day')}, sodium: ${plural(na.n, 'day')}, potassium: ${plural(k.n, 'day')}). Na:K is sodium divided by potassium by weight.</p>`);
    const rows = days
      .map(
        (d) =>
          `<tr><td>${esc(fmtDate(d.day))}</td><td>${d.fluids === undefined ? '—' : `${trimNumber(fl.toDisplay(d.fluids), fl.digits)} ${fl.label}`}</td><td>${mg(d.sodium)}</td><td>${mg(d.potassium)}</td><td>${mg(d.magnesium)}</td><td>${mg(d.calcium)}</td><td>${d.nak === undefined ? '—' : trimNumber(d.nak, 2)}</td><td>${d.urine === undefined ? '—' : trimNumber(d.urine, 0)}</td></tr>`,
      )
      .join('');
    out.push(`<h3>Daily totals</h3><table><thead><tr><th>Date</th><th>Fluids</th><th>Na</th><th>K</th><th>Mg</th><th>Ca</th><th>Na:K</th><th>Urine color</th></tr></thead><tbody>${rows}</tbody></table>`);
  }
  if (customRows.length > 0) out.push(fieldTable('Custom hydration metrics', customRows));
  if (notes.length > 0) {
    out.push(`<h3>Notes</h3><table><thead><tr><th>Date</th><th>Metric</th><th>Note</th></tr></thead><tbody>${notes.map((x) => `<tr><td>${esc(fmtDate(x.at))} ${esc(fmtTime(x.at))}</td><td>${esc(x.label)}</td><td>${esc(x.text)}</td></tr>`).join('')}</tbody></table>`);
  }
  return out.join('');
}

const isPrivateText = (f: FieldDef) => f.type === 'text' || PRIVATE_TEXT.has(f.key);

/** "Yes on 2 of 9 logged days": days are local calendar days with the toggle answered. */
function yesDays(entries: LogEntry[], key: string): { yes: number; logged: number } {
  const byDay = new Map<string, boolean>();
  for (const e of entries) {
    const v = e.values[key];
    if (typeof v !== 'number') continue;
    const d = dayKey(e.measuredAt);
    byDay.set(d, (byDay.get(d) ?? false) || v === 1);
  }
  return { yes: [...byDay.values()].filter(Boolean).length, logged: byDay.size };
}

const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

function tally(items: string[]): [string, number][] {
  const m = new Map<string, number>();
  for (const i of items) m.set(i, (m.get(i) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export function journalInRange(input: ReportInput) {
  const a = dayKey(input.start);
  const b = dayKey(input.end);
  return (input.mind?.journal ?? []).filter((j) => j.profileID === input.profile.id && j.date >= a && j.date <= b).sort((x, y) => x.date.localeCompare(y.date));
}

function mentalSection(input: ReportInput, entries: LogEntry[]): string {
  const { profile } = input;
  const out: string[] = [];
  const fields = mindFields(input);
  const mean = (key: string) => avg(numbersFor(entries, key));
  const show = (v: number | undefined) => (v !== undefined ? trimNumber(v, 1) : '—');
  const ep = yesDays(entries, 'mh_episode');
  out.push('<h2>Mental health &amp; behavior</h2>');
  out.push('<p class="muted">Self-rated, 1 low to 5 high. Personal ratings, not a clinical scale or a diagnosis.</p>');
  out.push(
    `<div class="kpis">${kpi('Avg mood', show(mean('mh_mood')))}${kpi('Avg anxiety', show(mean('mh_anxiety')))}${kpi('Avg focus', show(mean('mh_focus')))}${kpi('Panic or episode', ep.logged ? `Yes on ${ep.yes} of ${ep.logged} logged days` : '—')}</div>`,
  );

  const numeric = fields.filter((f) => f.type === 'rating' || f.type === 'number');
  const rows = fieldRows(numeric, entries, input).map(
    (r) => `<tr><td>${esc(r.label)}</td><td class="nw">${esc(r.first)}</td><td><b>${esc(r.latest)}</b></td><td class="nw">${esc(r.change)}</td><td class="nw">${esc(r.range)}</td><td class="nw">${esc(r.unit)}</td><td class="nw">${r.n}</td></tr>`,
  );
  for (const f of fields.filter((x) => x.type === 'toggle')) {
    const d = yesDays(entries, f.key);
    if (d.logged === 0) continue;
    rows.push(`<tr><td>${esc(f.label)}</td><td colspan="5">Yes on ${d.yes} of ${d.logged} logged days</td><td>${d.logged}</td></tr>`);
  }
  out.push(
    rows.length
      ? `<h3>Ratings &amp; check-ins</h3><table><thead><tr><th>Metric</th><th>First</th><th>Latest</th><th>Change</th><th>Min–max</th><th>Unit</th><th>n</th></tr></thead><tbody>${rows.join('')}</tbody></table>`
      : '<h3>Ratings &amp; check-ins</h3><p class="muted">No check-ins in this period.</p>',
  );

  const tags = (input.mind?.tags ?? []).filter((t) => t.profileID === profile.id);
  if (tags.length) out.push(`<h3>Condition tags</h3><p class="muted">Labels the person chose for themselves. Not diagnoses.</p><p>${tags.map((t) => esc(t.label)).join(' · ')}</p>`);

  const journal = journalInRange(input);
  if (journal.length) {
    const slots = tally(journal.map((j) => j.slot));
    const jtags = tally(journal.flatMap((j) => j.tags));
    out.push(
      `<h3>Journal summary</h3><p>${journal.length} ${journal.length === 1 ? 'entry' : 'entries'} on ${plural(new Set(journal.map((j) => j.date)).size, 'day')}.</p><table><thead><tr><th>Time of day</th><th>Entries</th></tr></thead><tbody>${slots.map(([k, n]) => `<tr><td>${esc(k)}</td><td>${n}</td></tr>`).join('')}</tbody></table>${
        jtags.length ? `<table><thead><tr><th>Tag</th><th>Entries</th></tr></thead><tbody>${jtags.map(([k, n]) => `<tr><td>${esc(k)}</td><td>${n}</td></tr>`).join('')}</tbody></table>` : ''
      }`,
    );
  }

  const meds = input.labs.meds.filter((m) => m.profileID === profile.id && (m.category === 'mental' || m.kind === 'therapy'));
  if (meds.length) {
    const notes = meds.some((m) => m.adherence);
    out.push(
      `<h3>Mental health medications &amp; therapy</h3><table><thead><tr><th>Name</th><th>Type</th><th>Dose / session</th><th>Frequency</th><th>Prescriber / therapist</th><th>Started</th><th>Status</th>${notes ? '<th>Adherence notes</th>' : ''}</tr></thead><tbody>${meds
        .map(
          (m) =>
            `<tr><td><b>${esc(m.name)}</b></td><td>${esc(m.kind.charAt(0).toUpperCase() + m.kind.slice(1))}</td><td>${esc(m.dose)}</td><td>${esc(m.frequency)}</td><td>${esc(m.prescriber ?? '')}</td><td>${fmtDate(m.startDate)}</td><td>${isActiveMed(m) ? 'Active' : `Stopped ${m.stopDate ? fmtDate(m.stopDate) : ''}`}</td>${notes ? `<td>${esc(m.adherence ?? '')}</td>` : ''}</tr>`,
        )
        .join('')}</tbody></table>`,
    );
  }

  const topics = input.labs.topics.filter((t) => t.profileID === profile.id);
  const prepNote = input.prep?.prepNotes[profile.id]?.trim() ?? '';
  if (topics.length || prepNote) {
    out.push('<h3>Before the Visit</h3>');
    if (topics.length)
      out.push(`<table><thead><tr><th>Topic</th><th>Status</th></tr></thead><tbody>${topics.map((t) => `<tr><td>${esc(t.text)}</td><td>${input.prep?.checkedTopics[t.id] ? 'Raised' : 'To raise'}</td></tr>`).join('')}</tbody></table>`);
    if (prepNote) out.push(`<p><b>Notes:</b> ${esc(prepNote)}</p>`);
  }

  const textFields = fields.filter(isPrivateText);
  const noted = entries.flatMap((e) =>
    textFields
      .filter((f) => typeof e.values[f.key] === 'string' && String(e.values[f.key]).trim() !== '')
      .map((f) => ({ date: dayKey(e.measuredAt), slot: 'Log note', tags: f.label, text: String(e.values[f.key]) })),
  );
  const written = noted.length + journal.length;
  if (!input.includeJournalText) {
    if (written > 0) out.push(`<p class="muted">${written} written ${written === 1 ? 'entry' : 'entries'} in this period, kept private (journal text is off).</p>`);
    return out.join('');
  }
  const lines = [...noted, ...journal.map((j) => ({ date: j.date, slot: j.slot, tags: j.tags.join(', '), text: j.text }))].sort((x, y) => x.date.localeCompare(y.date));
  out.push(
    lines.length
      ? `<h3>Journal &amp; notes</h3><table><thead><tr><th>Date</th><th>Time of day</th><th>Tags</th><th>Entry</th></tr></thead><tbody>${lines.map((l) => `<tr><td class="nw">${fmtDate(localTime(l.date))}</td><td>${esc(l.slot)}</td><td>${esc(l.tags)}</td><td>${esc(l.text)}</td></tr>`).join('')}</tbody></table>`
      : '<h3>Journal &amp; notes</h3><p class="muted">No written entries in this period.</p>',
  );
  return out.join('');
}

/** Each h2 block goes in its own section, so a long table above can't run into the next section's heading when printed. */
const wrapSections = (html: string) =>
  html
    .split(/(?=<h2)/)
    .map((chunk) => `<section>${chunk}</section>`)
    .join('');

export function buildReportHTML(input: ReportInput): string {
  const { entries, meals } = sliceInput(input);
  const { profile, sections } = input;
  const u = profile.units;
  const parts: string[] = [];
  parts.push(
    `<h1>${esc(input.appName ?? 'Vital Baselines')} · Health report</h1><p class="muted">Personal records only. Not a diagnosis or medical advice.</p><p class="muted">${esc(profile.name)} · <span class="nw">${fmtDate(input.start)} – ${fmtDate(input.end)}</span> · <span class="nw">${plural(entries.length, 'log entry', 'log entries')}</span> · <span class="nw">${plural(meals.length, 'meal')}</span> · <span class="nw">Generated ${fmtDate(new Date())} ${fmtTime(new Date())}</span></p>`,
  );

  if (sections.body) {
    const w = unitSpec('weight', undefined, u, 1);
    const weights = numbersFor(entries, 'weight').map(w.toDisplay);
    const bf = numbersFor(entries, 'body_fat');
    parts.push('<h2>Body deltas &amp; composition</h2>');
    parts.push(
      `<div class="kpis">${kpi('Latest weight', weights.length ? `${trimNumber(weights[weights.length - 1], 1)} ${w.label}` : '—')}${kpi(
        'Change in period',
        weights.length > 1 ? `${trimNumber(weights[weights.length - 1] - weights[0], 1)} ${w.label}` : '—',
      )}${kpi('Latest body fat', bf.length ? `${trimNumber(bf[bf.length - 1], 1)}%` : '—')}</div>`,
    );
    parts.push(fieldTable('Vitals', fieldRows(sectionFields(['vitals']), entries, input)));
    parts.push(fieldTable('Body composition & tailor measurements', fieldRows(sectionFields(['body']), entries, input)));
    parts.push(fieldTable('Edema & swelling', fieldRows(sectionFields(['edema']), entries, input)));
    parts.push(fieldTable('Energy & symptoms (1–5)', fieldRows(sectionFields(['energy']), entries, input)));
    parts.push(fieldTable('Training', fieldRows(sectionFields(['training']), entries, input)));
  }

  if (sections.hydration) parts.push(hydrationSection(input, entries));

  if (sections.mental) parts.push(mentalSection(input, entries));

  if (sections.sleep) {
    const sleep = entries.map((e) => e.sleepHours).filter((v): v is number => typeof v === 'number');
    const ahi = avg(numbersFor(entries, 'ahi'));
    parts.push('<h2>Sleep &amp; apnea</h2>');
    parts.push(
      `<div class="kpis">${kpi('Avg sleep', sleep.length ? fmtHoursMinutes(avg(sleep) ?? 0) : '—')}${kpi('Avg AHI', ahi !== undefined ? trimNumber(ahi, 1) : '—')}${kpi(
        'Avg PAP usage',
        numbersFor(entries, 'pap_usage').length ? `${trimNumber(avg(numbersFor(entries, 'pap_usage')) ?? 0, 1)} h` : '—',
      )}</div>`,
    );
    parts.push(fieldTable('Wearable & sleep', fieldRows(sectionFields(['wearable']), entries, input)));
    parts.push(fieldTable('Sleep apnea / PAP telemetry', fieldRows(sectionFields(['apnea']), entries, input)));
  }

  if (sections.fasting) {
    const fasts = entries.map((e) => e.fastingHours).filter((v): v is number => typeof v === 'number');
    const days = dailyNutrition(meals);
    const avgOf = (pick: (n: (typeof days)[number]['n']) => number) => avg(days.map((d) => pick(d.n))) ?? 0;
    parts.push('<h2>Fasting &amp; macros</h2>');
    parts.push(
      `<div class="kpis">${kpi('Avg fasting window', fasts.length ? fmtHoursMinutes(avg(fasts) ?? 0) : '—')}${kpi('Avg calories / day', days.length ? trimNumber(avgOf((n) => n.calories), 0) : '—')}${kpi(
        'Avg protein / day',
        days.length ? `${trimNumber(avgOf((n) => n.protein), 0)} g` : '—',
      )}${kpi('Avg net carbs / day', days.length ? `${trimNumber(avgOf((n) => netCarbs(n)), 0)} g` : '—')}</div>`,
    );
    const rows = days
      .map(
        (d) =>
          `<tr><td>${fmtDate(d.day)}</td><td>${d.count}</td><td>${trimNumber(d.n.calories, 0)}</td><td>${trimNumber(d.n.protein, 0)}</td><td>${trimNumber(d.n.carbs, 0)}</td><td>${trimNumber(netCarbs(d.n), 0)}</td><td>${trimNumber(d.n.fiberSoluble, 0)} / ${trimNumber(d.n.fiberInsoluble, 0)}</td><td>${trimNumber(d.n.fat, 0)}</td></tr>`,
      )
      .join('');
    parts.push(
      days.length
        ? `<h3>Daily nutrition</h3><table><thead><tr><th>Day</th><th>Meals</th><th>Calories</th><th>Protein g</th><th>Carbs g</th><th>Net carbs g</th><th>Fiber sol/insol g</th><th>Fat g</th></tr></thead><tbody>${rows}</tbody></table>`
        : '<p class="muted">No meals in this period.</p>',
    );
  }

  if (sections.meds) {
    const meds = input.labs.meds.filter((m) => m.profileID === profile.id);
    const conds = input.labs.conditions.filter((c) => c.profileID === profile.id);
    parts.push('<h2>Medications, supplements &amp; conditions</h2>');
    parts.push(
      meds.length
        ? `<table><thead><tr><th>Name</th><th>Type</th><th>For</th><th>Dose</th><th>Frequency</th><th>Timing</th><th>Started</th><th>Status</th></tr></thead><tbody>${meds
            .map(
              (m) =>
                `<tr><td><b>${esc(m.name)}</b></td><td>${esc(m.kind)}</td><td>${esc(m.purpose)}</td><td>${esc(m.dose)}</td><td>${esc(m.frequency)}</td><td>${esc(m.timing)}</td><td>${fmtDate(m.startDate)}</td><td>${isActiveMed(m) ? 'Active' : `Stopped ${m.stopDate ? fmtDate(m.stopDate) : ''}`}</td></tr>`,
            )
            .join('')}</tbody></table>`
        : '<p class="muted">None recorded.</p>',
    );
    const tallies = doseTallies(input, meds);
    if (tallies.length)
      parts.push(
        `<h3>Dose marks in this period</h3><p class="muted">Counted from the dots marked in the app; days outside each item's start and stop dates are not counted.</p><table><thead><tr><th>Name</th><th>Daily slots</th><th>Marks</th></tr></thead><tbody>${tallies
          .map((t) => `<tr><td><b>${esc(t.med.name)}</b></td><td>${esc(scheduledSlots(t.med).join(', '))}</td><td>${esc(t.line)}</td></tr>`)
          .join('')}</tbody></table>`,
      );
    if (conds.length)
      parts.push(
        `<h3>Conditions</h3><table><thead><tr><th>Condition</th><th>Diagnosed</th><th>Status</th></tr></thead><tbody>${conds
          .map((c) => `<tr><td>${esc(c.name)}</td><td>${fmtDate(c.diagnosedAt)}</td><td>${isActiveCondition(c) ? 'Active' : `Resolved ${fmtDate(c.resolvedAt ?? '')}`}</td></tr>`)
          .join('')}</tbody></table>`,
      );
  }

  if (sections.vision) {
    parts.push('<h2>Vision &amp; eye health</h2>');
    const visionFields = sectionFields(['vision']);
    const allMine = input.entries.filter((e) => e.profileID === profile.id).sort((x, y) => x.measuredAt.localeCompare(y.measuredAt));
    const textRows = fieldRows(
      visionFields.filter((f) => f.type !== 'number' && f.type !== 'rating'),
      allMine,
      input,
    );
    parts.push(fieldTable('Prescription & acuity (latest on file)', textRows));
    parts.push(fieldTable('Eye pressure, strain & screen time', fieldRows(visionFields.filter((f) => f.type === 'number' || f.type === 'rating'), entries, input)));
  }

  if (sections.labs) {
    parts.push('<h2>Labs &amp; health markers</h2>');
    parts.push(
      '<p class="muted">Results, flags and reference ranges are copied as printed on the report. Any comparison with a range is calculated by this app and is not a diagnosis.</p>',
    );
    for (const panel of PANELS) {
      const res = panelResults(input.labs.results, profile.id, panel.id);
      if (res.length === 0) continue;
      const markers = markersFor(panel.id, input.labs.customMarkers, profile.id);
      const latest = res[0];
      const rows = markers
        .map((mk) => readMarker(mk, latest, res[1], input.labs.ranges[profile.id], u))
        .filter((r) => r.value !== undefined || r.textValue !== undefined)
        .map((r) => {
          const printed = r.value !== undefined ? `${fmtValue(r.value, r.spec)} ${esc(r.spec.label)}`.trim() : esc(r.textValue ?? '');
          const flag = r.printedFlag ? esc(r.printedFlag) : '—';
          const status = r.status ?? '—';
          const vs = r.value !== undefined ? esc(r.vsRange) : '—';
          return `<tr><td>${esc(r.marker.label)}</td><td class="nw"><b>${printed}</b></td><td class="nw">${r.prior !== undefined ? fmtValue(r.prior, r.spec) : '—'}</td><td class="nw">${esc(fmtRange(r.range, r.spec))}</td><td class="nw">${flag}</td><td class="nw"><span class="pill ${r.status ?? ''}">${status}</span></td><td class="nw">${vs}</td></tr>`;
        })
        .join('');
      const meta = [
        latest.labName ? `Testing facility / laboratory: ${esc(latest.labName)}` : '',
        latest.orderingClinician ? `Ordering clinician / provider: ${esc(latest.orderingClinician)}` : '',
        latest.collectedAt ? `Collected date &amp; time: ${esc(latest.collectedAt)}` : '',
      ].filter(Boolean);
      parts.push(
        `<h3>${esc(panel.title)} · <span class="nw">${fmtDate(latest.date)}</span>${res[1] ? ` <span class="muted nw">(prior ${fmtDate(res[1].date)})</span>` : ''}</h3>${meta.length ? `<p class="muted">${meta.join(' · ')}</p>` : ''}<table><thead><tr><th>Marker</th><th>Result as printed</th><th>Prior</th><th>Printed reference range</th><th>Report flag / marker</th><th>App comparison</th><th>vs range</th></tr></thead><tbody>${rows}</tbody></table>`,
      );
    }
    const topics = input.labs.topics.filter((t) => t.profileID === profile.id);
    if (topics.length) parts.push(`<h3>Topics to discuss with my doctor</h3><ul>${topics.map((t) => `<li>${esc(t.text)}</li>`).join('')}</ul>`);
  }

  if (sections.notes) {
    const notes = notesInRange(input);
    parts.push('<h2>Chart notes</h2>');
    parts.push(
      notes.length
        ? `<table><thead><tr><th>Date</th><th>Note</th></tr></thead><tbody>${notes.map((n) => `<tr><td>${fmtDate(localTime(n.date))}</td><td>${esc(n.label)}</td></tr>`).join('')}</tbody></table>`
        : '<p class="muted">No chart notes in this period.</p>',
    );
  }

  parts.push(
    '<div class="disclaimer"><b>Not a diagnosis.</b> This report is a personal log the user recorded themselves. It is not medical advice and is not reviewed by a clinician. Reference ranges vary by lab.</div>',
  );
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${wrapSections(parts.join(''))}</body></html>`;
}

/** Long ("tidy") format: one row per measurement, so it drops straight into a spreadsheet pivot. */
/** Per-med dose tallies over the report range, for meds that have a daily schedule. */
function doseTallies(input: ReportInput, meds: Med[]): { med: Med; line: string }[] {
  const first = dayKey(input.start);
  const last = dayKey(input.end);
  const today = dayKey(new Date());
  const marks = input.doses ?? [];
  return meds.filter((m) => scheduledSlots(m).length > 0).map((m) => ({ med: m, line: tallyLine(tallyDoses(m, marks, first, last, today)) }));
}

export function buildCSV(input: ReportInput): string {
  const { entries, meals } = sliceInput(input);
  const u = input.profile.units;
  const rows: (string | number)[][] = [['effective_at', 'category', 'metric', 'value', 'unit', 'created_at', 'updated_at']];
  const on = input.sections;
  const CSV_SECTION: Record<SectionID, boolean> = {
    vitals: on.body,
    body: on.body,
    edema: on.body,
    training: on.body,
    energy: on.body,
    hydration: on.hydration,
    apnea: on.sleep,
    wearable: on.sleep,
    vision: on.vision,
    eyes: on.vision,
    mind: on.mental,
  };
  const fields = SECTIONS.filter((s) => CSV_SECTION[s.id]).flatMap((s) => s.fields.map((f) => ({ f, section: s.title })));
  for (const e of entries) {
    const at = new Date(e.measuredAt).toISOString();
    const stamp = [e.createdAt ?? at, e.updatedAt ?? e.createdAt ?? at];
    if (on.sleep && e.sleepHours !== undefined) rows.push([at, 'Sleep', 'Sleep hours', e.sleepHours, 'h', ...stamp]);
    if (on.fasting && e.fastingHours !== undefined) rows.push([at, 'Fasting', 'Fasting window', e.fastingHours, 'h', ...stamp]);
    for (const { f, section } of fields) {
      const v = e.values[f.key];
      if (v === undefined) continue;
      if (PRIVATE_TEXT.has(f.key) && !input.includeJournalText) continue;
      if (typeof v === 'string') {
        rows.push([at, section, f.label, v, '', ...stamp]);
        continue;
      }
      const spec = unitSpec(f.unitKind, f.unit, u, f.digits ?? 1);
      rows.push([at, section, f.label, trimNumber(spec.toDisplay(v), spec.digits), spec.label, ...stamp]);
    }
    for (const t of on.body ? e.tags : []) rows.push([at, 'Symptoms', 'Tag', t, '', ...stamp]);
  }
  const flc = unitSpec('fluid', undefined, u);
  for (const m of on.fasting ? meals : []) {
    const stamp = [m.createdAt ?? m.eatenAt, m.updatedAt ?? m.createdAt ?? m.eatenAt];
    const push = (cat: string, metric: string, value: string | number, unit: string) => rows.push([m.eatenAt, cat, `${m.name} · ${metric}`, value, unit, ...stamp]);
    const cat = m.drink ? 'Drinks' : 'Nutrition';
    if (m.drink) {
      push(cat, 'volume', trimNumber(flc.toDisplay(m.drink.volumeOz), flc.digits), flc.label);
      push(cat, 'water-based volume', trimNumber(flc.toDisplay(waterPortion(m.drink)), flc.digits), flc.label);
      push(cat, 'drink type', kindDef(m.drink.kind).label, '');
      if (m.drink.abv !== undefined) push(cat, 'ABV', m.drink.abv, '%');
      if (m.micros.caffeine !== undefined) push(cat, 'caffeine', m.micros.caffeine, 'mg');
      if (m.micros.alcohol !== undefined) push(cat, 'alcohol', m.micros.alcohol, 'g');
      if (m.micros.total_sugar !== undefined) push(cat, 'total sugars', m.micros.total_sugar, 'g');
      if (m.micros.sodium !== undefined) push(cat, 'sodium', m.micros.sodium, 'mg');
    }
    push(cat, 'calories', m.calories, 'cal');
    push(cat, 'protein', m.protein, 'g');
    push(cat, 'carbs', m.carbs, 'g');
    push(cat, 'net carbs', netCarbs(m), 'g');
    push(cat, 'fiber soluble', m.fiberSoluble, 'g');
    push(cat, 'fiber insoluble', m.fiberInsoluble, 'g');
    push(cat, 'fat', m.fat, 'g');
  }
  const drinkDays = new Map<string, { total: number; water: number; count: number }>();
  for (const m of on.fasting || on.hydration ? meals : []) {
    if (!m.drink) continue;
    const k = dayKey(m.eatenAt);
    const d = drinkDays.get(k) ?? { total: 0, water: 0, count: 0 };
    drinkDays.set(k, { total: d.total + m.drink.volumeOz, water: d.water + waterPortion(m.drink), count: d.count + 1 });
  }
  for (const [k, d] of [...drinkDays].sort((a, b) => a[0].localeCompare(b[0]))) {
    rows.push([k, 'Drinks Tracker (daily total)', 'Total fluid, all drinks', trimNumber(flc.toDisplay(d.total), flc.digits), flc.label, '', '']);
    rows.push([k, 'Drinks Tracker (daily total)', 'Water and water-based', trimNumber(flc.toDisplay(d.water), flc.digits), flc.label, '', '']);
    rows.push([k, 'Drinks Tracker (daily total)', 'Drinks logged', d.count, '', '', '']);
  }
  const labs = inWindow(
    input.labs.results.filter((r) => r.profileID === input.profile.id),
    (r) => r.date,
    input.start,
    input.end,
  );
  for (const r of on.labs ? labs : []) {
    for (const mk of markersFor(r.panelID, input.labs.customMarkers, input.profile.id)) {
      const v = r.values[mk.key];
      const textValue = r.textValues?.[mk.key];
      if (v === undefined && textValue === undefined) continue;
      const read = readMarker(mk, r, undefined, input.labs.ranges[input.profile.id], u);
      const value = v !== undefined ? fmtValue(v, read.spec) : textValue ?? '';
      const unit = v !== undefined ? read.spec.label : '';
      const meta = [
        r.labName ? `facility: ${r.labName}` : '',
        r.orderingClinician ? `ordering clinician: ${r.orderingClinician}` : '',
        r.collectedAt ? `collected: ${r.collectedAt}` : '',
        r.flags?.[mk.key] ? `report flag: ${r.flags[mk.key]}` : '',
        `printed range: ${fmtRange(read.range, read.spec)}`,
      ].filter(Boolean);
      rows.push([r.date, `Labs · ${r.panelID.toUpperCase()}`, `${mk.label} (${meta.join('; ')})`, value, unit]);
    }
  }
  for (const n of on.notes ? notesInRange(input) : []) rows.push([n.date, 'Chart note', 'Note', n.label, '']);
  if (on.hydration) {
    for (const c of hydrationCustom(input)) {
      for (const e of entries) {
        const v = e.values[c.key];
        if (v === undefined) continue;
        rows.push([e.measuredAt, 'Hydration & electrolytes', c.label, v, c.unit ?? '']);
      }
    }
    const fl = unitSpec('fluid', undefined, u);
    const D = 'Hydration (daily total)';
    for (const d of dailyHydration(entries)) {
      if (d.fluids !== undefined) rows.push([d.day, D, 'Fluids', trimNumber(fl.toDisplay(d.fluids), fl.digits), fl.label]);
      if (d.sodium !== undefined) rows.push([d.day, D, 'Sodium', trimNumber(d.sodium, 0), 'mg']);
      if (d.potassium !== undefined) rows.push([d.day, D, 'Potassium', trimNumber(d.potassium, 0), 'mg']);
      if (d.magnesium !== undefined) rows.push([d.day, D, 'Magnesium', trimNumber(d.magnesium, 0), 'mg']);
      if (d.calcium !== undefined) rows.push([d.day, D, 'Calcium', trimNumber(d.calcium, 0), 'mg']);
      if (d.nak !== undefined) rows.push([d.day, D, 'Na:K', trimNumber(d.nak, 2), '']);
    }
  }
  if (on.meds) {
    const meds = input.labs.meds.filter((m) => m.profileID === input.profile.id);
    for (const t of doseTallies(input, meds)) rows.push([dayKey(input.start), 'Dose marks', t.med.name, t.line, '']);
  }
  if (on.mental) {
    const pid = input.profile.id;
    for (const c of (input.customFields ?? []).filter((x) => x.profileID === pid && x.section === 'mind')) {
      for (const e of entries) {
        const v = e.values[c.id];
        if (v === undefined) continue;
        if (typeof v === 'string' && !input.includeJournalText) continue;
        rows.push([e.measuredAt, 'Mental health & behavior', c.label, v, c.unit ?? '']);
      }
    }
    for (const t of (input.mind?.tags ?? []).filter((x) => x.profileID === pid)) rows.push(['', 'Condition tag (self-chosen)', 'Tag', t.label, '']);
    for (const m of input.labs.meds.filter((x) => x.profileID === pid && (x.category === 'mental' || x.kind === 'therapy')))
      rows.push([m.startDate, 'Mental health meds & therapy', m.name, [m.kind, m.dose, m.frequency, m.prescriber, isActiveMed(m) ? 'Active' : 'Stopped'].filter(Boolean).join(' · '), '']);
    const journal = journalInRange(input);
    for (const j of input.includeJournalText ? journal : []) rows.push([j.date, 'Journal', `${j.slot}${j.tags.length ? ` · ${j.tags.join('; ')}` : ''}`, j.text, '']);
    if (!input.includeJournalText && journal.length) rows.push(['', 'Journal', 'Entries in period (text kept private)', journal.length, '']);
  }
  return rows.map((r) => [...r, ...new Array(Math.max(0, 7 - r.length)).fill('')].map(csvCell).join(',')).join('\n');
}
