export type MealImage = 'oats-banana' | 'chicken-rice' | 'protein-oats' | 'chicken-bowl' | 'greek-yogurt';

export interface Nutrients {
  calories: number;
  protein: number;
  carbs: number;
  fiberSoluble: number;
  fiberInsoluble: number;
  fat: number;
  /** Total fiber as printed on a label. When present it wins over soluble + insoluble. */
  fiberTotal?: number;
  /** Micronutrient key → amount in the catalog unit. */
  micros: Record<string, number>;
}

export type MealSource = 'manual' | 'paste' | 'ocr' | 'recipe' | 'plan' | 'quick' | 'repeat';
export type MealFlag = 'rough' | 'converted' | 'derived';

/** What one serving was when the meal was logged, so a multiplier can be re-applied later. */
export interface ServingInfo {
  label?: string;
  grams?: number;
  ml?: number;
  multiplier: number;
  /** One serving's nutrients (1x), so the multiplier can be changed later without re-reading the label. */
  base?: Nutrients;
}

export interface Meal extends Nutrients {
  id: string;
  profileID: string;
  slotID: string;
  name: string;
  eatenAt: string;
  notes?: string;
  image?: MealImage;
  createdAt?: string;
  updatedAt?: string;
  source?: MealSource;
  serving?: ServingInfo;
  flags?: MealFlag[];
  /** Set on entries logged from the Drinks Tracker: the whole entry's volume, not one serving's. */
  drink?: DrinkInfo;
}

export type DrinkKind = 'water' | 'sparkling' | 'flavored_water' | 'water_based' | 'coffee_tea' | 'soda' | 'sports_energy' | 'juice' | 'mixer' | 'alcohol' | 'other';

export interface DrinkInfo {
  kind: DrinkKind;
  /** Fluid ounces. On a meal it is the whole entry; on a preset it is one serving. */
  volumeOz: number;
  /** Counts toward the water and water-based target. */
  waterBased: boolean;
  /** Alcohol by volume, percent, as printed or typed. */
  abv?: number;
  /** A combined entry of mixed drinks: the fl oz that were water-based. Wins over waterBased. */
  waterOz?: number;
}

export type VolumeUnit = 'oz' | 'ml';

/** The drink fields on a review card or the log sheet, as typed. Volume is one serving. */
export interface DrinkDraft {
  volume: string;
  unit: VolumeUnit;
  kind: DrinkKind;
  waterBased: boolean;
  abv: string;
}

/** A day's drinks: total fluid across everything, and the part that counts as water-based. */
export interface DrinkDay {
  totalOz: number;
  waterOz: number;
  count: number;
  /** Fluids from older Hydration entries, already inside the totals. */
  legacyOz: number;
}

export interface DrinkExtras {
  volumeOz?: number;
  abv?: number;
  kind: DrinkKind;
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
  /** A saved drink; volume is one serving. Saved drinks stay out of the food preset lists. */
  drink?: DrinkInfo;
  createdAt?: string;
  updatedAt?: string;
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
  /** Drinks Tracker target for water and water-based drinks, fl oz. */
  drinks?: { waterOz: number };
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

export type Tier = 'primary' | 'secondary';
export type SugarAlcoholMode = 'none' | 'all' | 'byType';

export interface NetCarbRule {
  subtractFiber: boolean;
  sugarAlcohols: SugarAlcoholMode;
  /** Share of each sugar alcohol subtracted, 0–1. other covers every polyol not named and an untyped total. */
  rates: { erythritol: number; allulose: number; other: number };
}

export interface MetricDef extends MicroDef {
  kind: 'macro' | 'micro';
  group: string;
  tier: Tier;
  aliases: string[];
  /** Calculated from other values rather than typed. */
  derived?: boolean;
}

export type IngredientSource = 'manual' | 'paste' | 'preset' | 'ocr';

/** One ingredient of a recipe. Its nutrients are what this amount adds to the whole recipe. */
export interface RecipeIngredient extends Nutrients {
  id: string;
  name: string;
  amount?: number;
  unit?: string;
  source?: IngredientSource;
  flags?: MealFlag[];
}

export interface Recipe {
  id: string;
  profileID: string;
  name: string;
  ingredients: RecipeIngredient[];
  /** How many servings the whole recipe makes. */
  servings: number;
  notes?: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export type PlanStatus = 'planned' | 'logged' | 'skipped';
export type PlanSourceKind = 'recipe' | 'preset' | 'manual';

/**
 * A meal prepared ahead on the planner. Kept apart from meals on purpose: nothing planned or skipped
 * counts toward a day's totals, ceilings, the fasting timer, Dashboard, Charts or Reports.
 */
export interface PlannedMeal {
  id: string;
  profileID: string;
  /** dayKey of the planned day. */
  date: string;
  slotID: string;
  name: string;
  sourceKind: PlanSourceKind;
  recipeID?: string;
  savedID?: string;
  servings: number;
  /** One serving's nutrients; the planned amount is this times servings. */
  nutrients: Nutrients;
  status: PlanStatus;
  /** The meal logged from this plan. */
  mealID?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type RecipeInput = Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>;
export type PlanInput = Omit<PlannedMeal, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'mealID'>;

export interface NutritionState {
  meals: Meal[];
  recipes: Recipe[];
  addRecipe: (recipe: RecipeInput) => string;
  updateRecipe: (id: string, patch: Partial<RecipeInput>) => void;
  deleteRecipe: (id: string) => void;
  plans: PlannedMeal[];
  addPlan: (plan: PlanInput) => string;
  updatePlan: (id: string, patch: Partial<Omit<PlannedMeal, 'id' | 'createdAt'>>) => void;
  deletePlan: (id: string) => void;
  /** Logs the plan as a real meal at the given time, marks it logged and links the two. Returns the meal id. */
  logPlan: (id: string, eatenAt: Date, slotID?: string) => string | undefined;
  netCarbRule: NetCarbRule;
  /** profileID → metric key (macro:x or micro:x) → tier the user picked. Missing keys use the catalog default. */
  tiers: Record<string, Record<string, Tier>>;
  setNetCarbRule: (rule: NetCarbRule) => void;
  setTier: (profileID: string, key: string, tier: Tier) => void;
  resetTiers: (profileID: string) => void;
  renameSaved: (id: string, name: string) => void;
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
  /** Saves a preset directly (Quick Paste). Returns the id; an existing preset of the same name is replaced. */
  addSaved: (saved: Omit<SavedMeal, 'id'>) => string;
  deleteSaved: (id: string) => void;
  /** profileID → pasted label text (lowercase) → metric key, saved from "Map to…". */
  pasteAliases: Record<string, Record<string, string>>;
  setPasteAlias: (profileID: string, alias: string, key: string) => void;
  removePasteAlias: (profileID: string, alias: string) => void;
  setTargets: (profileID: string, targets: Targets) => void;
  customMicros: CustomMicro[];
  addCustomMicro: (profileID: string, label: string, unit: string) => string;
  removeCustomMicro: (key: string) => void;
  /** The Drinks Tracker help notice was dismissed. It stays one tap away under the info button. */
  drinksHelpHidden?: boolean;
  setDrinksHelpHidden: (on: boolean) => void;
  /** The Nutrition tour was finished or skipped, so it no longer opens on its own. It can still be replayed. */
  nutritionTourDone?: boolean;
  setNutritionTourDone: (done: boolean) => void;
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
