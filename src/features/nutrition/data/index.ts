import type { Recipe } from '@/features/nutrition/types/nutrition';
import { FOOD_LIBRARY } from '@/features/nutrition/data/food-library';
import { COFFEE_BREAKFAST_SEED } from '@/features/nutrition/data/seed-coffee-breakfast';
import { DRINKS_SUPPLEMENTS_SEED } from '@/features/nutrition/data/seed-drinks-supplements';
import { FAST_CASUAL_SEED } from '@/features/nutrition/data/seed-fast-casual';
import { FAST_FOOD_SEED } from '@/features/nutrition/data/seed-fast-food';
import { MCDONALDS_SEED } from '@/features/nutrition/data/seed-mcdonalds';
import { PERKINS_SEED } from '@/features/nutrition/data/seed-perkins';
import { PIZZA_SEED } from '@/features/nutrition/data/seed-pizza';
import { SIT_DOWN_SEED } from '@/features/nutrition/data/seed-sit-down';
import type { FoodLibraryItem, SourceConfidence } from '@/features/nutrition/data/types';

export { FOOD_LIBRARY } from '@/features/nutrition/data/food-library';
export { itemNutrients } from '@/features/nutrition/data/helpers';
export { COFFEE_BREAKFAST_SEED } from '@/features/nutrition/data/seed-coffee-breakfast';
export { DRINKS_SUPPLEMENTS_SEED } from '@/features/nutrition/data/seed-drinks-supplements';
export { FAST_CASUAL_SEED } from '@/features/nutrition/data/seed-fast-casual';
export { FAST_FOOD_SEED } from '@/features/nutrition/data/seed-fast-food';
export { MCDONALDS_SEED } from '@/features/nutrition/data/seed-mcdonalds';
export { PERKINS_SEED } from '@/features/nutrition/data/seed-perkins';
export { PIZZA_SEED } from '@/features/nutrition/data/seed-pizza';
export { SIT_DOWN_SEED } from '@/features/nutrition/data/seed-sit-down';
export type { FoodLibraryItem, SourceConfidence } from '@/features/nutrition/data/types';

/** Every built-in row: everyday foods, the imported chain rows, and the (empty) drinks/supplements seed. */
export const ALL_FOOD_LIBRARY: FoodLibraryItem[] = [
  ...FOOD_LIBRARY,
  ...MCDONALDS_SEED,
  ...PERKINS_SEED,
  ...FAST_FOOD_SEED,
  ...FAST_CASUAL_SEED,
  ...PIZZA_SEED,
  ...SIT_DOWN_SEED,
  ...COFFEE_BREAKFAST_SEED,
  ...DRINKS_SUPPLEMENTS_SEED,
];

export type LibraryGroup = 'food' | 'sodas' | 'energy-drinks' | 'supplements' | 'fast-food' | 'restaurants' | 'recipes';

export const LIBRARY_GROUPS: { id: LibraryGroup; label: string }[] = [
  { id: 'food', label: 'Food' },
  { id: 'sodas', label: 'Sodas' },
  { id: 'energy-drinks', label: 'Energy Drinks' },
  { id: 'supplements', label: 'Supplements' },
  { id: 'fast-food', label: 'Fast Food' },
  { id: 'restaurants', label: 'Restaurants' },
  { id: 'recipes', label: 'Recipes' },
];

const FAST_FOOD_IDS = new Set(
  [...MCDONALDS_SEED, ...FAST_FOOD_SEED, ...FAST_CASUAL_SEED, ...PIZZA_SEED].map((item) => item.id),
);
const RESTAURANT_IDS = new Set(
  [...PERKINS_SEED, ...SIT_DOWN_SEED, ...COFFEE_BREAKFAST_SEED].map((item) => item.id),
);

const SODA_RE = /\b(?:cola|coke|sprite|root beer|dr\.?\s*pepper|mtn dew|mountain dew|baja blast|hi-c|vanilla swirl|dirty dr pepper)\b/i;
const ENERGY_RE = /\b(?:energy drink|red bull|monster|rockstar|bang|celsius|ghost)\b/i;
const SUPPLEMENT_RE = /\bsupplement(?:s)?\b/i;

/** Whether a drink row reads as a soda (soft drink / fountain drink). */
export function isSodaDrink(item: FoodLibraryItem): boolean {
  return !!item.isDrink && SODA_RE.test(item.name);
}

/** Whether a drink row reads as an energy drink. No such rows exist in the current seed. */
export function isEnergyDrink(item: FoodLibraryItem): boolean {
  return !!item.isDrink && ENERGY_RE.test(item.name);
}

/** Whether a row belongs to the supplements group. No such rows exist in the current seed. */
export function isSupplementItem(item: FoodLibraryItem): boolean {
  return SUPPLEMENT_RE.test(item.category) || SUPPLEMENT_RE.test(item.section ?? '');
}

/** Pure group filter. `recipes` is profile-scoped and lives in the nutrition store, so it returns no library rows. */
export function filterByGroup(items: FoodLibraryItem[], group: LibraryGroup): FoodLibraryItem[] {
  if (group === 'food') return items.filter((item) => !item.isDrink && !item.chain);
  if (group === 'sodas') return items.filter(isSodaDrink);
  if (group === 'energy-drinks') return items.filter(isEnergyDrink);
  if (group === 'supplements') return items.filter(isSupplementItem);
  if (group === 'fast-food') return items.filter((item) => FAST_FOOD_IDS.has(item.id));
  if (group === 'restaurants') return items.filter((item) => RESTAURANT_IDS.has(item.id));
  return [];
}

/** The profile's own recipes, sorted by name. Recipes never enter the static library. */
export function recipesForProfile(recipes: Recipe[], profileID: string): Recipe[] {
  return recipes.filter((recipe) => recipe.profileID === profileID).sort((a, b) => a.name.localeCompare(b.name));
}

/** Rows for one chain, matched without case sensitivity. `all` returns the list unchanged. */
export function filterByChain(items: FoodLibraryItem[], chain: string): FoodLibraryItem[] {
  if (chain === 'all') return items;
  const want = chain.trim().toLowerCase();
  return items.filter((item) => (item.chain ?? '').toLowerCase() === want);
}

/** Every chain name present in the list, sorted. */
export function listChains(items: FoodLibraryItem[] = ALL_FOOD_LIBRARY): string[] {
  return [...new Set(items.map((item) => item.chain).filter((chain): chain is string => !!chain))].sort((a, b) => a.localeCompare(b));
}

/** Rows whose confidence tag matches. `all` returns the list unchanged. */
export function filterByConfidence(items: FoodLibraryItem[], confidence: SourceConfidence | 'all'): FoodLibraryItem[] {
  if (confidence === 'all') return items;
  return items.filter((item) => item.sourceConfidence === confidence);
}

/** Free-text search across item name, chain, category, section, serving label and notes. */
export function searchFoodLibrary(items: FoodLibraryItem[], query: string): FoodLibraryItem[] {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return items;
  return items.filter((item) => {
    const haystack = [item.name, item.chain ?? '', item.category, item.section ?? '', item.servingLabel ?? '', item.notes ?? '']
      .join(' ')
      .toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });
}
