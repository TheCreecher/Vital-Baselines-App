import type { OcrLine } from '../../../../modules/label-ocr';
import type { RecipeIngredient } from '@/features/nutrition/types/nutrition';

/** A rectangle in 0-1 of the photo, origin at the top left. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Photo {
  uri: string;
  width: number;
  height: number;
}

/** One printed line of the label: the OCR pieces that share a baseline, read left to right. */
export interface ScanRow {
  id: string;
  text: string;
  box: Box;
  lines: OcrLine[];
  /** Lowest confidence among its pieces. */
  confidence: number;
}

export type ScanWarningID = 'empty' | 'columns' | 'slant' | 'faint' | 'missing';

export interface ScanWarning {
  id: ScanWarningID;
  title: string;
  body: string;
}

/** Who opened Scan label and where the reviewed values go. */
export interface ScanRequest {
  mode: 'meal' | 'ingredient' | 'drink';
  profileID: string;
  slotID?: string;
  defaultAt?: Date;
  /** Ingredient mode: the recipe editor's add. */
  onIngredient?: (ingredients: RecipeIngredient[]) => void;
}

export type ScanStep = 'tips' | 'adjust' | 'reading' | 'review';
