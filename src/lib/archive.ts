import { create } from 'zustand';

import { deviceKV } from './db';
import { HOT_DAYS, hotCutoff, KINDS, listSegments, mutateArchived, readSegment, rehydrateRange, removeArchiveOf, type ArchiveKind, type Row } from './storage-core/archive';

export { HOT_DAYS, hotCutoff, type ArchiveKind } from './storage-core/archive';

/** Bumped on every archive write so screens reading archived rows recompute. Never persisted. */
export const useArchiveStore = create<{ rev: number; bump: () => void }>()((set) => ({
  rev: 0,
  bump: () => set((s) => ({ rev: s.rev + 1 })),
}));

const bump = () => useArchiveStore.getState().bump();

const reads = new Map<string, { rev: number; rows: Row[] }>();

/** Archived rows from `fromDay` (null for all history) onward, cached until the archive changes. */
export function archivedRows<T>(kind: ArchiveKind, fromDay: string | null): T[] {
  const rev = useArchiveStore.getState().rev;
  const key = `${kind}|${fromDay ?? '*'}`;
  const hit = reads.get(key);
  if (hit && hit.rev === rev) return hit.rows as T[];
  const rows = rehydrateRange(deviceKV, kind, fromDay, null);
  reads.set(key, { rev, rows });
  return rows as T[];
}

/** True when a view starting at `fromDay` reaches past the live window. */
export const needsArchive = (fromDay: string | null) => fromDay === null || fromDay < hotCutoff();

/**
 * Applies an edit to archived rows matching `match`. Returns the edited rows that now fall inside
 * the live window, which the calling store puts back into its own list.
 */
export function editArchived<T>(kind: ArchiveKind, match: (r: T) => boolean, fn: (r: T) => T | null): { found: number; toHot: T[] } {
  const res = mutateArchived(
    deviceKV,
    kind,
    (r) => match(r as T),
    (r) => fn(r as T) as Row | null,
    hotCutoff(),
  );
  if (res.found > 0) bump();
  return { found: res.found, toHot: res.toHot as T[] };
}

export function removeArchivedWhere<T>(kind: ArchiveKind, match: (r: T) => boolean): number {
  return editArchived<T>(kind, match, () => null).found;
}

export function clearArchive(kinds?: ArchiveKind[]): void {
  removeArchiveOf(deviceKV, kinds);
  bump();
}

/** Local day of the oldest archived row, or null when nothing is archived. */
export function earliestArchivedDay(kind: ArchiveKind): string | null {
  const first = listSegments(deviceKV, kind)[0];
  if (!first) return null;
  const days = readSegment(deviceKV, kind, first).rows.map(KINDS[kind].day).sort();
  return days[0] ?? null;
}

export function archivedCount(kind: ArchiveKind): number {
  return listSegments(deviceKV, kind).reduce((n, m) => n + readSegment(deviceKV, kind, m).rows.length, 0);
}

export const archiveBump = bump;
export const ARCHIVE_DAYS = HOT_DAYS;

/** Newest archived non-drink meal time for a profile, read from the newest segment back. The "last meal" fallback when nothing is live. */
export function latestArchivedMealAt(profileID: string): string | undefined {
  const months = listSegments(deviceKV, 'meals');
  for (let i = months.length - 1; i >= 0; i--) {
    let best: string | undefined;
    for (const r of readSegment(deviceKV, 'meals', months[i]).rows) {
      if (r.profileID !== profileID) continue;
      if (r.drink && Number(r.calories ?? 0) < 1) continue;
      const at = String(r.eatenAt);
      if (!best || at > best) best = at;
    }
    if (best) return best;
  }
  return undefined;
}
