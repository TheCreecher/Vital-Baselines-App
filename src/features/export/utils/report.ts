import { PrintPalette as C } from '@/constants/theme';
import type { ReportInput } from '@/features/export/types/export';
import { isActiveCondition, isActiveMed } from '@/features/labs/hooks/use-labs-screen';
import { markersFor, panelResults } from '@/features/labs/store/labs-store';
import { fmtRange, fmtValue, readMarker } from '@/features/labs/utils/lab-display';
import { PANELS } from '@/features/labs/utils/lab-catalog';
import type { FieldDef, LogEntry, SectionID } from '@/features/log/types/log';
import { SECTIONS } from '@/features/log/utils/catalog';
import { netCarbs, sumNutrients } from '@/features/nutrition/store/nutrition-store';
import type { Meal } from '@/features/nutrition/types/nutrition';
import { dayKey, fmtDate, fmtHoursMinutes, fmtTime, localTime } from '@/lib/dates';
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
    .map((r) => `<tr><td>${esc(r.label)}</td><td>${esc(r.first)}</td><td><b>${esc(r.latest)}</b></td><td>${esc(r.change)}</td><td>${esc(r.range)}</td><td>${esc(r.unit)}</td><td>${r.n}</td></tr>`)
    .join('');
  return `<h3>${esc(title)}</h3><table><thead><tr><th>Metric</th><th>First</th><th>Latest</th><th>Change</th><th>Min–max</th><th>Unit</th><th>n</th></tr></thead><tbody>${body}</tbody></table>`;
}

function dailyNutrition(meals: Meal[]) {
  const byDay = new Map<string, Meal[]>();
  for (const m of meals) byDay.set(dayKey(m.eatenAt), [...(byDay.get(dayKey(m.eatenAt)) ?? []), m]);
  return [...byDay.entries()].map(([day, ms]) => ({ day, n: sumNutrients(ms), count: ms.length }));
}

const CSS = `
body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:${C.text};font-size:11px;margin:28px}
h1{font-size:22px;margin:0;color:${C.heading}}h2{font-size:15px;color:${C.accent};border-bottom:2px solid ${C.rule};padding-bottom:4px;margin-top:22px}
h3{font-size:12px;margin:12px 0 4px}table{width:100%;border-collapse:collapse;margin-bottom:6px}
th{text-align:left;background:${C.head};font-weight:600;color:${C.headText}}th,td{padding:4px 6px;border-bottom:1px solid ${C.line}}
.muted{color:${C.muted}}.pill{display:inline-block;padding:1px 6px;border-radius:8px;font-size:10px;font-weight:600}
.Normal{background:${C.okBg};color:${C.ok}}.High,.Low{background:${C.badBg};color:${C.bad}}
.kpis{display:flex;gap:8px;flex-wrap:wrap}.kpi{flex:1;min-width:110px;background:${C.tile};border-radius:8px;padding:8px}
.kpi b{display:block;font-size:15px;color:${C.heading}}.disclaimer{margin-top:24px;padding:10px;background:${C.noteBg};border-radius:8px;color:${C.note}}
`;

const kpi = (label: string, value: string) => `<div class="kpi"><span class="muted">${esc(label)}</span><b>${esc(value)}</b></div>`;

/** Mind fields for the profile: the built-in ones plus custom metrics filed under the mind section. */
function mindFields(input: ReportInput): FieldDef[] {
  const custom = (input.customFields ?? [])
    .filter((c) => c.profileID === input.profile.id && c.section === 'mind')
    .map((c): FieldDef => ({ key: c.id, label: c.label, type: c.type ?? 'number', tier: c.tier ?? 'core', unit: c.unit, group: c.group }));
  return [...sectionFields(['mind']), ...custom];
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

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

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
    (r) => `<tr><td>${esc(r.label)}</td><td>${esc(r.first)}</td><td><b>${esc(r.latest)}</b></td><td>${esc(r.change)}</td><td>${esc(r.range)}</td><td>${esc(r.unit)}</td><td>${r.n}</td></tr>`,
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
      ? `<h3>Journal &amp; notes</h3><table><thead><tr><th>Date</th><th>Time of day</th><th>Tags</th><th>Entry</th></tr></thead><tbody>${lines.map((l) => `<tr><td>${fmtDate(localTime(l.date))}</td><td>${esc(l.slot)}</td><td>${esc(l.tags)}</td><td>${esc(l.text)}</td></tr>`).join('')}</tbody></table>`
      : '<h3>Journal &amp; notes</h3><p class="muted">No written entries in this period.</p>',
  );
  return out.join('');
}

export function buildReportHTML(input: ReportInput): string {
  const { entries, meals } = sliceInput(input);
  const { profile, sections } = input;
  const u = profile.units;
  const parts: string[] = [];
  parts.push(
    `<h1>${esc(input.appName ?? 'Vital Baselines')} · Health report</h1><p class="muted">Personal records only. Not a diagnosis or medical advice.</p><p class="muted">${esc(profile.name)} · ${fmtDate(input.start)} – ${fmtDate(input.end)} · ${entries.length} log entries, ${meals.length} meals · Generated ${fmtDate(new Date())} ${fmtTime(new Date())}</p>`,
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
    parts.push(fieldTable('Hydration & electrolytes', fieldRows(sectionFields(['hydration']), entries, input)));
    parts.push(fieldTable('Energy & symptoms (1–5)', fieldRows(sectionFields(['energy']), entries, input)));
    parts.push(fieldTable('Training', fieldRows(sectionFields(['training']), entries, input)));
  }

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
    for (const panel of PANELS) {
      const res = panelResults(input.labs.results, profile.id, panel.id);
      if (res.length === 0) continue;
      const markers = markersFor(panel.id, input.labs.customMarkers, profile.id);
      const rows = markers
        .map((mk) => readMarker(mk, res[0], res[1], input.labs.ranges[profile.id], u))
        .filter((r) => r.value !== undefined)
        .map(
          (r) =>
            `<tr><td>${esc(r.marker.label)}</td><td><b>${fmtValue(r.value, r.spec)}</b> ${esc(r.spec.label)}</td><td>${r.prior !== undefined ? fmtValue(r.prior, r.spec) : '—'}</td><td>${esc(fmtRange(r.range, r.spec))}</td><td><span class="pill ${r.status ?? ''}">${r.status ?? ''}</span></td><td>${esc(r.vsRange)}</td></tr>`,
        )
        .join('');
      parts.push(
        `<h3>${esc(panel.title)} · ${fmtDate(res[0].date)}${res[1] ? ` <span class="muted">(prior ${fmtDate(res[1].date)})</span>` : ''}</h3><table><thead><tr><th>Marker</th><th>Latest</th><th>Prior</th><th>Range</th><th>Status</th><th>vs range</th></tr></thead><tbody>${rows}</tbody></table>`,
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
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${parts.join('')}</body></html>`;
}

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Long ("tidy") format: one row per measurement, so it drops straight into a spreadsheet pivot. */
export function buildCSV(input: ReportInput): string {
  const { entries, meals } = sliceInput(input);
  const u = input.profile.units;
  const rows: (string | number)[][] = [['timestamp', 'category', 'metric', 'value', 'unit']];
  const on = input.sections;
  const CSV_SECTION: Record<SectionID, boolean> = {
    vitals: on.body,
    body: on.body,
    training: on.body,
    energy: on.body,
    hydration: on.fasting,
    apnea: on.sleep,
    wearable: on.sleep,
    vision: on.vision,
    eyes: on.vision,
    mind: on.mental,
  };
  const fields = SECTIONS.filter((s) => CSV_SECTION[s.id]).flatMap((s) => s.fields.map((f) => ({ f, section: s.title })));
  for (const e of entries) {
    if (on.sleep && e.sleepHours !== undefined) rows.push([e.measuredAt, 'Sleep', 'Sleep hours', e.sleepHours, 'h']);
    if (on.fasting && e.fastingHours !== undefined) rows.push([e.measuredAt, 'Fasting', 'Fasting window', e.fastingHours, 'h']);
    for (const { f, section } of fields) {
      const v = e.values[f.key];
      if (v === undefined) continue;
      if (PRIVATE_TEXT.has(f.key) && !input.includeJournalText) continue;
      if (typeof v === 'string') {
        rows.push([e.measuredAt, section, f.label, v, '']);
        continue;
      }
      const spec = unitSpec(f.unitKind, f.unit, u, f.digits ?? 1);
      rows.push([e.measuredAt, section, f.label, trimNumber(spec.toDisplay(v), spec.digits), spec.label]);
    }
    for (const t of on.body ? e.tags : []) rows.push([e.measuredAt, 'Symptoms', 'Tag', t, '']);
  }
  for (const m of on.fasting ? meals : []) {
    const base = [m.eatenAt, 'Nutrition'];
    rows.push([...base, `${m.name} · calories`, m.calories, 'cal']);
    rows.push([...base, `${m.name} · protein`, m.protein, 'g']);
    rows.push([...base, `${m.name} · carbs`, m.carbs, 'g']);
    rows.push([...base, `${m.name} · net carbs`, netCarbs(m), 'g']);
    rows.push([...base, `${m.name} · fiber soluble`, m.fiberSoluble, 'g']);
    rows.push([...base, `${m.name} · fiber insoluble`, m.fiberInsoluble, 'g']);
    rows.push([...base, `${m.name} · fat`, m.fat, 'g']);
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
      if (v === undefined) continue;
      const read = readMarker(mk, r, undefined, input.labs.ranges[input.profile.id], u);
      rows.push([r.date, `Labs · ${r.panelID.toUpperCase()}`, mk.label, fmtValue(v, read.spec), read.spec.label]);
    }
  }
  for (const n of on.notes ? notesInRange(input) : []) rows.push([n.date, 'Chart note', 'Note', n.label, '']);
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
  return rows.map((r) => r.map(csvCell).join(',')).join('\n');
}
