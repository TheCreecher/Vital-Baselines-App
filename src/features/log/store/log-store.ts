import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Draft, LogEntry, LogState } from '@/features/log/types/log';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import { editArchived, removeArchivedWhere } from '@/lib/archive';
import { sqliteStorage } from '@/lib/db';
import { uid } from '@/lib/uid';

const emptyDraft = (): Draft => ({ measuredAt: null, values: {}, tags: [] });

function draftOf(drafts: Record<string, Draft>, profileID: string): Draft {
  return drafts[profileID] ?? emptyDraft();
}

export function latestEntryWith(entries: LogEntry[], profileID: string, key: string): LogEntry | undefined {
  let best: LogEntry | undefined;
  for (const e of entries) {
    if (e.profileID !== profileID) continue;
    if (e.values[key] === undefined || e.values[key] === '') continue;
    if (!best || e.measuredAt > best.measuredAt) best = e;
  }
  return best;
}

export const useLogStore = create<LogState>()(
  persist(
    (set, get) => ({
      entries: [],
      drafts: {},
      customFields: [],
      customTags: [],
      celebratedStreak: {},
      measureCadence: {},
      setMeasureCadence: (profileID, c) => set({ measureCadence: { ...get().measureCadence, [profileID]: c } }),
      edemaChecks: {},
      setEdemaChecks: (profileID, n) => set({ edemaChecks: { ...get().edemaChecks, [profileID]: Math.min(5, Math.max(2, Math.round(n))) } }),
      nodeCadence: {},
      setNodeCadence: (profileID, familyID, c) => set({ nodeCadence: { ...get().nodeCadence, [`${profileID}:${familyID}`]: c } }),
      setDraftValue: (profileID, key, value) => {
        const d = draftOf(get().drafts, profileID);
        const values = { ...d.values };
        if (value === undefined || value === '') {
          delete values[key];
        } else {
          values[key] = value;
        }
        set({ drafts: { ...get().drafts, [profileID]: { ...d, values } } });
      },
      setDraftMeta: (profileID, patch) => {
        const d = draftOf(get().drafts, profileID);
        set({ drafts: { ...get().drafts, [profileID]: { ...d, ...patch } } });
      },
      toggleTag: (profileID, tag) => {
        const d = draftOf(get().drafts, profileID);
        const tags = d.tags.includes(tag) ? d.tags.filter((x) => x !== tag) : [...d.tags, tag];
        set({ drafts: { ...get().drafts, [profileID]: { ...d, tags } } });
      },
      copyPrevious: (profileID, keys) => {
        const d = draftOf(get().drafts, profileID);
        const values = { ...d.values };
        for (const key of keys) {
          const prev = latestEntryWith(get().entries, profileID, key);
          if (prev) values[key] = prev.values[key];
        }
        set({ drafts: { ...get().drafts, [profileID]: { ...d, values } } });
      },
      dailyForm: {},
      setDailyForm: (profileID, keys) => set({ dailyForm: { ...get().dailyForm, [profileID]: [...new Set(keys)] } }),
      saveDraft: (profileID, opts = {}) => {
        const d = draftOf(get().drafts, profileID);
        const scoped = opts.keys !== undefined;
        const picked = scoped ? (opts.keys ?? []).filter((k) => d.values[k] !== undefined && d.values[k] !== '') : Object.keys(d.values);
        const withTags = (scoped ? Boolean(opts.tags) : true) && d.tags.length > 0;
        const hasSession = d.sleepHours !== undefined || d.timeInBedHours !== undefined || d.wakeAt !== undefined || d.bedAt !== undefined;
        // A scoped save takes the session (sleep, wake, bed) only when asked, so it lands on one entry, not every form.
        const withSession = (scoped ? Boolean(opts.session) : true) && hasSession;
        if (picked.length === 0 && !withTags && !withSession) return null;
        const measuredAt = d.measuredAt ?? opts.defaultAt ?? new Date().toISOString();
        const stampedAt = new Date().toISOString();
        const lastMealAt = d.lastMealAt ?? opts.lastMealFallback;
        const fastingHours = lastMealAt
          ? Math.max(0, (new Date(measuredAt).getTime() - new Date(lastMealAt).getTime()) / 3_600_000)
          : undefined;
        const entry: LogEntry = {
          id: uid('e'),
          profileID,
          measuredAt,
          ...(withSession ? { wakeAt: d.wakeAt, bedAt: d.bedAt, sleepHours: d.sleepHours, timeInBedHours: d.timeInBedHours } : {}),
          lastMealAt,
          fastingHours,
          values: Object.fromEntries(picked.map((k) => [k, d.values[k]])),
          tags: withTags ? d.tags : [],
          ...(opts.section ? { section: opts.section } : {}),
          createdAt: stampedAt,
          updatedAt: stampedAt,
        };
        const rest = { ...d.values };
        for (const k of picked) delete rest[k];
        const left: Draft = withSession
          ? { ...d, values: rest, tags: withTags ? [] : d.tags, sleepHours: undefined, timeInBedHours: undefined, wakeAt: undefined, bedAt: undefined }
          : { ...d, values: rest, tags: withTags ? [] : d.tags };
        const drafts = { ...get().drafts };
        const empty = Object.keys(left.values).length === 0 && left.tags.length === 0 && left.sleepHours === undefined && left.wakeAt === undefined;
        if (empty) delete drafts[profileID];
        if (!empty) drafts[profileID] = left;
        set({ entries: [...get().entries, entry], drafts });
        return entry;
      },
      saveSection: (profileID, sectionID, keys, _lastMealFallback, defaultAt) => {
        const d = draftOf(get().drafts, profileID);
        const picked = keys.filter((k) => d.values[k] !== undefined && d.values[k] !== '');
        const withTags = sectionID === 'energy' && d.tags.length > 0;
        if (picked.length === 0 && !withTags) return null;
        const values = Object.fromEntries(picked.map((k) => [k, d.values[k]]));
        // Sleep and fasting hours belong to the session, so they stay for the master save instead of repeating per section.
        const entry: LogEntry = {
          id: uid('e'),
          profileID,
          measuredAt: d.measuredAt ?? defaultAt ?? new Date().toISOString(),
          values,
          tags: withTags ? d.tags : [],
          section: sectionID,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        const rest = { ...d.values };
        for (const k of picked) delete rest[k];
        const left: Draft = { ...d, values: rest, tags: withTags ? [] : d.tags };
        const drafts = { ...get().drafts };
        const empty = Object.keys(left.values).length === 0 && left.tags.length === 0 && left.sleepHours === undefined;
        if (empty) delete drafts[profileID];
        if (!empty) drafts[profileID] = left;
        set({ entries: [...get().entries, entry], drafts });
        return entry;
      },
      updateEntry: (id, values) => {
        const kept = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined && v !== ''));
        const updatedAt = new Date().toISOString();
        const edit = (e: LogEntry): LogEntry | null => (Object.keys(kept).length === 0 && e.tags.length === 0 ? null : { ...e, values: kept, updatedAt });
        if (!get().entries.some((e) => e.id === id)) {
          const { toHot } = editArchived<LogEntry>('entries', (e) => e.id === id, edit);
          if (toHot.length > 0) set({ entries: [...get().entries, ...toHot] });
          return;
        }
        const next = get().entries.flatMap((e) => {
          if (e.id !== id) return [e];
          const edited = edit(e);
          return edited ? [edited] : [];
        });
        set({ entries: next });
      },
      deleteEntry: (id) => {
        if (!get().entries.some((e) => e.id === id)) removeArchivedWhere<LogEntry>('entries', (e) => e.id === id);
        set({ entries: get().entries.filter((e) => e.id !== id) });
      },
      addCustomField: (profileID, input) => {
        const id = `custom_${uid('f')}`;
        set({ customFields: [...get().customFields, { ...input, id, profileID }] });
        useSelectionStore.getState().enable(profileID, [id]);
        return id;
      },
      removeCustomField: (id) => set({ customFields: get().customFields.filter((f) => f.id !== id) }),
      addCustomTag: (tag) => {
        if (get().customTags.includes(tag)) return;
        set({ customTags: [...get().customTags, tag] });
      },
      markCelebrated: (profileID) => set({ celebratedStreak: { ...get().celebratedStreak, [profileID]: true } }),
    }),
    { name: 'vl-log', storage: createJSONStorage(() => sqliteStorage) },
  ),
);

export function useDraft(profileID: string): Draft {
  return useLogStore((s) => s.drafts[profileID]) ?? EMPTY;
}

const EMPTY: Draft = emptyDraft();

export function profileEntries(entries: LogEntry[], profileID: string): LogEntry[] {
  return entries.filter((e) => e.profileID === profileID).sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
}

export function averageOver(entries: LogEntry[], days: number, pick: (e: LogEntry) => number | undefined): number | undefined {
  const cutoff = Date.now() - days * 86_400_000;
  const vals = entries
    .filter((e) => new Date(e.measuredAt).getTime() >= cutoff)
    .map(pick)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (vals.length === 0) return undefined;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

/** Consecutive calendar days with at least one entry, counting back from today (or yesterday). */
export function loggingStreak(entries: LogEntry[]): number {
  const days = new Set(entries.map((e) => new Date(e.measuredAt).toDateString()));
  const cursor = new Date();
  if (!days.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(cursor.toDateString())) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
