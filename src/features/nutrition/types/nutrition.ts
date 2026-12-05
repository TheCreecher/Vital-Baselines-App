export type MealImage = 'oats-banana' | 'chicken-rice' | 'protein-oats' | 'chicken-bowl' | 'greek-yogurt';

export interface Nutrients {
  calories: number;
  protein: number;
  carbs: number;
  fiberSoluble: number;
  fiberInsoluble: number;
  fat: number;
  /** Micronutrient key → amount in the catalog unit. */
  micros: Record<string, number>;
}

export interface Meal extends Nutrients {
  id: string;
  profileID: string;
  slotID: string;
  name: string;
  eatenAt: string;
  notes?: string;
  image?: MealImage;
}

export interface MealSlot {
  id: string;
  profileID: string;
  name: string;
  label: string;
  /** Minutes after midnight. */
  defaultMinutes: number;
  order: number;
}

export interface SavedMeal extends Nutrients {
  id: string;
  profileID: string;
  name: string;
  image?: MealImage;
}

export interface Targets {
  calories: number;
  protein: number;
  netCarbs: number;
  fat: number;
  fiber: number;
  micros: Record<string, number>;
}

export interface MicroDef {
  key: string;
  label: string;
  unit: string;
}

export interface NutritionState {
  meals: Meal[];
  slots: MealSlot[];
  saved: SavedMeal[];
  targets: Record<string, Targets>;
  addMeal: (meal: Omit<Meal, 'id'>) => string;
  updateMeal: (id: string, patch: Partial<Omit<Meal, 'id'>>) => void;
  deleteMeal: (id: string) => void;
  addSlot: (profileID: string, label: string) => void;
  renameSlot: (id: string, label: string) => void;
  deleteSlot: (id: string) => void;
  saveMealAsSaved: (mealID: string) => void;
  deleteSaved: (id: string) => void;
  setTargets: (profileID: string, targets: Targets) => void;
}
