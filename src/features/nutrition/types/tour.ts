import type { IconName } from '@/components/icon-badge';

export type TourTargetID = 'header' | 'day' | 'targets' | 'library' | 'top';

export interface TourStep {
  target: TourTargetID;
  icon: IconName;
  title: string;
  body: string;
  /** Short lines under the body, one per tool. */
  points?: string[];
}

/** A rectangle in window coordinates. */
export interface TourRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The part of the window a target may sit in: below the status bar, above the tab bar. */
export interface TourBounds {
  top: number;
  bottom: number;
}
