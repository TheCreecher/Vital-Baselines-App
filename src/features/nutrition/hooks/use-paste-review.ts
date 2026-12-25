import { useState } from 'react';

import { aliasIndexFor } from '@/features/nutrition/hooks/use-multi-paste-review';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { CorrectionMemory, CorrectionSource } from '@/features/nutrition/types/nutrition';
import type { ParsedRow, ReviewState, UnmatchedLine } from '@/features/nutrition/types/parse';
import { compatibleUnits, correctionsFromReview, findCorrectionForLine, rememberedEdits } from '@/features/nutrition/utils/correction-memory';
import { activeRows, assemble, initialReview } from '@/features/nutrition/utils/parse/parse-result';
import { firstAmountOf, labelTextOf, parseLineAs, parseText } from '@/features/nutrition/utils/parse/parse-text';
import { mergeServing, parseServingLine, servingFromParen } from '@/features/nutrition/utils/parse/serving';
import type { PrintedUnit } from '@/features/nutrition/utils/parse/units';

/**
 * Everything the review sheet shows and changes. The text is read once when the sheet opens;
 * a remembered "Map to…" alias applies to the next paste, so the rows on screen never shift.
 */
export function usePasteReview(text: string, profileID: string, sourceType: CorrectionSource = 'paste') {
  const setPasteAlias = useNutritionStore((s) => s.setPasteAlias);
  const rememberCorrection = useNutritionStore((s) => s.rememberCorrection);
  const removeCorrection = useNutritionStore((s) => s.removeCorrection);
  const corrections = useNutritionStore((s) => s.corrections ?? []);
  const [index] = useState(() => aliasIndexFor(profileID));
  const [result, setResult] = useState(() => parseText(text, index));
  const [remembered] = useState(() => rememberedEdits(result, useNutritionStore.getState().corrections ?? [], { profileID, sourceType }));
  const [review, setReview] = useState<ReviewState>(() => ({ ...initialReview(result), edits: remembered.edits }));
  const [rememberedIDs, setRememberedIDs] = useState<Record<string, string>>(remembered.ids);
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
  const mapLine = (u: UnmatchedLine, key: string, remember: boolean, override?: { value: number; unit?: PrintedUnit }): boolean => {
    const target = index.targets.find((t) => t.key === key);
    if (!target) return false;
    if (override && !compatibleUnits(override.unit, target.unit)) return false;
    const row = parseLineAs(u.line, key, index, result.columns, override);
    if (!row) return false;
    setExtra((x) => [...x, { ...row, id: `map_${u.id}` }]);
    setMapped((m) => ({ ...m, [u.id]: key }));
    const alias = labelTextOf(u.line);
    if (remember && alias !== '') setPasteAlias(profileID, alias, key);
    if (remember && override) {
      const first = firstAmountOf(u.line);
      if (first) {
        rememberCorrection({
          rawSnippet: u.line,
          parsedValue: first.value,
          parsedUnit: first.unit ?? '',
          editedValue: override.value,
          editedUnit: override.unit ?? target.unit,
          canonicalKey: key,
          sourceType,
          profileID,
        });
      }
    }
    return true;
  };

  /** Read an unmatched line as serving info ("1 sandwich (226g)"). Returns false when it names no amount. */
  const servingLine = (u: UnmatchedLine): boolean => {
    const parsed = parseServingLine(u.line) ?? servingFromParen(u.line);
    if (!parsed) return false;
    setResult((r) => ({ ...r, serving: mergeServing(r.serving, parsed) }));
    setMapped((m) => ({ ...m, [u.id]: 'serving' }));
    return true;
  };

  /** Leave an unmatched line out of the review without mapping it. */
  const ignoreLine = (u: UnmatchedLine) => setMapped((m) => ({ ...m, [u.id]: 'ignored' }));

  /** A remembered correction offered for an unmatched line, when exactly one matches. */
  const rememberedFor = (u: UnmatchedLine): CorrectionMemory | undefined =>
    findCorrectionForLine(corrections, { snippet: u.line, sourceType, profileID });

  /** Apply a remembered correction to an unmatched line as a proposal (never silently). */
  const useRemembered = (u: UnmatchedLine, c: CorrectionMemory): boolean =>
    mapLine(u, c.canonicalKey, false, { value: c.editedValue, unit: c.editedUnit === '' ? undefined : (c.editedUnit as PrintedUnit) });

  /** Drop a remembered correction and its prefilled edit. */
  const undoRemembered = (rowID: string) => {
    const id = rememberedIDs[rowID];
    if (!id) return;
    removeCorrection(id);
    setRememberedIDs((m) => {
      const next = { ...m };
      delete next[rowID];
      return next;
    });
    patchIn('edits', rowID, undefined);
  };

  /** Save the corrections made on this review before the meal is logged. */
  const recordCorrections = () => {
    for (const input of correctionsFromReview(result, review, { profileID, sourceType })) rememberCorrection(input);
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
    rememberedIDs,
    setColumn: (id: string) => patch('column', id),
    setMultiplier: (m: number) => patch('multiplier', m),
    setEdit: (id: string, value: string | undefined) => patchIn('edits', id, value),
    toggleExcluded: (id: string) => patchIn('excluded', id, review.excluded[id] ? undefined : true),
    pickConflict: (key: string, id: string) => patchIn('conflictPick', key, id),
    pickForm: (id: string, form: string) => patchIn('formPick', id, form),
    toggleDV: (id: string) => patchIn('dvConvert', id, review.dvConvert[id] ? undefined : true),
    mapLine,
    servingLine,
    ignoreLine,
    rememberedFor,
    useRemembered,
    undoRemembered,
    recordCorrections,
  };
}
