import { itemNutrients } from '@/features/nutrition/data/helpers';
import type { FoodLibraryItem } from '@/features/nutrition/data/types';

export type { FoodLibraryItem } from '@/features/nutrition/data/types';

const n = (calories: number, protein: number, carbs: number, fat: number, fiber: number, micros: Record<string, number> = {}) =>
  itemNutrients(calories, protein, carbs, fat, fiber, micros);

/**
 * Common foods with one-serving values from standard food-composition tables. Kept out of
 * storage: the library reads them directly, so they never bloat a backup or a restore.
 */
export const FOOD_LIBRARY: FoodLibraryItem[] = [
  // Protein
  { id: 'fl-chicken-breast', name: 'Chicken breast, cooked', category: 'Protein', nutrients: n(165, 31, 0, 3.6, 0, { sodium: 74, potassium: 256 }) },
  { id: 'fl-chicken-thigh', name: 'Chicken thigh, cooked', category: 'Protein', nutrients: n(209, 26, 0, 11, 0, { sodium: 88, potassium: 223 }) },
  { id: 'fl-ground-beef-90', name: 'Ground beef 90% lean, cooked', category: 'Protein', nutrients: n(176, 20, 0, 10, 0, { sodium: 66, iron: 2.3, zinc: 4.8 }) },
  { id: 'fl-ground-beef-80', name: 'Ground beef 80% lean, cooked', category: 'Protein', nutrients: n(254, 17, 0, 20, 0, { sodium: 72, iron: 2.1, zinc: 4.4 }) },
  { id: 'fl-salmon', name: 'Salmon, cooked', category: 'Protein', nutrients: n(208, 20, 0, 13, 0, { sodium: 59, omega3: 1.8, vitamin_d: 13 }) },
  { id: 'fl-tuna-canned', name: 'Tuna, canned in water', category: 'Protein', nutrients: n(116, 26, 0, 0.8, 0, { sodium: 247, vitamin_d: 2 }) },
  { id: 'fl-shrimp', name: 'Shrimp, cooked', category: 'Protein', nutrients: n(99, 24, 0.2, 0.3, 0, { sodium: 111, iodine: 35 }) },
  { id: 'fl-egg', name: 'Egg, large', category: 'Protein', nutrients: n(72, 6.3, 0.4, 4.8, 0, { sodium: 71, cholesterol: 186, vitamin_d: 1.1, b12: 0.5 }) },
  { id: 'fl-egg-white', name: 'Egg white, large', category: 'Protein', nutrients: n(17, 3.6, 0.2, 0.1, 0, { sodium: 55 }) },
  { id: 'fl-turkey-breast', name: 'Turkey breast, roasted', category: 'Protein', nutrients: n(135, 30, 0, 1, 0, { sodium: 55, zinc: 1.7 }) },
  { id: 'fl-pork-loin', name: 'Pork loin, cooked', category: 'Protein', nutrients: n(143, 26, 0, 3.5, 0, { sodium: 57, b1: 0.9, zinc: 2.2 }) },
  { id: 'fl-tofu-firm', name: 'Tofu, firm', category: 'Protein', nutrients: n(144, 17, 3, 9, 2, { calcium: 683, iron: 2.7 }) },
  { id: 'fl-whey-scoop', name: 'Whey protein, 1 scoop', category: 'Protein', servingLabel: '1 scoop', sourceConfidence: 'verified', nutrients: n(120, 24, 3, 1.5, 0, { calcium: 130, sodium: 90 }) },
  { id: 'fl-bacon', name: 'Bacon, 2 slices', category: 'Protein', nutrients: n(87, 6, 0.2, 7, 0, { sodium: 380, sat_fat: 2.3 }) },
  { id: 'fl-deli-turkey', name: 'Deli turkey, 2 oz', category: 'Protein', nutrients: n(60, 12, 1, 1, 0, { sodium: 600 }) },

  // Dairy
  { id: 'fl-milk-whole', name: 'Milk, whole, 1 cup', category: 'Dairy', nutrients: n(149, 7.7, 12, 8, 0, { calcium: 276, vitamin_d: 3, b12: 1.1, potassium: 322 }) },
  { id: 'fl-milk-2pct', name: 'Milk, 2%, 1 cup', category: 'Dairy', nutrients: n(122, 8, 12, 4.8, 0, { calcium: 293, vitamin_d: 3, b12: 1.2, potassium: 342 }) },
  { id: 'fl-milk-skim', name: 'Milk, skim, 1 cup', category: 'Dairy', nutrients: n(83, 8.3, 12, 0.2, 0, { calcium: 299, vitamin_d: 3, b12: 1.3, potassium: 382 }) },
  { id: 'fl-greek-yogurt-plain', name: 'Greek yogurt, plain, 1 cup', category: 'Dairy', nutrients: n(146, 25, 9, 4, 0, { calcium: 260, b12: 1.5, potassium: 330 }) },
  { id: 'fl-greek-yogurt-nonfat', name: 'Greek yogurt, nonfat, 1 cup', category: 'Dairy', nutrients: n(133, 23, 9, 0.7, 0, { calcium: 250, b12: 1.4, potassium: 340 }) },
  { id: 'fl-cottage-cheese', name: 'Cottage cheese, 2%, 1 cup', category: 'Dairy', nutrients: n(183, 24, 11, 5, 0, { calcium: 214, sodium: 746, b12: 1.5 }) },
  { id: 'fl-cheddar', name: 'Cheddar cheese, 1 oz', category: 'Dairy', nutrients: n(113, 7, 0.4, 9, 0, { calcium: 201, sodium: 180, sat_fat: 5.3 }) },
  { id: 'fl-mozzarella', name: 'Mozzarella, part-skim, 1 oz', category: 'Dairy', nutrients: n(72, 6.9, 0.8, 4.5, 0, { calcium: 222, sodium: 175 }) },
  { id: 'fl-butter', name: 'Butter, 1 tbsp', category: 'Dairy', nutrients: n(102, 0.1, 0, 11.5, 0, { sodium: 2, sat_fat: 7.3 }) },
  { id: 'fl-cream-cheese', name: 'Cream cheese, 1 tbsp', category: 'Dairy', nutrients: n(51, 0.9, 0.8, 5, 0, { sodium: 46 }) },

  // Grains
  { id: 'fl-rice-white', name: 'White rice, cooked, 1 cup', category: 'Grains', nutrients: n(205, 4.3, 45, 0.4, 0.6, { iron: 1.9, b1: 0.3 }) },
  { id: 'fl-rice-brown', name: 'Brown rice, cooked, 1 cup', category: 'Grains', nutrients: n(216, 5, 45, 1.8, 3.5, { magnesium: 86, phosphorus: 150 }) },
  { id: 'fl-oats', name: 'Oats, rolled, 1/2 cup dry', category: 'Grains', nutrients: n(150, 5, 27, 3, 4, { iron: 1.7, magnesium: 60, phosphorus: 180 }) },
  { id: 'fl-bread-whole-wheat', name: 'Whole wheat bread, 1 slice', category: 'Grains', nutrients: n(81, 4, 14, 1.1, 2, { sodium: 144, iron: 1 }) },
  { id: 'fl-bread-white', name: 'White bread, 1 slice', category: 'Grains', nutrients: n(79, 2.7, 15, 1, 0.6, { sodium: 147, calcium: 30 }) },
  { id: 'fl-pasta', name: 'Pasta, cooked, 1 cup', category: 'Grains', nutrients: n(221, 8, 43, 1.3, 2.5, { iron: 1.8, selenium: 33 }) },
  { id: 'fl-quinoa', name: 'Quinoa, cooked, 1 cup', category: 'Grains', nutrients: n(222, 8, 39, 3.6, 5, { magnesium: 118, iron: 2.8, phosphorus: 281 }) },
  { id: 'fl-tortilla-flour', name: 'Flour tortilla, 8 inch', category: 'Grains', nutrients: n(144, 4, 24, 3.5, 1.5, { sodium: 350 }) },
  { id: 'fl-tortilla-corn', name: 'Corn tortilla, 6 inch', category: 'Grains', nutrients: n(52, 1.4, 11, 0.7, 1.5, { calcium: 40 }) },
  { id: 'fl-bagel', name: 'Bagel, plain, 1 medium', category: 'Grains', nutrients: n(289, 11, 56, 1.8, 2.3, { sodium: 430, iron: 3.6 }) },
  { id: 'fl-cereal-oat', name: 'Oat cereal, 1 cup', category: 'Grains', nutrients: n(102, 3, 20, 1.8, 3, { iron: 8, zinc: 3.8 }) },
  { id: 'fl-potato', name: 'Potato, baked, 1 medium', category: 'Grains', nutrients: n(161, 4.3, 37, 0.2, 3.8, { potassium: 926, vitamin_c: 17, b6: 0.5 }) },
  { id: 'fl-sweet-potato', name: 'Sweet potato, baked, 1 medium', category: 'Grains', nutrients: n(180, 4, 41, 0.3, 6.6, { potassium: 950, vitamin_a: 1920, vitamin_c: 24 }) },

  // Fruit
  { id: 'fl-banana', name: 'Banana, 1 medium', category: 'Fruit', nutrients: n(105, 1.3, 27, 0.4, 3.1, { potassium: 422, vitamin_c: 10, b6: 0.4 }) },
  { id: 'fl-apple', name: 'Apple, 1 medium', category: 'Fruit', nutrients: n(95, 0.5, 25, 0.3, 4.4, { vitamin_c: 8, potassium: 195 }) },
  { id: 'fl-orange', name: 'Orange, 1 medium', category: 'Fruit', nutrients: n(62, 1.2, 15, 0.2, 3.1, { vitamin_c: 70, potassium: 237, calcium: 52 }) },
  { id: 'fl-strawberries', name: 'Strawberries, 1 cup', category: 'Fruit', nutrients: n(49, 1, 12, 0.5, 3, { vitamin_c: 98, potassium: 220 }) },
  { id: 'fl-blueberries', name: 'Blueberries, 1 cup', category: 'Fruit', nutrients: n(84, 1.1, 21, 0.5, 3.6, { vitamin_c: 14, vitamin_k: 28 }) },
  { id: 'fl-grapes', name: 'Grapes, 1 cup', category: 'Fruit', nutrients: n(104, 1.1, 27, 0.2, 1.4, { vitamin_k: 22, potassium: 288 }) },
  { id: 'fl-avocado', name: 'Avocado, 1/2 medium', category: 'Fruit', nutrients: n(120, 1.5, 6.4, 11, 5, { potassium: 487, fiberTotal: 5, mono_fat: 7 }) },
  { id: 'fl-peach', name: 'Peach, 1 medium', category: 'Fruit', nutrients: n(59, 1.4, 14, 0.4, 2.3, { vitamin_c: 10, vitamin_a: 24 }) },
  { id: 'fl-pineapple', name: 'Pineapple, 1 cup', category: 'Fruit', nutrients: n(82, 0.9, 22, 0.2, 2.3, { vitamin_c: 79, manganese: 1.5 }) },

  // Vegetables
  { id: 'fl-broccoli', name: 'Broccoli, cooked, 1 cup', category: 'Vegetables', nutrients: n(55, 3.7, 11, 0.6, 5.1, { vitamin_c: 101, vitamin_k: 220, calcium: 62 }) },
  { id: 'fl-spinach', name: 'Spinach, raw, 2 cups', category: 'Vegetables', nutrients: n(14, 1.7, 2.2, 0.2, 1.4, { vitamin_k: 290, vitamin_a: 282, iron: 1.6, folate: 100 }) },
  { id: 'fl-kale', name: 'Kale, raw, 1 cup', category: 'Vegetables', nutrients: n(33, 2.9, 6, 0.6, 1.3, { vitamin_k: 550, vitamin_c: 80, calcium: 254 }) },
  { id: 'fl-carrot', name: 'Carrot, 1 medium', category: 'Vegetables', nutrients: n(25, 0.6, 6, 0.1, 1.7, { vitamin_a: 509, vitamin_k: 8 }) },
  { id: 'fl-bell-pepper', name: 'Bell pepper, red, 1 medium', category: 'Vegetables', nutrients: n(31, 1, 6, 0.3, 2.1, { vitamin_c: 128, vitamin_a: 157 }) },
  { id: 'fl-tomato', name: 'Tomato, 1 medium', category: 'Vegetables', nutrients: n(22, 1.1, 4.8, 0.2, 1.5, { vitamin_c: 14, potassium: 292, vitamin_a: 51 }) },
  { id: 'fl-cucumber', name: 'Cucumber, 1 cup sliced', category: 'Vegetables', nutrients: n(16, 0.7, 3.8, 0.1, 0.5, { vitamin_k: 17, potassium: 147 }) },
  { id: 'fl-lettuce', name: 'Lettuce, romaine, 2 cups', category: 'Vegetables', nutrients: n(16, 1.2, 3.1, 0.3, 2, { vitamin_k: 97, vitamin_a: 409, folate: 136 }) },
  { id: 'fl-green-beans', name: 'Green beans, cooked, 1 cup', category: 'Vegetables', nutrients: n(44, 2.4, 10, 0.4, 4, { vitamin_k: 43, vitamin_c: 18 }) },
  { id: 'fl-onion', name: 'Onion, 1 medium', category: 'Vegetables', nutrients: n(44, 1.2, 10, 0.1, 1.9, { vitamin_c: 12, potassium: 161 }) },
  { id: 'fl-mushrooms', name: 'Mushrooms, white, 1 cup', category: 'Vegetables', nutrients: n(15, 2.2, 2.3, 0.2, 0.7, { selenium: 9, potassium: 223 }) },
  { id: 'fl-corn', name: 'Corn, cooked, 1 cup', category: 'Vegetables', nutrients: n(132, 5, 29, 1.8, 3.6, { vitamin_c: 9, magnesium: 42 }) },
  { id: 'fl-peas', name: 'Peas, cooked, 1 cup', category: 'Vegetables', nutrients: n(134, 8.6, 25, 0.4, 8.8, { vitamin_c: 23, iron: 2.5, vitamin_k: 42 }) },

  // Fats, nuts and seeds
  { id: 'fl-olive-oil', name: 'Olive oil, 1 tbsp', category: 'Fats', nutrients: n(119, 0, 0, 13.5, 0, { mono_fat: 9.9, vitamin_e: 1.9, vitamin_k: 8 }) },
  { id: 'fl-peanut-butter', name: 'Peanut butter, 2 tbsp', category: 'Fats', nutrients: n(188, 8, 6, 16, 1.9, { potassium: 208, magnesium: 49, vitamin_e: 2.9 }) },
  { id: 'fl-almonds', name: 'Almonds, 1 oz', category: 'Fats', nutrients: n(164, 6, 6, 14, 3.5, { vitamin_e: 7.3, magnesium: 76, calcium: 76 }) },
  { id: 'fl-walnuts', name: 'Walnuts, 1 oz', category: 'Fats', nutrients: n(185, 4.3, 3.9, 18.5, 1.9, { omega3: 2.6, magnesium: 45, copper: 0.4 }) },
  { id: 'fl-chia', name: 'Chia seeds, 1 tbsp', category: 'Fats', nutrients: n(58, 2, 5, 3.7, 4.7, { calcium: 179, omega3: 1.8, magnesium: 95 }) },
  { id: 'fl-flax', name: 'Flaxseed, ground, 1 tbsp', category: 'Fats', nutrients: n(37, 1.3, 2, 3, 1.9, { omega3: 1.6, magnesium: 40 }) },
  { id: 'fl-hemp', name: 'Hemp hearts, 3 tbsp', category: 'Fats', nutrients: n(166, 9.5, 2.6, 14, 1.2, { magnesium: 210, iron: 2.4, zinc: 3 }) },

  // Snacks and drinks
  { id: 'fl-dark-chocolate', name: 'Dark chocolate, 70%, 1 oz', category: 'Snacks', nutrients: n(170, 2.2, 13, 12, 3.1, { iron: 3.4, magnesium: 64, copper: 0.5 }) },
  { id: 'fl-potato-chips', name: 'Potato chips, 1 oz', category: 'Snacks', nutrients: n(152, 2, 15, 10, 1.2, { sodium: 149, potassium: 339 }) },
  { id: 'fl-protein-bar', name: 'Protein bar, 1 bar', category: 'Snacks', nutrients: n(200, 20, 21, 7, 3, { sodium: 180, calcium: 150 }) },
  { id: 'fl-granola-bar', name: 'Granola bar, 1 bar', category: 'Snacks', nutrients: n(190, 4, 29, 7, 2, { sodium: 120, iron: 1.2 }) },
  { id: 'fl-coffee-black', name: 'Coffee, black, 1 cup', category: 'Drinks', servingLabel: '1 cup (8 fl oz)', volumeFlOz: 8, isDrink: true, sourceConfidence: 'verified', nutrients: n(2, 0.3, 0, 0, 0, { caffeine: 95, potassium: 116 }) },
  { id: 'fl-tea-black', name: 'Tea, black, 1 cup', category: 'Drinks', servingLabel: '1 cup (8 fl oz)', volumeFlOz: 8, isDrink: true, sourceConfidence: 'verified', nutrients: n(2, 0, 0.5, 0, 0, { caffeine: 47, potassium: 88 }) },
  { id: 'fl-orange-juice', name: 'Orange juice, 1 cup', category: 'Drinks', servingLabel: '1 cup (8 fl oz)', volumeFlOz: 8, isDrink: true, sourceConfidence: 'verified', nutrients: n(112, 1.7, 26, 0.5, 0.5, { vitamin_c: 124, potassium: 496, folate: 74 }) },
  { id: 'fl-cola', name: 'Cola, 12 fl oz', category: 'Drinks', servingLabel: '12 fl oz can', volumeFlOz: 12, isDrink: true, sourceConfidence: 'verified', nutrients: n(140, 0, 39, 0, 0, { sodium: 45, caffeine: 34 }) },
  { id: 'fl-sports-drink', name: 'Sports drink, 12 fl oz', category: 'Drinks', servingLabel: '12 fl oz bottle', volumeFlOz: 12, isDrink: true, sourceConfidence: 'verified', nutrients: n(80, 0, 21, 0, 0, { sodium: 160, potassium: 45 }) },
];
