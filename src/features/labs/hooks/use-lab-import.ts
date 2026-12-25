import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useState } from 'react';
import { Presets } from 'react-native-pulsar';

import { useLabsStore } from '@/features/labs/store/labs-store';
import type { ImportRow, SkippedLine } from '@/features/labs/types/lab-import';
import type { LabResult, MarkerDef, PanelID, RefRange } from '@/features/labs/types/labs';
import { MARKERS } from '@/features/labs/utils/lab-catalog';
import { fmtRange, markerSpec } from '@/features/labs/utils/lab-display';
import { foldName, normalizeUnit, resolveMarker, unitsCompatible } from '@/features/labs/utils/lab-import/normalize';
import { detectMultiColumnPaste, parseLabText } from '@/features/labs/utils/lab-import/parse-text';
import { MAX_PDF_BYTES, extractPdfText } from '@/features/labs/utils/lab-import/pdf-text';
import { canonicalRange, printedSpec } from '@/features/labs/utils/lab-import/to-canonical';
import { useActiveProfile, useUnits } from '@/features/profile/store/profile-store';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import { dayKey } from '@/lib/dates';
import { uid } from '@/lib/uid';
import { parseNumber, trimNumber } from '@/lib/units';

export type ImportStep = 'input' | 'review';

export interface RowCheck {
  marker?: MarkerDef;
  canonical?: number;
  /** Printed qualitative result ("Nonreactive"), when the row has no number. */
  textValue?: string;
  /** Why this row can't be saved; it stays unticked while set. */
  problem?: string;
  /** How the printed range reads once stored, in the profile's units. */
  rangeReads?: string;
  /** A note when the printed unit was rewritten to its stored spelling. */
  unitNote?: string;
  ok: boolean;
}

const PASTE_HELP = 'Open the report in your patient portal, select the results text, copy it and paste it here.';

function sameValue(a: number, b: number): boolean {
  return Math.abs(a - b) <= Math.max(Math.abs(a), Math.abs(b)) * 0.005 + 1e-9;
}

/** State and actions for importing a lab report: paste or file in, review, then grouped saves. */
export function useLabImport(onClose: () => void) {
  const profile = useActiveProfile();
  const units = useUnits();
  const custom = useLabsStore((s) => s.customMarkers);
  const results = useLabsStore((s) => s.results);
  const addResult = useLabsStore((s) => s.addResult);
  const [step, setStep] = useState<ImportStep>('input');
  const [text, setText] = useState('');
  const [note, setNote] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [date, setDate] = useState(new Date());
  const [dateNote, setDateNote] = useState<string | undefined>();
  const [mapping, setMapping] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [skipped, setSkipped] = useState<SkippedLine[]>([]);
  const [labName, setLabName] = useState('');
  const [orderingClinician, setOrderingClinician] = useState('');
  const [collectedAt, setCollectedAt] = useState('');
  const [multiColumn, setMultiColumn] = useState(false);
  const [manualCount, setManualCount] = useState(0);

  const markers: MarkerDef[] = [...MARKERS, ...custom.filter((c) => c.profileID === profile.id)];
  const byKey = new Map(markers.map((mk) => [mk.key, mk]));
  const sameDay = results.filter((r) => r.profileID === profile.id && dayKey(r.date) === dayKey(date));

  const alreadySaved = (key: string, canonical: number | undefined, printedText: string, list: LabResult[]) =>
    list.some((r) => {
      if (printedText !== '') return (r.textValues?.[key] ?? '') === printedText;
      return r.values[key] !== undefined && canonical !== undefined && sameValue(r.values[key], canonical);
    });

  const checkRow = (row: ImportRow, earlier: ImportRow[], list: LabResult[]): RowCheck => {
    const marker = row.markerKey ? byKey.get(row.markerKey) : undefined;
    if (!marker && row.candidates && row.candidates.length > 1) return { ok: false, problem: 'This name is printed for more than one test. Choose which one below.' };
    if (!marker) return { ok: false, problem: 'Not matched. Use Map to… to choose the test.' };
    const printedText = (row.textValue ?? '').trim();
    const qualitative = printedText !== '';
    const n = qualitative ? undefined : parseNumber(row.valueText);
    if (!qualitative && n === undefined) return { marker, ok: false, problem: 'Enter the number from the report, or a printed result such as Nonreactive.' };
    const norm = normalizeUnit(row.unit);
    const unitNote = row.unit !== '' && norm !== row.unit ? `Saved as ${norm}` : undefined;
    if (!qualitative && !unitsCompatible(row.unit, marker)) {
      return { marker, unitNote, ok: false, problem: `Printed in ${row.unit}, but ${marker.label} is stored in ${marker.unit}. Fix the unit if it was misread, or map to another test.` };
    }
    const spec = printedSpec(marker, row.unit, units);
    const canonical = n === undefined ? undefined : spec.fromDisplay(n);
    const ref = canonicalRange(row.rangeText, spec);
    const shown = markerSpec(marker, units);
    const rangeReads = ref ? `${fmtRange(ref, shown)}${ref.low !== undefined || ref.high !== undefined ? ` ${shown.label}`.trimEnd() : ''}` : undefined;
    if (earlier.some((e) => e.included && e.markerKey === marker.key)) return { marker, canonical, textValue: qualitative ? printedText : undefined, rangeReads, unitNote, ok: false, problem: 'Another row above already fills this test.' };
    if (alreadySaved(marker.key, canonical, printedText, list)) return { marker, canonical, textValue: qualitative ? printedText : undefined, rangeReads, unitNote, ok: false, problem: 'Already saved for this date.' };
    return { marker, canonical, textValue: qualitative ? printedText : undefined, rangeReads, unitNote, ok: true };
  };

  const checks = new Map<string, RowCheck>();
  rows.forEach((r, i) => checks.set(r.id, checkRow(r, rows.slice(0, i), sameDay)));
  const ready = rows.filter((r) => r.included && checks.get(r.id)?.ok);

  const reset = () => {
    setStep('input');
    setText('');
    setNote(undefined);
    setRows([]);
    setDate(new Date());
    setDateNote(undefined);
    setMapping(null);
    setSearch('');
    setSkipped([]);
    setLabName('');
    setOrderingClinician('');
    setCollectedAt('');
    setMultiColumn(false);
    setManualCount(0);
  };

  const close = () => {
    reset();
    onClose();
  };

  /** Load text from Scan lab report, starting a fresh import with it. */
  const loadText = (next: string) => {
    reset();
    setText(next);
    setNote('Loaded the text read from your photo. Check it, then tap Read results.');
  };

  const pasteClipboard = async () => {
    const s = await Clipboard.getStringAsync();
    if (s.trim() === '') {
      setNote('The clipboard is empty. Copy the results text first.');
      return;
    }
    setText(s);
    setNote(undefined);
  };

  const readFile = async (asset: DocumentPicker.DocumentPickerAsset) => {
    if ((asset.size ?? 0) > MAX_PDF_BYTES) {
      setNote(`${asset.name} is over 10 MB. ${PASTE_HELP}`);
      return;
    }
    const file = new File(asset.uri);
    const isPdf = asset.mimeType === 'application/pdf' || /\.pdf$/i.test(asset.name);
    if (!isPdf) {
      setText(await file.text());
      setNote(`Loaded ${asset.name}. Check it, then tap Read results.`);
      return;
    }
    const pdf = extractPdfText(await file.bytes());
    if (pdf.quality !== 'good') {
      setNote(`${pdf.reason ?? "This PDF couldn't be read."} ${PASTE_HELP}`);
      return;
    }
    setText(pdf.text);
    setNote(`Read the text from ${asset.name}. PDF reading is best-effort, so compare every row with the report.`);
  };

  const pickFile = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'text/plain', '*/*'], copyToCacheDirectory: true });
      if (picked.canceled || picked.assets.length === 0) return;
      await readFile(picked.assets[0]);
    } catch {
      setNote(`That file couldn't be opened. ${PASTE_HELP}`);
    } finally {
      setBusy(false);
    }
  };

  const read = () => {
    const folded = new Set(markers.flatMap((mk) => [mk.label, mk.short ?? '', ...(mk.aliases ?? [])].map(foldName)));
    const report = parseLabText(text, new Date(), { known: (name) => folded.has(foldName(name)) });
    if (report.rows.length === 0) {
      setNote('No results were found in that text. Each result needs a test name followed by its number on the same line.');
      return;
    }
    const onDay = results.filter((r) => r.profileID === profile.id && dayKey(r.date) === dayKey(report.date));
    const next: ImportRow[] = [];
    for (const p of report.rows) {
      const match = resolveMarker(p.name, p.unit, markers);
      const qualitative = p.textValue !== undefined;
      const row: ImportRow = {
        id: p.id,
        printedName: p.name,
        markerKey: match && 'key' in match ? match.key : undefined,
        candidates: match && 'ambiguous' in match ? match.ambiguous : undefined,
        valueText: qualitative ? p.textValue ?? '' : trimNumber(p.value ?? 0, 6),
        comparator: p.comparator,
        textValue: p.textValue,
        flag: p.flag,
        unit: p.unit,
        rangeText: p.rangeText,
        included: true,
      };
      row.included = checkRow(row, next, onDay).ok;
      next.push(row);
    }
    setRows(next);
    setSkipped(report.skipped);
    setLabName(report.labName ?? '');
    setOrderingClinician(report.orderingClinician ?? '');
    setCollectedAt(report.collectedAt ?? '');
    setMultiColumn(detectMultiColumnPaste(text));
    setDate(report.date);
    setDateNote(report.dateClamped ? 'The date on the report is in the future, so today is shown. Check it.' : report.dateFound ? undefined : 'No collection date was found. Check the date.');
    setNote(undefined);
    setStep('review');
  };

  const updateRow = (id: string, patch: Partial<ImportRow>) => setRows((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const toggleRow = (id: string) => {
    const row = rows.find((r) => r.id === id);
    if (!row) return;
    if (row.included) {
      updateRow(id, { included: false });
      return;
    }
    if (!checks.get(id)?.ok) return;
    updateRow(id, { included: true });
  };

  const mapRow = (id: string, key: string | undefined) => {
    const row = rows.find((r) => r.id === id);
    setMapping(null);
    setSearch('');
    if (!row) return;
    const at = rows.indexOf(row);
    const candidate = { ...row, markerKey: key, included: true };
    const ok = checkRow(candidate, rows.slice(0, at), sameDay).ok;
    updateRow(id, { markerKey: key, included: key !== undefined && ok });
  };

  const addRow = () => {
    const id = `manual${manualCount}`;
    setManualCount(manualCount + 1);
    setRows([...rows, { id, printedName: '', markerKey: undefined, valueText: '', unit: '', rangeText: '', included: false, manual: true }]);
    setMapping(id);
  };

  const save = () => {
    const groups = new Map<PanelID, { values: Record<string, number>; textValues: Record<string, string>; flags: Record<string, 'H' | 'L' | 'A' | '★'>; refs: Record<string, RefRange> }>();
    for (const row of ready) {
      const c = checks.get(row.id);
      if (!c?.marker) continue;
      if (c.canonical === undefined && c.textValue === undefined) continue;
      const g = groups.get(c.marker.panelID) ?? { values: {}, textValues: {}, flags: {}, refs: {} };
      if (c.textValue !== undefined) g.textValues[c.marker.key] = c.textValue;
      else if (c.canonical !== undefined) g.values[c.marker.key] = c.canonical;
      if (row.flag !== undefined) g.flags[c.marker.key] = row.flag;
      const note = row.comparator && c.textValue === undefined ? `reported ${row.comparator} ${row.valueText}` : undefined;
      const ref = canonicalRange(row.rangeText, printedSpec(c.marker, row.unit, units), note);
      if (ref) g.refs[c.marker.key] = ref;
      groups.set(c.marker.panelID, g);
    }
    if (groups.size === 0) return;
    const reportID = uid('rp');
    const lab = labName.trim();
    const clinician = orderingClinician.trim();
    const collected = collectedAt.trim();
    for (const [panelID, g] of groups) {
      addResult({
        profileID: profile.id,
        panelID,
        date: date.toISOString(),
        values: g.values,
        reportID,
        source: 'import',
        ...(Object.keys(g.textValues).length > 0 ? { textValues: g.textValues } : {}),
        ...(Object.keys(g.flags).length > 0 ? { flags: g.flags } : {}),
        ...(lab !== '' ? { labName: lab } : {}),
        ...(clinician !== '' ? { orderingClinician: clinician } : {}),
        ...(collected !== '' ? { collectedAt: collected } : {}),
        ...(Object.keys(g.refs).length > 0 ? { refs: g.refs } : {}),
      });
    }
    useSelectionStore.getState().enable(
      profile.id,
      Array.from(groups.keys()).map((id) => `panel:${id}`),
    );
    Presets.System.notificationSuccess();
    close();
  };

  return {
    step,
    text,
    setText,
    note,
    busy,
    rows,
    checks,
    readyCount: ready.length,
    panelCount: new Set(ready.map((r) => checks.get(r.id)?.marker?.panelID)).size,
    date,
    setDate,
    dateNote,
    mapping,
    setMapping,
    search,
    setSearch,
    markers,
    units,
    skipped,
    labName,
    setLabName,
    orderingClinician,
    setOrderingClinician,
    collectedAt,
    setCollectedAt,
    multiColumn,
    pasteClipboard,
    pickFile,
    loadText,
    read,
    back: () => setStep('input'),
    updateRow,
    toggleRow,
    mapRow,
    addRow,
    save,
    close,
  };
}
