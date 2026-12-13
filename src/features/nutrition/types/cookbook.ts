import type { Nutrients } from '@/features/nutrition/types/nutrition';

/** One line on the grocery list. Kept per profile in the nutrition store, so it is in every backup. */
export interface GroceryItem {
  id: string;
  profileID: string;
  name: string;
  quantity?: number;
  unit?: string;
  aisle?: string;
  checked: boolean;
  /** Where the line came from: "Chipotle chicken bowls", "Plan · Mon Dec 14", "Added by hand". */
  sourceLabel?: string;
  createdAt: string;
  updatedAt: string;
}

export type GroceryInput = Omit<GroceryItem, 'id' | 'profileID' | 'checked' | 'createdAt' | 'updatedAt'> & { checked?: boolean };

/** A parsed ingredient line: "1 1/2 cups rolled oats" → 1.5, cup, rolled oats. */
export interface IngredientLine {
  name: string;
  amount?: number;
  unit?: string;
  /** Per-ingredient nutrients when the import carried them. */
  nutrients?: Nutrients;
}

/** A recipe read from text or a file, shown for review before it is saved. */
export interface RecipeDraft {
  title: string;
  category?: string;
  tags: string[];
  prepMinutes?: number;
  cookMinutes?: number;
  servings: number;
  ingredients: IngredientLine[];
  steps: string[];
  /** Per-serving nutrients the text listed (a Nutrition section or a JSON nutrition object). */
  perServing?: Nutrients;
  notes?: string;
  /** Lines that could not be placed, shown on the review screen. */
  skipped: string[];
}

export interface PlanDraftItem {
  /** The slot as written: "Breakfast", "Meal 2". Matched to the profile's slots on review. */
  slotName?: string;
  name: string;
  servings: number;
  nutrients?: Nutrients;
}

export interface PlanDraftDay {
  /** The day as written: "Monday", "2026-12-15", "Day 2". */
  label: string;
  /** Resolved local day key, or undefined when the label could not be read as a day. */
  dayKey?: string;
  items: PlanDraftItem[];
}

export type UnitFamily = 'metricMass' | 'usMass' | 'metricVolume' | 'usVolume' | 'count';

export type SuggestionSource = 'library' | 'cookbook';

export interface SuggestionCandidate {
  id: string;
  source: SuggestionSource;
  name: string;
  /** One serving or one library entry. */
  nutrients: Nutrients;
  /** Library categories, recipe category and tags, lower case. */
  groups: string[];
  /** Times this was logged in the chosen slot before. */
  slotUses: number;
}

export interface Room {
  calories?: number;
  protein?: number;
  netCarbs?: number;
  fat?: number;
  /** Ceilings left: metric key (macro or micro) → amount left before the ceiling. */
  ceilings: Record<string, number>;
}

export interface Suggestion {
  candidate: SuggestionCandidate;
  /** Factual: what room this fits, e.g. "Fits remaining 420 kcal and 35 g protein". */
  reason: string;
  /** What one serving holds. */
  detail: string;
  score: number;
}
