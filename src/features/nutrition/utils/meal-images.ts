import type { ImageSourcePropType } from 'react-native';

import type { MealImage } from '@/features/nutrition/types/nutrition';

export const MEAL_IMAGES: Record<MealImage, ImageSourcePropType> = {
  'oats-banana': require('../../../../assets/images/meals/oats-banana.jpg'),
  'chicken-rice': require('../../../../assets/images/meals/chicken-rice.jpg'),
  'protein-oats': require('../../../../assets/images/meals/protein-oats.jpg'),
  'chicken-bowl': require('../../../../assets/images/meals/chicken-bowl.jpg'),
  'greek-yogurt': require('../../../../assets/images/meals/greek-yogurt.jpg'),
};

export const MEAL_IMAGE_KEYS = Object.keys(MEAL_IMAGES) as MealImage[];
