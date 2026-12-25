import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { CustomMarker, LabResult, LabsState, MarkerDef, PanelID, Range } from '@/features/labs/types/labs';
import { MARKERS } from '@/features/labs/utils/lab-catalog';
import { useDosesStore } from '@/features/doses/store/doses-store';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import { sqliteStorage } from '@/lib/db';
import { uid } from '@/lib/uid';

export const useLabsStore = create<LabsState>()(
  persist(
    (set, get) => ({
      results: [],
      ranges: {},
      customMarkers: [],
      meds: [],
      conditions: [],
      topics: [],
      checkedTopics: {},
      prepNotes: {},
      pins: {},
      retakes: {},
      setPin: (profileID, panelID, markerKey) => {
        const mine = { ...(get().pins[profileID] ?? {}) };
        if (markerKey === null) delete mine[panelID];
        else mine[panelID] = markerKey;
        set({ pins: { ...get().pins, [profileID]: mine } });
      },
      setRetake: (profileID, panelID, date) => {
        const mine = { ...(get().retakes[profileID] ?? {}) };
        if (date === null) delete mine[panelID];
        else mine[panelID] = date;
        set({ retakes: { ...get().retakes, [profileID]: mine } });
      },
      updateResult: (id, patch) =>
        set({ results: get().results.map((r) => (r.id === id ? { ...r, ...patch, id: r.id, profileID: r.profileID, updatedAt: new Date().toISOString() } : r)) }),
      updateReport: (reportID, patch) => {
        const clean: { date?: string; labName?: string; orderingClinician?: string; collectedAt?: string } = {};
        if (patch.date !== undefined) clean.date = patch.date;
        if (patch.labName !== undefined) clean.labName = patch.labName.trim() || undefined;
        if (patch.orderingClinician !== undefined) clean.orderingClinician = patch.orderingClinician.trim() || undefined;
        if (patch.collectedAt !== undefined) clean.collectedAt = patch.collectedAt.trim() || undefined;
        set({ results: get().results.map((r) => (r.reportID === reportID ? { ...r, ...clean, updatedAt: new Date().toISOString() } : r)) });
      },
      setPrepNotes: (profileID, text) => set({ prepNotes: { ...get().prepNotes, [profileID]: text } }),
      addResult: (r) => {
        const id = uid('lr');
        const now = new Date().toISOString();
        set({ results: [...get().results, { ...r, id, createdAt: now, updatedAt: now }] });
        return id;
      },
      deleteResult: (id) => set({ results: get().results.filter((r) => r.id !== id) }),
      setRange: (profileID, key, range) => {
        const mine = { ...(get().ranges[profileID] ?? {}), [key]: range };
        set({ ranges: { ...get().ranges, [profileID]: mine } });
      },
      addCustomMarker: (marker) => {
        const key = `cm_${uid('k')}`;
        set({ customMarkers: [...get().customMarkers, { ...marker, key, panelID: 'custom' }] });
        useSelectionStore.getState().enable(marker.profileID, ['panel:custom']);
        return key;
      },
      removeCustomMarker: (key) => set({ customMarkers: get().customMarkers.filter((c) => c.key !== key) }),
      upsertMed: (med) => {
        if (med.id) {
          set({ meds: get().meds.map((x) => (x.id === med.id ? { ...x, ...med, id: x.id, updatedAt: new Date().toISOString() } : x)) });
          return;
        }
        const now = new Date().toISOString();
        set({ meds: [...get().meds, { ...med, id: uid('med'), createdAt: now, updatedAt: now }] });
      },
      deleteMed: (id) => {
        set({ meds: get().meds.filter((x) => x.id !== id) });
        useDosesStore.getState().clearMed(id);
      },
      upsertCondition: (c) => {
        if (c.id) {
          set({ conditions: get().conditions.map((x) => (x.id === c.id ? { ...x, ...c, id: x.id, updatedAt: new Date().toISOString() } : x)) });
          return;
        }
        const now = new Date().toISOString();
        set({ conditions: [...get().conditions, { ...c, id: uid('cond'), createdAt: now, updatedAt: now }] });
      },
      deleteCondition: (id) => set({ conditions: get().conditions.filter((x) => x.id !== id) }),
      addTopic: (profileID, text) =>
        set({ topics: [...get().topics, { id: uid('t'), profileID, text, icon: 'message-text-outline' }] }),
      deleteTopic: (id) => set({ topics: get().topics.filter((t) => t.id !== id) }),
      toggleChecked: (id) => set({ checkedTopics: { ...get().checkedTopics, [id]: !get().checkedTopics[id] } }),
    }),
    { name: 'vl-labs', storage: createJSONStorage(() => sqliteStorage) },
  ),
);

export function markersFor(panelID: PanelID, custom: CustomMarker[], profileID: string): MarkerDef[] {
  if (panelID === 'custom') return custom.filter((c) => c.profileID === profileID);
  return MARKERS.filter((mk) => mk.panelID === panelID);
}

export function effectiveRange(marker: MarkerDef, overrides: Record<string, Range> | undefined): Range {
  const o = overrides?.[marker.key];
  return { low: o?.low ?? marker.low, high: o?.high ?? marker.high };
}

function hasRange(r: Range | undefined): r is Range {
  return r !== undefined && (r.low !== undefined || r.high !== undefined || (r.text ?? '').trim() !== '');
}

/**
 * The range a result is judged against. A range printed on that report wins as written, one-sided
 * ranges included; otherwise each bound falls back to the person's override, then the catalog.
 */
export function resolveRange(marker: MarkerDef, result: LabResult | undefined, overrides: Record<string, Range> | undefined): Range & { fromReport?: boolean } {
  const ref = result?.refs?.[marker.key];
  if (hasRange(ref)) return { ...ref, fromReport: true };
  return effectiveRange(marker, overrides);
}

export function panelResults(results: LabResult[], profileID: string, panelID: PanelID): LabResult[] {
  return results
    .filter((r) => r.profileID === profileID && r.panelID === panelID)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export type RangeStatus = 'Below Range' | 'Within Range' | 'Above Range';

export function statusOf(value: number, range: Range): RangeStatus {
  if (range.low !== undefined && (range.lowInclusive === false ? value <= range.low : value < range.low)) return 'Below Range';
  if (range.high !== undefined && (range.highInclusive === false ? value >= range.high : value > range.high)) return 'Above Range';
  return 'Within Range';
}
