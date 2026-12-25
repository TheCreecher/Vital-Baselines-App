import { useState } from 'react';

import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MealFlag, Nutrients } from '@/features/nutrition/types/nutrition';
import type { ParseResult, ReviewState } from '@/features/nutrition/types/parse';
import { type CorrectionCtx, correctionsFromReview, rememberedEdits } from '@/features/nutrition/utils/correction-memory';
import { type AliasIndex, buildAliasIndex } from '@/features/nutrition/utils/parse/aliases';
import { assemble, initialReview, type Assembled } from '@/features/nutrition/utils/parse/parse-result';
import { parseText } from '@/features/nutrition/utils/parse/parse-text';
import type { SplitItem } from '@/features/nutrition/utils/parse/split-items';

export interface ReviewItem {
  id: string;
  name: string;
  included: boolean;
  result: ParseResult;
  review: ReviewState;
}

export interface LiveItem extends ReviewItem {
  out: Assembled;
}

const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** Adds nutrients field by field, keeping micros as stored (no derived values folded in). */
export function addNutrients(list: Nutrients[]): Nutrients {
  const total: Nutrients = { calories: 0, protein: 0, carbs: 0, fat: 0, fiberSoluble: 0, fiberInsoluble: 0, micros: {} };
  let fiberTotal: number | undefined;
  for (const n of list) {
    total.calories = r3(total.calories + n.calories);
    total.protein = r3(total.protein + n.protein);
    total.carbs = r3(total.carbs + n.carbs);
    total.fat = r3(total.fat + n.fat);
    total.fiberSoluble = r3(total.fiberSoluble + n.fiberSoluble);
    total.fiberInsoluble = r3(total.fiberInsoluble + n.fiberInsoluble);
    if (n.fiberTotal !== undefined) fiberTotal = r3((fiberTotal ?? 0) + n.fiberTotal);
    for (const [k, v] of Object.entries(n.micros)) total.micros[k] = r3((total.micros[k] ?? 0) + v);
  }
  return fiberTotal === undefined ? total : { ...total, fiberTotal };
}

/** Several foods read from one paste: each keeps its own rows, serving count and include toggle. */
export function useMultiPasteReview(split: SplitItem[], index: AliasIndex, ctx?: CorrectionCtx) {
  const rememberCorrection = useNutritionStore((s) => s.rememberCorrection);
  const [items, setItems] = useState<ReviewItem[]>(() => {
    const list = useNutritionStore.getState().corrections ?? [];
    return split.map((s, i) => {
      const result = parseText(s.text, index);
      const remembered = ctx ? rememberedEdits(result, list, ctx) : { edits: {}, ids: {} };
      return { id: `item${i}`, name: s.name, included: true, result, review: { ...initialReview(result), edits: remembered.edits } };
    });
  });

  const patch = (id: string, change: (item: ReviewItem) => ReviewItem) => setItems((list) => list.map((it) => (it.id === id ? change(it) : it)));
  const patchReview = (id: string, change: (r: ReviewState) => ReviewState) => patch(id, (it) => ({ ...it, review: change(it.review) }));
  const toggleIn = (r: ReviewState, key: 'excluded' | 'dvConvert', rowID: string): ReviewState => {
    const next = { ...r[key] };
    if (next[rowID]) delete next[rowID];
    if (!r[key][rowID]) next[rowID] = true;
    return { ...r, [key]: next };
  };

  const live: LiveItem[] = items.map((it) => ({ ...it, out: assemble(it.result, it.review, [], index.targets) }));
  const chosen = live.filter((it) => it.included && it.out.count > 0);
  const combined = addNutrients(chosen.map((it) => it.out.nutrients));
  const combinedFlags = [...new Set(chosen.flatMap((it) => it.out.flags))] as MealFlag[];

  /** Save the corrections made on any card before the meal is logged. */
  const recordCorrections = () => {
    if (!ctx) return;
    for (const it of items) for (const input of correctionsFromReview(it.result, it.review, ctx)) rememberCorrection(input);
  };

  return {
    recordCorrections,
    items: live,
    chosen,
    combined,
    combinedFlags,
    targets: index.targets,
    setName: (id: string, name: string) => patch(id, (it) => ({ ...it, name })),
    toggleIncluded: (id: string) => patch(id, (it) => ({ ...it, included: !it.included })),
    setMultiplier: (id: string, multiplier: number) => patchReview(id, (r) => ({ ...r, multiplier })),
    setEdit: (id: string, rowID: string, value: string | undefined) =>
      patchReview(id, (r) => {
        const edits = { ...r.edits };
        if (value === undefined) delete edits[rowID];
        if (value !== undefined) edits[rowID] = value;
        return { ...r, edits };
      }),
    toggleExcluded: (id: string, rowID: string) => patchReview(id, (r) => toggleIn(r, 'excluded', rowID)),
    toggleDV: (id: string, rowID: string) => patchReview(id, (r) => toggleIn(r, 'dvConvert', rowID)),
    pickConflict: (id: string, key: string, rowID: string) => patchReview(id, (r) => ({ ...r, conflictPick: { ...r.conflictPick, [key]: rowID } })),
    pickForm: (id: string, rowID: string, form: string) => patchReview(id, (r) => ({ ...r, formPick: { ...r.formPick, [rowID]: form } })),
  };
}

/** The alias index both review modes read with: this profile's custom metrics and remembered "Map to…" aliases. */
export function aliasIndexFor(profileID: string): AliasIndex {
  const st = useNutritionStore.getState();
  return buildAliasIndex(
    st.customMicros.filter((c) => c.profileID === profileID),
    st.pasteAliases?.[profileID] ?? {},
  );
}
