import { useState } from 'react';

import { addNutrients, type LiveItem, useMultiPasteReview } from '@/features/nutrition/hooks/use-multi-paste-review';
import type { CorrectionSource, DrinkDraft, DrinkInfo, MealFlag, Nutrients, VolumeUnit } from '@/features/nutrition/types/nutrition';
import { kindDef, ML_PER_OZ, parseDrinkExtras, stripDrinkTokens, toOz, fromOz, withAlcoholEstimate } from '@/features/nutrition/utils/drinks';
import type { AliasIndex } from '@/features/nutrition/utils/parse/aliases';
import type { SplitItem } from '@/features/nutrition/utils/parse/split-items';

/** One drink on the review: its parsed values plus the drink fields as typed. */
export interface DrinkLive extends LiveItem {
  draft: DrinkDraft;
  /** Fl oz of one serving as typed, or undefined when none is set. */
  perOz?: number;
  /** Whole entry: one serving × servings. */
  info: DrinkInfo;
  /** Nutrients with the alcohol estimate added when only ABV was given. */
  nutrients: LiveItem['out']['nutrients'];
  alcoholEstimated: boolean;
  /** Values typed by hand on the card; when present they replace the parsed ones. */
  manual?: Nutrients;
}

export function draftFor(name: string, text: string, unit: VolumeUnit, servingMl?: number): DrinkDraft {
  const x = parseDrinkExtras(name, text);
  const oz = x.volumeOz ?? (servingMl ? servingMl / ML_PER_OZ : undefined);
  return { volume: fromOz(oz, unit), unit, kind: x.kind, waterBased: kindDef(x.kind).waterBased, abv: x.abv === undefined ? '' : String(x.abv) };
}

export function infoFrom(draft: DrinkDraft, multiplier: number): { perOz?: number; info: DrinkInfo } {
  const perOz = toOz(draft.volume, draft.unit);
  const abv = Number(draft.abv.replace(',', '.'));
  const volumeOz = Math.round((perOz ?? 0) * multiplier * 100) / 100;
  return { perOz, info: { kind: draft.kind, volumeOz, waterBased: draft.waterBased, ...(draft.abv.trim() !== '' && Number.isFinite(abv) ? { abv } : {}) } };
}

/**
 * Several drinks (or one) read from a paste or a label photo. The nutrient parser reads each drink's
 * lines with the volume and ABV pieces taken out; those fill the drink fields instead.
 */
export function useDrinkReview(raw: SplitItem[], index: AliasIndex, unit: VolumeUnit, profileID: string, sourceType: CorrectionSource = 'drink') {
  const [stripped] = useState(() => raw.map((s) => ({ name: s.name, text: stripDrinkTokens(s.text) })));
  const r = useMultiPasteReview(stripped, index, { profileID, sourceType });
  const [drafts, setDrafts] = useState<Record<string, DrinkDraft>>(() =>
    Object.fromEntries(raw.map((s, i) => [`item${i}`, draftFor(s.name, s.text, unit, r.items[i]?.result.serving.ml)])),
  );
  const [manual, setManual] = useState<Record<string, Nutrients>>({});

  const items: DrinkLive[] = r.items.map((it) => {
    const draft = drafts[it.id] ?? { volume: '', unit, kind: 'other', waterBased: false, abv: '' };
    const { perOz, info } = infoFrom(draft, it.review.multiplier);
    const typed = manual[it.id];
    const est = withAlcoholEstimate(typed ?? it.out.nutrients, info);
    return { ...it, draft, perOz, info, nutrients: est.nutrients, alcoholEstimated: est.estimated, manual: typed };
  });
  // Plain water has no nutrients, so a drink counts once it has a volume or any value.
  const chosen = items.filter((it) => it.included && (it.out.count > 0 || it.manual !== undefined || it.info.volumeOz > 0));
  const combined = addNutrients(chosen.map((it) => it.nutrients));
  const combinedFlags = [...new Set(chosen.flatMap((it) => it.out.flags))] as MealFlag[];

  return {
    ...r,
    items,
    chosen,
    combined,
    combinedFlags,
    setDraft: (id: string, patch: Partial<DrinkDraft>) => setDrafts((d) => ({ ...d, [id]: { ...(d[id] ?? { volume: '', unit, kind: 'other', waterBased: false, abv: '' }), ...patch } })),
    setManual: (id: string, nutrients: Nutrients | undefined) =>
      setManual((m) => {
        const next = { ...m };
        if (nutrients === undefined) delete next[id];
        if (nutrients !== undefined) next[id] = nutrients;
        return next;
      }),
  };
}
