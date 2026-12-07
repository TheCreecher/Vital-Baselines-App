import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { useCliniciansStore } from '@/features/clinicians/store/clinicians-store';
import { useDosesStore } from '@/features/doses/store/doses-store';
import type { RangePreset, ReportInput } from '@/features/export/types/export';
import { avg, buildCSV, buildReportHTML, dailyHydration, hydrationAvg, journalInRange, notesInRange, numbersFor, sliceInput } from '@/features/export/utils/report';
import { isActiveMed } from '@/features/labs/hooks/use-labs-screen';
import { markersFor, panelResults, useLabsStore } from '@/features/labs/store/labs-store';
import { PANELS } from '@/features/labs/utils/lab-catalog';
import { useLogStore } from '@/features/log/store/log-store';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useWearablesStore } from '@/features/wearables/store/wearables-store';
import { type ReportSection, usePrefsStore } from '@/features/prefs/store/prefs-store';
import { useMindStore } from '@/features/mind/store/mind-store';
import { useRemindersStore } from '@/features/reminders/store/reminders-store';
import { SLOT_LABEL } from '@/features/mind/utils/mind-catalog';
import { useAnnotationsStore } from '@/features/trends/store/annotations-store';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import { useReportAvailability } from '@/features/export/hooks/use-report-availability';
import { useActiveProfile, useProfileStore } from '@/features/profile/store/profile-store';
import { confirmDelete } from '@/lib/confirm';
import { SCHEMA_VERSION, countRecords, readAllStores, writeAllStores, writeSafetyBackup } from '@/lib/db';
import { displayName, useSettingsStore } from '@/features/settings/store/settings-store';
import { addDays, dayKey, daysBetween, endOfDay, fmtHoursMinutes, startOfDay } from '@/lib/dates';
import { trimNumber, unitSpec } from '@/lib/units';

const fileStem = () => displayName(useSettingsStore.getState().appName).replace(/[^A-Za-z0-9]+/g, '-');
const stamp = () => new Date().toISOString().slice(0, 10);

async function unlock(reason: string): Promise<boolean> {
  if (!usePrefsStore.getState().lockEnabled) return true;
  const res = await LocalAuthentication.authenticateAsync({ promptMessage: reason, cancelLabel: 'Cancel' });
  if (res.success) return true;
  if (res.error !== 'user_cancel' && res.error !== 'system_cancel' && res.error !== 'app_cancel') {
    Alert.alert('Could not unlock', 'Your device did not confirm it was you, so nothing was exported.');
  }
  return false;
}

async function share(file: File, mimeType: string, UTI: string) {
  const ok = await Sharing.isAvailableAsync();
  if (!ok) {
    Alert.alert('Saved on this device', `Sharing isn't available here. The file is saved as ${file.name}.`);
    return;
  }
  await Sharing.shareAsync(file.uri, { mimeType, UTI, dialogTitle: file.name });
}

function writeTemp(name: string, text: string): File {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  f.write(text);
  return f;
}

export function useExportScreen() {
  const profile = useActiveProfile();
  const entries = useLogStore((s) => s.entries);
  const meals = useNutritionStore((s) => s.meals);
  const labs = useLabsStore();
  const chosen = usePrefsStore((s) => s.sections);
  const available = useReportAvailability();
  const sections = Object.fromEntries(Object.entries(chosen).map(([k, v]) => [k, v && available[k as ReportSection]])) as Record<ReportSection, boolean>;
  const toggleSection = usePrefsStore((s) => s.toggleSection);
  const lockEnabled = usePrefsStore((s) => s.lockEnabled);
  const setLock = usePrefsStore((s) => s.setLock);

  const [preset, setPresetState] = useState<RangePreset>('7');
  const [startDate, setStartDate] = useState(() => startOfDay(addDays(new Date(), -6)));
  const [endDate, setEndDate] = useState(() => new Date());
  const [busy, setBusy] = useState<'pdf' | 'share' | 'json' | 'transfer' | 'csv' | 'restore' | null>(null);
  const [lastPDF, setLastPDF] = useState<File | null>(null);

  const mine = entries.filter((e) => e.profileID === profile.id);
  const earliest = mine.reduce((min, e) => (e.measuredAt < min ? e.measuredAt : min), new Date().toISOString());

  const setPreset = (p: RangePreset) => {
    setPresetState(p);
    setLastPDF(null);
    if (p === 'custom') return;
    setEndDate(new Date());
    if (p === 'all') {
      setStartDate(startOfDay(earliest));
      return;
    }
    setStartDate(startOfDay(addDays(new Date(), 1 - Number(p))));
  };
  const setStart = (d: Date) => {
    setPresetState('custom');
    setLastPDF(null);
    setStartDate(startOfDay(d));
  };
  const setEnd = (d: Date) => {
    setPresetState('custom');
    setLastPDF(null);
    setEndDate(d);
  };

  const appName = useSettingsStore((s) => s.appName);
  const notes = useAnnotationsStore((s) => s.notes);
  const includeJournalText = usePrefsStore((s) => s.includeJournalText);
  const setIncludeJournalText = usePrefsStore((s) => s.setIncludeJournalText);
  const journal = useMindStore((s) => s.entries);
  const customFields = useLogStore((s) => s.customFields);
  const activeTags = useMindStore((s) => s.activeTags);
  const doseMarks = useDosesStore((s) => s.marks);
  const input: ReportInput = {
    profile,
    appName: displayName(appName),
    start: startDate,
    end: endOfDay(endDate),
    sections,
    entries,
    customFields,
    meals,
    labs,
    notes,
    mind: {
      journal: journal.map((j) => ({ profileID: j.profileID, date: j.date, slot: SLOT_LABEL[j.slot] ?? j.slot, text: j.text, tags: j.tags })),
      tags: Object.entries(activeTags).flatMap(([profileID, labels]) => labels.map((label) => ({ profileID, label }))),
    },
    prep: { checkedTopics: labs.checkedTopics, prepNotes: labs.prepNotes },
    includeJournalText,
    doses: doseMarks,
  };
  const slice = sliceInput(input);
  const days = Math.max(0, daysBetween(startDate, endDate) + 1);

  const w = unitSpec('weight', undefined, profile.units, 1);
  const weights = numbersFor(slice.entries, 'weight');
  const bf = numbersFor(slice.entries, 'body_fat');
  const sleep = avg(slice.entries.map((e) => e.sleepHours).filter((v): v is number => typeof v === 'number'));
  const ahi = avg(numbersFor(slice.entries, 'ahi'));
  const fast = avg(slice.entries.map((e) => e.fastingHours).filter((v): v is number => typeof v === 'number'));
  const screen = avg(numbersFor(slice.entries, 'screen_time'));
  const activeMeds = labs.meds.filter((m) => m.profileID === profile.id && isActiveMed(m)).length;
  const markerCount = PANELS.reduce((n, p) => {
    const latest = panelResults(labs.results, profile.id, p.id)[0];
    if (!latest) return n;
    return n + markersFor(p.id, labs.customMarkers, profile.id).filter((mk) => latest.values[mk.key] !== undefined).length;
  }, 0);

  const noteCount = notesInRange(input).length;
  const mood = avg(numbersFor(slice.entries, 'mh_mood'));
  const mindDays = new Set(slice.entries.filter((e) => Object.keys(e.values).some((k) => k.startsWith('mh_'))).map((e) => dayKey(e.measuredAt))).size;
  const journalCount = journalInRange(input).length;
  const hydrationDays = dailyHydration(slice.entries);
  const avgFluid = hydrationAvg(hydrationDays, (d) => d.fluids).value;
  const fl = unitSpec('fluid', undefined, profile.units);

  const summaries = {
    body: [weights.length ? `${trimNumber(w.toDisplay(weights[weights.length - 1]), 1)} ${w.label}` : '—', bf.length ? `${trimNumber(bf[bf.length - 1], 1)}% BF` : 'no BF'],
    sleep: [sleep !== undefined ? `${trimNumber(sleep, 1)} h` : '—', ahi !== undefined ? `AHI ${trimNumber(ahi, 1)}` : 'no AHI'],
    fasting: [fast !== undefined ? fmtHoursMinutes(fast) : '—', 'avg fasting'],
    meds: [`${activeMeds} active`, 'tracked'],
    vision: ['Screen time', screen !== undefined ? `~${trimNumber(screen, 0)} h/day` : '—'],
    labs: [`${markerCount} markers`, 'tracked'],
    notes: [noteCount === 1 ? '1 note' : `${noteCount} notes`, 'in range'],
    hydration: [avgFluid !== undefined ? `${trimNumber(fl.toDisplay(avgFluid), fl.digits)} ${fl.label}/day` : '—', `${hydrationDays.length} ${hydrationDays.length === 1 ? 'day' : 'days'} logged`],
    mental: [mood !== undefined ? `Mood ${trimNumber(mood, 1)}` : '—', `${mindDays} ${mindDays === 1 ? 'day' : 'days'} rated · ${journalCount} journal`],
  };

  const anySection = Object.values(sections).some(Boolean);

  const makePDF = async (): Promise<File | null> => {
    const { uri } = await Print.printToFileAsync({ html: buildReportHTML(input) });
    const dest = new File(Paths.cache, `${fileStem()}-${profile.name}-${stamp()}.pdf`);
    if (dest.exists) dest.delete();
    new File(uri).move(dest);
    setLastPDF(dest);
    return dest;
  };

  const run = async (kind: NonNullable<typeof busy>, task: () => Promise<void>) => {
    if (busy) return;
    setBusy(kind);
    try {
      await task();
    } catch (e) {
      Alert.alert('Something went wrong', e instanceof Error ? e.message : 'The export could not be completed.');
    } finally {
      setBusy(null);
    }
  };

  const generatePDF = () =>
    run('pdf', async () => {
      if (!(await unlock('Unlock to create your health report'))) return;
      const f = await makePDF();
      if (!f) return;
      Presets.System.notificationSuccess();
      await share(f, 'application/pdf', 'com.adobe.pdf');
    });

  const sharePDF = () =>
    run('share', async () => {
      if (!(await unlock('Unlock to share your health report'))) return;
      const f = lastPDF?.exists ? lastPDF : await makePDF();
      if (!f) return;
      await share(f, 'application/pdf', 'com.adobe.pdf');
    });

  const snapshot = (name: string) => {
    const payload = { app: 'vital-baselines', version: 2, schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), stores: readAllStores() };
    return writeTemp(name, JSON.stringify(payload, null, 2));
  };

  const exportJSON = () =>
    run('json', async () => {
      if (!(await unlock('Unlock to back up your data'))) return;
      const f = snapshot(`${fileStem()}-backup-${stamp()}.json`);
      Presets.System.notificationSuccess();
      await share(f, 'application/json', 'public.json');
    });

  const transfer = () =>
    run('transfer', async () => {
      if (!(await unlock('Unlock to transfer your data'))) return;
      const f = snapshot(`${fileStem()}-transfer-${stamp()}.json`);
      Presets.System.notificationSuccess();
      await share(f, 'application/json', 'public.json');
      Alert.alert(
        'Before you wipe this phone',
        `Open ${f.name} on the new device and restore it there. Check the record counts match before you erase anything here.`,
      );
    });

  const exportCSV = () =>
    run('csv', async () => {
      if (!(await unlock('Unlock to export your data'))) return;
      const f = writeTemp(`${fileStem()}-${profile.name}-${stamp()}.csv`, buildCSV(input));
      Presets.System.notificationSuccess();
      await share(f, 'text/csv', 'public.comma-separated-values-text');
    });

  const restore = () =>
    run('restore', async () => {
      if (!(await unlock('Unlock to restore a backup'))) return;
      const picked = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
      if (picked.canceled || !picked.assets[0]) return;
      const text = await new File(picked.assets[0].uri).text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        Alert.alert('Not a backup file', 'That file is not a Vital Baselines JSON backup.');
        return;
      }
      const stores = (parsed as { app?: string; stores?: Record<string, unknown> })?.stores;
      if (!['vital-ledger', 'vital-baselines'].includes((parsed as { app?: string })?.app ?? '') || !stores) {
        Alert.alert('Not a backup file', 'That file is not a Vital Baselines JSON backup.');
        return;
      }
      const when = (parsed as { exportedAt?: string }).exportedAt;
      const schema = (parsed as { schemaVersion?: number }).schemaVersion;
      if (typeof schema === 'number' && schema > SCHEMA_VERSION) {
        Alert.alert('Update the app first', `This backup was made with data schema v${schema}. This copy of the app reads up to v${SCHEMA_VERSION}. Update the app, then restore again.`);
        return;
      }
      const counts = countRecords(stores)
        .map((c) => `${c.label}: ${c.count}`)
        .join('\n');
      const keptNote = stores['vl-mind'] === undefined ? '\n\nNot in this backup, kept as is: Journal' : '';
      confirmDelete({
        title: 'Replace everything with this backup?',
        message: `All profiles, logs, meals, labs and settings on this phone will be replaced with the backup${when ? ` from ${new Date(when).toLocaleDateString()}` : ''}. A safety copy of your current data is saved first.\n\nSchema: v${schema ?? 'older'} (this app v${SCHEMA_VERSION})\nBackup contains:\n${counts}${keptNote}`,
        confirmLabel: 'Restore',
        onConfirm: () => {
          writeSafetyBackup('Before restore');
          writeAllStores(stores);
          void Promise.all([
            useProfileStore.persist.rehydrate(),
            useLogStore.persist.rehydrate(),
            useNutritionStore.persist.rehydrate(),
            useLabsStore.persist.rehydrate(),
            usePrefsStore.persist.rehydrate(),
            useWearablesStore.persist.rehydrate(),
            useSettingsStore.persist.rehydrate(),
            useSelectionStore.persist.rehydrate(),
            useAnnotationsStore.persist.rehydrate(),
            useMindStore.persist.rehydrate(),
            useDosesStore.persist.rehydrate(),
            useCliniciansStore.persist.rehydrate(),
            useRemindersStore.persist.rehydrate(),
          ]).then(() => {
            // Older backups have no clinicians or reminders; drop any left under profiles the backup doesn't have.
            const ids = useProfileStore.getState().profiles.map((p) => p.id);
            useCliniciansStore.getState().keepProfiles(ids);
            useRemindersStore.getState().keepProfiles(ids);
            Presets.System.notificationSuccess();
            Alert.alert('Backup restored', 'Your data has been restored from the backup.');
          });
        },
      });
    });

  const toggleLock = async (on: boolean) => {
    if (!on) {
      const ok = await unlock('Unlock to turn off export protection');
      if (ok) setLock(false);
      return;
    }
    const [hardware, enrolled] = await Promise.all([LocalAuthentication.hasHardwareAsync(), LocalAuthentication.isEnrolledAsync()]);
    if (!hardware || !enrolled) {
      Alert.alert('Set up device unlock first', 'Add Face ID, a fingerprint or a passcode in your phone settings, then turn this on.');
      return;
    }
    const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Confirm to protect your exports', cancelLabel: 'Cancel' });
    if (!res.success) return;
    Presets.System.notificationSuccess();
    setLock(true);
  };

  return {
    preset,
    setPreset,
    startDate,
    endDate,
    setStart,
    setEnd,
    days,
    sections,
    available,
    toggleSection,
    summaries,
    anySection,
    busy,
    hasPDF: Boolean(lastPDF),
    generatePDF,
    sharePDF,
    exportJSON,
    transfer,
    exportCSV,
    restore,
    lockEnabled,
    toggleLock,
    includeJournalText,
    setIncludeJournalText,
  };
}
