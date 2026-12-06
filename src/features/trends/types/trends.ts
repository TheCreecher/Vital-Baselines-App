import type { IconName } from '@/components/icon-badge';

/** Shared with Dashboard: Today, 7D, 30D, 90D, 6M, 1Y, All and Custom. */
export type { RangeID } from '@/features/dashboard/types/range';

export interface Point {
  t: number;
  v: number;
}

export interface MetricDef {
  id: string;
  label: string;
  group: 'Body' | 'Vitals' | 'Sleep & PAP' | 'Wearable' | 'Nutrition' | 'Hydration' | 'Energy' | 'Vision' | 'Training' | 'Labs';
  icon: IconName;
}

export interface Series {
  metric: MetricDef;
  unit: string;
  digits: number;
  points: Point[];
}

export interface ChartMarker {
  id: string;
  t: number;
  label: string;
  detail: string;
  tone: 'violet' | 'mint' | 'rose' | 'amber';
  kind: 'medication' | 'supplement' | 'treatment' | 'therapy' | 'condition' | 'exam' | 'lab' | 'note';
}
