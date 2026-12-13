import { create } from 'zustand';

import type { RecipeIngredient } from '@/features/nutrition/types/nutrition';
import type { ScanRequest } from '@/features/nutrition/types/scan';

/** Where the Planner should start when it opens with something to plan. */
export interface PlanRequest {
  recipeID?: string;
  servings?: number;
}

interface NutritionUIState {
  cookbookOpen: boolean;
  plannerOpen: boolean;
  groceryOpen: boolean;
  /** Ingredients read by Quick Paste or Scan label on the Nutrition screen, waiting for a recipe to be chosen. */
  pendingIngredients: RecipeIngredient[];
  /** Cookbook opened from "From recipe": picking a recipe goes straight to logging it. */
  cookbookForLog: boolean;
  planRequest: PlanRequest | null;
  /** Scan label is open while this is set. */
  scan: ScanRequest | null;
  openScan: (request: ScanRequest) => void;
  closeScan: () => void;
  openCookbook: (opts?: { forLog?: boolean; ingredients?: RecipeIngredient[] }) => void;
  closeCookbook: () => void;
  clearPendingIngredient: () => void;
  openPlanner: (request?: PlanRequest) => void;
  closePlanner: () => void;
  clearPlanRequest: () => void;
  openGrocery: () => void;
  closeGrocery: () => void;
}

/** Not persisted: which Nutrition overlay is open. */
export const useNutritionUIStore = create<NutritionUIState>()((set) => ({
  cookbookOpen: false,
  plannerOpen: false,
  groceryOpen: false,
  pendingIngredients: [],
  cookbookForLog: false,
  planRequest: null,
  scan: null,
  openScan: (request) => set({ scan: request }),
  closeScan: () => set({ scan: null }),
  openCookbook: (opts) => set({ cookbookOpen: true, cookbookForLog: opts?.forLog ?? false, pendingIngredients: opts?.ingredients ?? [] }),
  closeCookbook: () => set({ cookbookOpen: false, cookbookForLog: false, pendingIngredients: [] }),
  clearPendingIngredient: () => set({ pendingIngredients: [] }),
  openPlanner: (request) => set({ plannerOpen: true, planRequest: request ?? null }),
  closePlanner: () => set({ plannerOpen: false, planRequest: null }),
  clearPlanRequest: () => set({ planRequest: null }),
  openGrocery: () => set({ groceryOpen: true }),
  closeGrocery: () => set({ groceryOpen: false }),
}));
