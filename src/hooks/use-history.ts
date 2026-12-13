import type { DoseMark } from '@/features/doses/types/doses';
import { useDosesStore } from '@/features/doses/store/doses-store';
import type { LogEntry } from '@/features/log/types/log';
import { useLogStore } from '@/features/log/store/log-store';
import type { Meal } from '@/features/nutrition/types/nutrition';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { archivedRows, needsArchive, useArchiveStore, type ArchiveKind } from '@/lib/archive';

const markKey = (m: DoseMark) => `${m.medID}|${m.profileID}|${m.day}|${m.slot}`;

const merged = new Map<string, { rev: number; hot: unknown[]; rows: unknown[] }>();

/** Live rows plus archived rows from `fromDay` on (null: all history). The live copy wins on a shared id. */
function withArchive<T>(kind: ArchiveKind, hot: T[], fromDay: string | null, rev: number, key: (r: T) => string): T[] {
  if (!needsArchive(fromDay)) return hot;
  const cacheKey = `${kind}|${fromDay ?? '*'}`;
  const hit = merged.get(cacheKey);
  if (hit && hit.rev === rev && hit.hot === hot) return hit.rows as T[];
  const live = new Set(hot.map(key));
  const rows = [...archivedRows<T>(kind, fromDay).filter((r) => !live.has(key(r))), ...hot];
  merged.set(cacheKey, { rev, hot, rows });
  return rows;
}

export function mealsFrom(fromDay: string | null): Meal[] {
  return withArchive('meals', useNutritionStore.getState().meals, fromDay, useArchiveStore.getState().rev, (m) => m.id);
}

export function entriesFrom(fromDay: string | null): LogEntry[] {
  return withArchive('entries', useLogStore.getState().entries, fromDay, useArchiveStore.getState().rev, (e) => e.id);
}

export function marksFrom(fromDay: string | null): DoseMark[] {
  return withArchive('marks', useDosesStore.getState().marks, fromDay, useArchiveStore.getState().rev, markKey);
}

/** Meals from `fromDay` on. Views that start inside the 90-day live window never read the archive. */
export function useMeals(fromDay: string | null): Meal[] {
  const hot = useNutritionStore((s) => s.meals);
  const rev = useArchiveStore((s) => s.rev);
  return withArchive('meals', hot, fromDay, rev, (m) => m.id);
}

export function useEntries(fromDay: string | null): LogEntry[] {
  const hot = useLogStore((s) => s.entries);
  const rev = useArchiveStore((s) => s.rev);
  return withArchive('entries', hot, fromDay, rev, (e) => e.id);
}

export function useMarks(fromDay: string | null): DoseMark[] {
  const hot = useDosesStore((s) => s.marks);
  const rev = useArchiveStore((s) => s.rev);
  return withArchive('marks', hot, fromDay, rev, markKey);
}
