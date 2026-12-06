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
  /** Optional upper bounds (macro or micro key → amount). */
  upper?: Record<string, number>;
  plan?: NutritionPlan;
  metabolic?: MetabolicInputs;
}

export type PlanMode = 'carbCap' | 'weight' | 'split' | 'custom';
export type WeightBasis = 'current' | 'goal' | 'lean';
export type BodyProfile = 'male' | 'female' | 'custom';
export type BMRFormula = 'mifflin' | 'katch';
export type GoalOffset = 'cut' | 'maintain' | 'gain';

export interface NutritionPlan {
  mode: PlanMode;
  presetID: string;
  /** Hard-carb-cap: net carb grams. */
  carbCap: number;
  /** Protein share of the calories left after carbs (carb-cap) or of total (split). */
  proteinPct: number;
  fatPct: number;
  carbPct: number;
  /** Weight-anchored. */
  proteinPerKg: number;
  basis: WeightBasis;
  satFatCap: boolean;
  addedSugarCap: boolean;
}

export interface MetabolicInputs {
  /** Centimetres, kilograms, years. Stored metric, shown in the profile's units. */
  heightCm?: number;
  weightKg?: number;
  goalWeightKg?: number;
  age?: number;
  bodyFatPct?: number;
  profile: BodyProfile;
  /** Multiplier: 1.2, 1.375, 1.55, 1.725 or 1.9. */
  activity: number;
  formula: BMRFormula;
  goal: GoalOffset;
  /** kcal added to TDEE (negative for a cut). */
  offset: number;
}

export interface LifestylePreset {
  id: string;
  name: string;
  mode: PlanMode;
  note: string;
  carbCap?: number;
  proteinPct?: number;
  fatPct?: number;
  carbPct?: number;
  kcalRange?: [number, number];
  softCap?: number;
  foodNotes?: string[];
}

export interface MicroDef {
  key: string;
  label: string;
  unit: string;
  hint?: string;
}

export interface CustomMicro extends MicroDef {
  profileID: string;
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
  customMicros: CustomMicro[];
  addCustomMicro: (profileID: string, label: string, unit: string) => string;
  removeCustomMicro: (key: string) => void;
}

/** The metabolic inputs as editable strings, in the profile's own units. */
export interface MetabolicForm {
  height: string;
  weight: string;
  goalWeight: string;
  age: string;
  bodyFat: string;
  offset: string;
  profile: BodyProfile;
  activity: number;
  formula: BMRFormula;
  goal: GoalOffset;
}

/** Which of the profile's units are imperial: weight in lb, length in inches. */
export interface Imperial {
  w: boolean;
  h: boolean;
}

/** Daily-target choices made while creating a profile; turned into Targets when the profile is saved. */
export interface TargetsDraft {
  goal: GoalOffset;
  formula: BMRFormula;
  bodyFatPct?: number;
  presetID: string;
}
