import { useState } from 'react';

import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { ParsedRow, ReviewState, UnmatchedLine } from '@/features/nutrition/types/parse';
import { buildAliasIndex } from '@/features/nutrition/utils/parse/aliases';
import { activeRows, assemble, initialReview } from '@/features/nutrition/utils/parse/parse-result';
import { labelTextOf, parseLineAs, parseText } from '@/features/nutrition/utils/parse/parse-text';

/**
 * Everything the review sheet shows and changes. The text is read once when the sheet opens;
 * a remembered "Map to…" alias applies to the next paste, so the rows on screen never shift.
 */
export function usePasteReview(text: string, profileID: string) {
  const setPasteAlias = useNutritionStore((s) => s.setPasteAlias);
  const [index] = useState(() => {
    const st = useNutritionStore.getState();
    return buildAliasIndex(
      st.customMicros.filter((c) => c.profileID === profileID),
      st.pasteAliases?.[profileID] ?? {},
    );
  });
  const [result] = useState(() => parseText(text, index));
  const [review, setReview] = useState<ReviewState>(() => initialReview(result));
  const [extra, setExtra] = useState<ParsedRow[]>([]);
  const [mapped, setMapped] = useState<Record<string, string>>({});

  const patch = <K extends keyof ReviewState>(key: K, value: ReviewState[K]) => setReview((r) => ({ ...r, [key]: value }));
  const patchIn = (key: 'edits' | 'excluded' | 'conflictPick' | 'formPick' | 'dvConvert', id: string, value: string | boolean | undefined) =>
    setReview((r) => {
      const next: Record<string, string | boolean> = { ...r[key] };
      if (value === undefined) delete next[id];
      if (value !== undefined) next[id] = value;
      return { ...r, [key]: next };
    });

  const printed = [...result.rows.filter((r) => !r.derived), ...extra];
  const live = activeRows(result, review, extra, index.targets);
  const derived = live.filter((r) => r.derived);
  const conflictKeys = [...new Set(printed.filter((r) => r.badges.includes('conflict')).map((r) => r.key))];
  const plain = printed.filter((r) => !r.badges.includes('conflict'));
  const conflicts = conflictKeys.map((key) => ({ key, rows: printed.filter((r) => r.key === key && r.badges.includes('conflict')) }));
  const unmatched = result.unmatched.filter((u) => mapped[u.id] === undefined);
  const out = assemble(result, review, extra, index.targets);

  /** Read an unmatched line as the picked metric. Returns false when the line has no amount to read. */
  const mapLine = (u: UnmatchedLine, key: string, remember: boolean): boolean => {
    const row = parseLineAs(u.line, key, index, result.columns);
    if (!row) return false;
    setExtra((x) => [...x, { ...row, id: `map_${u.id}` }]);
    setMapped((m) => ({ ...m, [u.id]: key }));
    const alias = labelTextOf(u.line);
    if (remember && alias !== '') setPasteAlias(profileID, alias, key);
    return true;
  };

  return {
    result,
    review,
    targets: index.targets,
    plain,
    conflicts,
    derived,
    unmatched,
    out,
    setColumn: (id: string) => patch('column', id),
    setMultiplier: (m: number) => patch('multiplier', m),
    setEdit: (id: string, value: string | undefined) => patchIn('edits', id, value),
    toggleExcluded: (id: string) => patchIn('excluded', id, review.excluded[id] ? undefined : true),
    pickConflict: (key: string, id: string) => patchIn('conflictPick', key, id),
    pickForm: (id: string, form: string) => patchIn('formPick', id, form),
    toggleDV: (id: string) => patchIn('dvConvert', id, review.dvConvert[id] ? undefined : true),
    mapLine,
  };
}
