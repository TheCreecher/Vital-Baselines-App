import type { Room, Suggestion, SuggestionCandidate } from '@/features/nutrition/types/cookbook';
import type { Nutrients, Targets } from '@/features/nutrition/types/nutrition';
import { goalOf } from '@/features/nutrition/utils/ceilings';
import { fiberOf } from '@/features/nutrition/utils/net-carbs';
import { LIMIT_KEYS } from '@/features/nutrition/utils/metric-catalog';

const MACRO_KEYS = new Set(['calories', 'protein', 'carbs', 'netCarbs', 'fat', 'fiber']);

/** A macro or micro amount from a nutrient set; net carbs come from the caller's rule. */
export function amountOf(n: Nutrients, key: string, netCarbs: (n: Nutrients) => number): number {
  if (key === 'calories') return n.calories;
  if (key === 'protein') return n.protein;
  if (key === 'carbs') return n.carbs;
  if (key === 'fat') return n.fat;
  if (key === 'fiber') return fiberOf(n);
  if (key === 'netCarbs') return netCarbs(n);
  return n.micros?.[key] ?? 0;
}

/**
 * What is left of the day against the person's own Targets & Ceilings. Calories and net carbs use the
 * ceiling when one is set, otherwise the target; protein is what is left to reach its target.
 * Every ceiling (macro or micro) and every limit-type micro target is a hard edge.
 */
export function roomFor(consumed: Nutrients, targets: Targets, netCarbs: (n: Nutrients) => number): Room {
  const left = (key: string): number | undefined => {
    const g = goalOf(targets, 'macro', key);
    const edge = g.ceiling ?? g.target;
    return edge > 0 ? edge - amountOf(consumed, key, netCarbs) : undefined;
  };
  const ceilings: Record<string, number> = {};
  for (const [key, cap] of Object.entries(targets.upper ?? {})) {
    if (!(cap > 0) || key === 'calories' || key === 'netCarbs') continue;
    ceilings[key] = cap - amountOf(consumed, key, netCarbs);
  }
  for (const key of LIMIT_KEYS) {
    const t = targets.micros?.[key] ?? 0;
    if (t > 0 && ceilings[key] === undefined) ceilings[key] = t - amountOf(consumed, key, netCarbs);
  }
  const protein = goalOf(targets, 'macro', 'protein').target;
  return {
    calories: left('calories'),
    netCarbs: left('netCarbs'),
    protein: protein > 0 ? Math.max(0, protein - consumed.protein) : undefined,
    ceilings,
  };
}

export interface SuggestOptions {
  netCarbs: (n: Nutrients) => number;
  /** Library category name, recipe category or tag, lower case. 'all' or undefined keeps everything. */
  group?: string;
  source?: 'all' | 'library' | 'cookbook';
  limit?: number;
  /** Display name for a ceiling key ("sodium" → "Sodium"). */
  labelOf?: (key: string) => string;
}

const r0 = (n: number) => Math.round(n);

/** Why nothing shows when the day has no room left, or undefined when there is room. */
export function noRoomReason(room: Room): string | undefined {
  if (room.calories !== undefined && room.calories <= 0) return 'The calorie target for this day is already reached.';
  if (room.netCarbs !== undefined && room.netCarbs < 0) return 'The net carb target for this day is already passed.';
  return undefined;
}

/**
 * Library entries and recipes (one serving) that fit the room left, ranked by how much of the protein
 * left they cover, then how often they were logged in this slot, then name. Same inputs, same order.
 */
export function suggest(candidates: SuggestionCandidate[], room: Room, opts: SuggestOptions): Suggestion[] {
  const group = opts.group && opts.group !== 'all' ? opts.group.toLowerCase() : undefined;
  const label = opts.labelOf ?? ((k: string) => k);
  const fits: Suggestion[] = [];
  for (const c of candidates) {
    if (opts.source && opts.source !== 'all' && c.source !== opts.source) continue;
    if (group && !c.groups.includes(group)) continue;
    const n = c.nutrients;
    const kcal = n.calories;
    const net = opts.netCarbs(n);
    if (room.calories !== undefined && kcal > room.calories) continue;
    if (room.netCarbs !== undefined && net > room.netCarbs) continue;
    const over = Object.entries(room.ceilings).find(([key, leftAmount]) => amountOf(n, key, opts.netCarbs) > leftAmount);
    if (over) continue;
    const proteinFit = room.protein !== undefined && room.protein > 0 ? Math.min(n.protein, room.protein) / room.protein : Math.min(n.protein, 60) / 60;
    const calorieUse = room.calories !== undefined && room.calories > 0 ? kcal / room.calories : 0;
    const score = proteinFit * 100 + Math.min(c.slotUses, 5) * 4 + calorieUse * 10;
    const parts: string[] = [];
    if (room.calories !== undefined) parts.push(`${r0(room.calories)} kcal`);
    if (room.protein !== undefined && room.protein > 0) parts.push(`${r0(room.protein)} g protein`);
    if (parts.length === 0 && room.netCarbs !== undefined) parts.push(`${r0(room.netCarbs)} g net carbs`);
    const capKeys = Object.keys(room.ceilings).filter((k) => !MACRO_KEYS.has(k) || k === 'fat' || k === 'carbs');
    let reason = parts.length > 0 ? `Fits remaining ${parts.join(' and ')}` : 'No daily targets set, so this is sorted by protein';
    if (capKeys.length > 0 && parts.length > 0) reason += `, under your ${capKeys.slice(0, 2).map(label).join(' and ')} ceiling${capKeys.length > 1 ? 's' : ''}`;
    const detail = [`${r0(kcal)} kcal`, `${r0(n.protein)} g protein`, `${r0(net)} g net carbs`, `${r0(n.fat)} g fat`].join(' · ');
    fits.push({ candidate: c, reason, detail, score });
  }
  fits.sort((a, b) => b.score - a.score || a.candidate.name.localeCompare(b.candidate.name) || a.candidate.id.localeCompare(b.candidate.id));
  return fits.slice(0, opts.limit ?? 20);
}
