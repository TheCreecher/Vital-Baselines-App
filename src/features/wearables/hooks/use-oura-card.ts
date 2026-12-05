import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useState } from 'react';
import { Alert } from 'react-native';

import { useLogStore } from '@/features/log/store/log-store';
import { ouraDays, useWearablesStore } from '@/features/wearables/store/wearables-store';
import type { OuraDay } from '@/features/wearables/types/wearables';
import { parseOuraFile } from '@/features/wearables/utils/oura-parse';

export function useOuraCard(profileID: string) {
  const all = useWearablesStore((s) => s.days);
  const info = useWearablesStore((s) => s.imports[profileID]);
  const importDays = useWearablesStore((s) => s.importDays);
  const clearOura = useWearablesStore((s) => s.clearOura);
  const setDraftValue = useLogStore((s) => s.setDraftValue);
  const setDraftMeta = useLogStore((s) => s.setDraftMeta);
  const [busy, setBusy] = useState(false);

  const days = ouraDays(all, profileID);
  const latest = days[days.length - 1];
  const week = days.slice(-7);
  const avg = (pick: (d: OuraDay) => number | undefined) => {
    const vals = week.map(pick).filter((v): v is number => typeof v === 'number');
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : undefined;
  };

  const runImport = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/csv', 'text/comma-separated-values', 'text/plain', '*/*'], multiple: true, copyToCacheDirectory: true });
      if (picked.canceled || picked.assets.length === 0) return;
      const merged = new Map<string, Omit<OuraDay, 'profileID'>>();
      const failed: string[] = [];
      for (const a of picked.assets) {
        try {
          parseOuraFile(await new File(a.uri).text(), a.name, merged);
        } catch {
          failed.push(a.name);
        }
      }
      const parsed = [...merged.values()].filter((d) => Object.keys(d).length > 1);
      if (parsed.length === 0) {
        Alert.alert('No Oura days found', 'Pick the sleep, readiness or activity JSON or CSV files from your Oura data export. Unzip the export first.');
        return;
      }
      const n = importDays(profileID, parsed, picked.assets.length);
      Alert.alert('Oura data imported', `${n} days added${failed.length ? `. Skipped ${failed.join(', ')}` : ''}.`);
    } finally {
      setBusy(false);
    }
  };

  const applyLatest = () => {
    if (!latest) return;
    if (latest.sleepHours !== undefined) setDraftMeta(profileID, { sleepHours: latest.sleepHours });
    if (latest.hrv !== undefined) setDraftValue(profileID, 'hrv', latest.hrv);
    if (latest.steps !== undefined) setDraftValue(profileID, 'steps', latest.steps);
  };

  return {
    days,
    latest,
    info,
    busy,
    runImport,
    applyLatest,
    avgHRV: avg((d) => d.hrv),
    avgReadiness: avg((d) => d.readiness),
    clear: () => clearOura(profileID),
  };
}
