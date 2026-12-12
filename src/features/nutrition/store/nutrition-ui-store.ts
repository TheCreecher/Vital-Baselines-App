import { create } from 'zustand';

import type { RecipeIngredient } from '@/features/nutrition/types/nutrition';

/** Where the Planner should start when it opens with something to plan. */
export interface PlanRequest {
  recipeID?: string;
  servings?: number;
}

interface NutritionUIState {
  cookbookOpen: boolean;
  plannerOpen: boolean;
  /** An ingredient read by Quick Paste on the Nutrition screen, waiting for a recipe to be chosen. */
  pendingIngredient: RecipeIngredient | null;
  /** Cookbook opened from "From recipe": picking a recipe goes straight to logging it. */
  cookbookForLog: boolean;
  planRequest: PlanRequest | null;
  openCookbook: (opts?: { forLog?: boolean; ingredient?: RecipeIngredient }) => void;
  closeCookbook: () => void;
  clearPendingIngredient: () => void;
  openPlanner: (request?: PlanRequest) => void;
  closePlanner: () => void;
  clearPlanRequest: () => void;
}

/** Not persisted: which Nutrition overlay is open. */
export const useNutritionUIStore = create<NutritionUIState>()((set) => ({
  cookbookOpen: false,
  plannerOpen: false,
  pendingIngredient: null,
  cookbookForLog: false,
  planRequest: null,
  openCookbook: (opts) => set({ cookbookOpen: true, cookbookForLog: opts?.forLog ?? false, pendingIngredient: opts?.ingredient ?? null }),
  closeCookbook: () => set({ cookbookOpen: false, cookbookForLog: false, pendingIngredient: null }),
  clearPendingIngredient: () => set({ pendingIngredient: null }),
  openPlanner: (request) => set({ plannerOpen: true, planRequest: request ?? null }),
  closePlanner: () => set({ plannerOpen: false, planRequest: null }),
  clearPlanRequest: () => set({ planRequest: null }),
}));
