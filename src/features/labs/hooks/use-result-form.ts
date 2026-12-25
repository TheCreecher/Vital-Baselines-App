import { useState } from 'react';
import { Alert } from 'react-native';
import { useSelectedDay } from '@/features/day/hooks/use-selected-day';
import { Presets } from 'react-native-pulsar';

import { markersFor, useLabsStore } from '@/features/labs/store/labs-store';
import type { LabFlag, LabResult, MarkerDef, PanelID, RefRange } from '@/features/labs/types/labs';
import { MARKERS, panelByID } from '@/features/labs/utils/lab-catalog';
import { markerSpec } from '@/features/labs/utils/lab-display';
import { parseRange } from '@/features/labs/utils/lab-import/parse-range';
import { useActiveProfile, useUnits } from '@/features/profile/store/profile-store';
import { useRemindersStore } from '@/features/reminders/store/reminders-store';
import { uid } from '@/lib/uid';
import { parseNumber, trimNumber } from '@/lib/units';

type Spec = ReturnType<typeof markerSpec>;

function show(v: number, spec: Spec): string {
  return trimNumber(spec.toDisplay(v), (spec.digits ?? 1) + 1);
}

function refText(ref: RefRange, spec: Spec): string {
  if ((ref.text ?? '').trim() !== '') return ref.text ?? '';
  if (ref.low !== undefined && ref.high !== undefined) return `${show(ref.low, spec)}–${show(ref.high, spec)}`;
  if (ref.high !== undefined) return `${ref.highInclusive === false ? '<' : '≤'} ${show(ref.high, spec)}`;
  if (ref.low !== undefined) return `${ref.lowInclusive === false ? '>' : '≥'} ${show(ref.low, spec)}`;
  return '';
}

function toCanonicalRef(text: string, spec: Spec): RefRange | undefined {
  const ref = parseRange(text);
  if (!ref) return undefined;
  return {
    ...ref,
    ...(ref.low !== undefined ? { low: spec.fromDisplay(ref.low) } : {}),
    ...(ref.high !== undefined ? { high: spec.fromDisplay(ref.high) } : {}),
  };
}

/** Everyday-name hint: up to three aliases that differ from the label. */
export function aliasHint(mk: MarkerDef): string | undefined {
  const seen = new Set([mk.label.toLowerCase(), (mk.short ?? '').toLowerCase()]);
  const list: string[] = [];
  for (const a of mk.aliases ?? []) {
    const k = a.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    list.push(a);
    if (list.length === 3) break;
  }
  return list.length > 0 ? `Also seen as: ${list.join(', ')}` : undefined;
}

/**
 * State for entering a new test or editing a saved one. Blank fields are never saved. When editing,
 * a field the person never touched keeps its saved value; clearing a field removes that value.
 */
export function useResultForm(panelID: PanelID, editID: string | null | undefined, onClose: () => void) {
  const profile = useActiveProfile();
  const units = useUnits();
  const custom = useLabsStore((s) => s.customMarkers);
  const results = useLabsStore((s) => s.results);
  const overrides = useLabsStore((s) => s.ranges[profile.id]);
  const store = useLabsStore.getState;
  const original: LabResult | undefined = editID ? results.find((r) => r.id === editID) : undefined;
  const panelMarkers = markersFor(panelID, custom, profile.id);
  const allMarkers = [...MARKERS, ...custom.filter((c) => c.profileID === profile.id)];
  const byKey = (key: string) => allMarkers.find((mk) => mk.key === key);

  const initText = () => {
    const out: Record<string, string> = {};
    if (!original) return out;
    for (const [key, v] of Object.entries(original.values)) {
      const mk = byKey(key);
      if (mk) out[key] = show(v, markerSpec(mk, units));
    }
    return out;
  };
  const initPrinted = () => {
    const out: Record<string, string> = {};
    for (const [key, ref] of Object.entries(original?.refs ?? {})) {
      const mk = byKey(key);
      if (mk) out[key] = refText(ref, markerSpec(mk, units));
    }
    return out;
  };
  const initQualitative = () => ({ ...(original?.textValues ?? {}) });

  const selected = useSelectedDay();
  const [date, setDate] = useState(original ? new Date(original.date) : selected.defaultAt());
  const [fasting, setFasting] = useState(original?.fastingHours !== undefined ? String(original.fastingHours) : '');
  const [labName, setLabName] = useState(original?.labName ?? '');
  const [orderingClinician, setOrderingClinician] = useState(original?.orderingClinician ?? '');
  const [collectedAt, setCollectedAt] = useState(original?.collectedAt ?? '');
  const [note, setNote] = useState(original?.note ?? '');
  const [text, setText] = useState<Record<string, string>>(initText);
  const [printed, setPrinted] = useState<Record<string, string>>(initPrinted);
  const [qualitative, setQualitative] = useState<Record<string, string>>(initQualitative);
  const [flags, setFlags] = useState<Record<string, LabFlag>>({ ...(original?.flags ?? {}) });
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [touchedRefs, setTouchedRefs] = useState<Set<string>>(new Set());
  const [touchedQual, setTouchedQual] = useState<Set<string>>(new Set());
  const [touchedFlags, setTouchedFlags] = useState<Set<string>>(new Set());
  const [extras, setExtras] = useState<string[]>(() =>
    [...Object.keys(original?.values ?? {}), ...Object.keys(original?.textValues ?? {})].filter((k) => !panelMarkers.some((mk) => mk.key === k)),
  );
  const [picking, setPicking] = useState(false);
  const [wholeReport, setWholeReport] = useState(true);

  const core = panelMarkers.filter((mk) => mk.tier !== 'expanded' || panelID === 'custom');
  const expanded = panelMarkers.filter((mk) => mk.tier === 'expanded' && panelID !== 'custom');
  const [showExpanded, setShowExpanded] = useState(() => expanded.some((mk) => (initText()[mk.key] ?? '') !== '' || (initQualitative()[mk.key] ?? '') !== ''));
  const extraMarkers = extras.map(byKey).filter((mk): mk is MarkerDef => mk !== undefined);
  const pickable = allMarkers.filter((mk) => mk.panelID !== panelID && !extras.includes(mk.key));
  const siblings = original?.reportID ? results.filter((r) => r.reportID === original.reportID).length : 0;

  const setValue = (key: string, t: string) => {
    setText({ ...text, [key]: t });
    setTouched(new Set(touched).add(key));
  };
  const setPrintedValue = (key: string, t: string) => {
    setPrinted({ ...printed, [key]: t });
    setTouchedRefs(new Set(touchedRefs).add(key));
  };
  const setQualitativeValue = (key: string, t: string) => {
    setQualitative({ ...qualitative, [key]: t });
    setTouchedQual(new Set(touchedQual).add(key));
  };
  const setFlag = (key: string, flag: LabFlag) => {
    const next = { ...flags };
    if (next[key] === flag) delete next[key];
    else next[key] = flag;
    setFlags(next);
    setTouchedFlags(new Set(touchedFlags).add(key));
  };
  const addExtra = (key: string) => {
    setExtras([...extras, key]);
    setPicking(false);
  };
  const createExtra = (label: string, unit: string) => {
    const key = store().addCustomMarker({ profileID: profile.id, label, unit });
    if (panelID === 'custom') {
      setPicking(false);
      return;
    }
    addExtra(key);
  };

  /** Merge typed values over a base, honoring the untouched-blank rule when editing. */
  const collect = (markers: MarkerDef[], base: LabResult | undefined) => {
    const values: Record<string, number> = { ...(base?.values ?? {}) };
    const textValues: Record<string, string> = { ...(base?.textValues ?? {}) };
    const refs: Record<string, RefRange> = { ...(base?.refs ?? {}) };
    const outFlags: Record<string, LabFlag> = { ...(base?.flags ?? {}) };
    for (const mk of markers) {
      const spec = markerSpec(mk, units);
      const n = parseNumber(text[mk.key] ?? '');
      const q = (qualitative[mk.key] ?? '').trim();
      if (n !== undefined) values[mk.key] = spec.fromDisplay(n);
      if (n === undefined && (!base || touched.has(mk.key))) delete values[mk.key];
      if (q !== '') textValues[mk.key] = q;
      if (q === '' && (!base || touchedQual.has(mk.key))) delete textValues[mk.key];
      const hasResult = values[mk.key] !== undefined || textValues[mk.key] !== undefined;
      const ref = toCanonicalRef(printed[mk.key] ?? '', spec);
      if (ref && hasResult) refs[mk.key] = ref;
      if (!ref && (!base || touchedRefs.has(mk.key))) delete refs[mk.key];
      if (!hasResult) delete refs[mk.key];
      if (touchedFlags.has(mk.key)) {
        if (flags[mk.key] !== undefined) outFlags[mk.key] = flags[mk.key];
        else delete outFlags[mk.key];
      }
      if (!hasResult) delete outFlags[mk.key];
    }
    return { values, textValues, refs, flags: outFlags };
  };

  const filled = [...panelMarkers, ...extraMarkers].some(
    (mk) => parseNumber(text[mk.key] ?? '') !== undefined || (qualitative[mk.key] ?? '').trim() !== '',
  );
  const keepsValues = original
    ? (() => {
        const c = collect([...panelMarkers, ...extraMarkers], original);
        return Object.keys(c.values).length > 0 || Object.keys(c.textValues).length > 0;
      })()
    : filled;

  const promptRetakeDone = () => {
    const open = useRemindersStore.getState().reminders.find((r) => r.profileID === profile.id && r.kind === 'lab_retake' && r.panelID === panelID && !r.doneAt);
    if (!open) return;
    Alert.alert('Mark the retake done?', `You have an open reminder: “${open.title}”. Mark it done now that these results are saved?`, [
      { text: 'Not now', style: 'cancel' },
      {
        text: 'Mark done',
        onPress: () => {
          useRemindersStore.getState().markDone(open.id);
          const next = useRemindersStore.getState().reminders.find((r) => r.id === open.id);
          store().setRetake(profile.id, panelID, next && !next.doneAt ? next.dueAt : null);
        },
      },
    ]);
  };

  const save = () => {
    const iso = date.toISOString();
    const fh = Number.parseFloat(fasting);
    const lab = labName.trim();
    const clinician = orderingClinician.trim();
    const collected = collectedAt.trim();
    const memo = note.trim();
    const own = extraMarkers.filter((mk) => original?.values[mk.key] !== undefined || original?.textValues?.[mk.key] !== undefined);
    const home = new Map<PanelID, MarkerDef[]>();
    for (const mk of extraMarkers) {
      if (own.includes(mk)) continue;
      home.set(mk.panelID, [...(home.get(mk.panelID) ?? []), mk]);
    }
    const main = collect([...panelMarkers, ...own], original);
    const extraGroups = [...home.entries()]
      .map(([pid, list]) => ({ pid, ...collect(list, undefined) }))
      .filter((g) => Object.keys(g.values).length > 0 || Object.keys(g.textValues).length > 0);
    const reportID = original?.reportID ?? (extraGroups.length > 0 ? uid('rp') : undefined);
    const shared = {
      date: iso,
      ...(lab !== '' ? { labName: lab } : {}),
      ...(clinician !== '' ? { orderingClinician: clinician } : {}),
      ...(collected !== '' ? { collectedAt: collected } : {}),
      ...(reportID ? { reportID } : {}),
    };
    const textField = (t: Record<string, string>) => (Object.keys(t).length > 0 ? { textValues: t } : {});

    if (original) {
      store().updateResult(original.id, {
        ...shared,
        values: main.values,
        textValues: Object.keys(main.textValues).length > 0 ? main.textValues : undefined,
        flags: Object.keys(main.flags).length > 0 ? main.flags : undefined,
        refs: Object.keys(main.refs).length > 0 ? main.refs : undefined,
        fastingHours: Number.isFinite(fh) ? fh : undefined,
        labName: lab !== '' ? lab : undefined,
        orderingClinician: clinician !== '' ? clinician : undefined,
        collectedAt: collected !== '' ? collected : undefined,
        note: memo !== '' ? memo : undefined,
      });
      if (original.reportID && wholeReport && siblings > 1) {
        store().updateReport(original.reportID, {
          date: iso,
          labName: lab,
          orderingClinician: clinician,
          collectedAt: collected,
        });
      }
    }
    if (!original && (Object.keys(main.values).length > 0 || Object.keys(main.textValues).length > 0)) {
      store().addResult({
        profileID: profile.id,
        panelID,
        values: main.values,
        ...textField(main.textValues),
        source: 'manual',
        ...shared,
        ...(Object.keys(main.flags).length > 0 ? { flags: main.flags } : {}),
        ...(Object.keys(main.refs).length > 0 ? { refs: main.refs } : {}),
        ...(Number.isFinite(fh) ? { fastingHours: fh } : {}),
        ...(memo !== '' ? { note: memo } : {}),
      });
    }
    for (const g of extraGroups) {
      store().addResult({
        profileID: profile.id,
        panelID: g.pid,
        values: g.values,
        ...textField(g.textValues),
        source: 'manual',
        ...shared,
        ...(Object.keys(g.flags).length > 0 ? { flags: g.flags } : {}),
        ...(Object.keys(g.refs).length > 0 ? { refs: g.refs } : {}),
        ...(Number.isFinite(fh) ? { fastingHours: fh } : {}),
      });
    }
    Presets.System.notificationSuccess();
    onClose();
    if (!original) promptRetakeDone();
  };

  return {
    units,
    overrides,
    original,
    title: original ? `Edit ${panelByID(panelID).short} test` : `New ${panelByID(panelID).short} results`,
    core,
    expanded,
    extraMarkers,
    pickable,
    siblings,
    date,
    setDate,
    fasting,
    setFasting,
    labName,
    setLabName,
    orderingClinician,
    setOrderingClinician,
    collectedAt,
    setCollectedAt,
    note,
    setNote,
    text,
    printed,
    qualitative,
    flags,
    setValue,
    setPrintedValue,
    setQualitativeValue,
    setFlag,
    showExpanded,
    setShowExpanded,
    picking,
    setPicking,
    addExtra,
    createExtra,
    wholeReport,
    setWholeReport,
    canSave: original ? keepsValues : filled,
    save,
  };
}
