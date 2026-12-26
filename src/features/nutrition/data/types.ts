import type { Nutrients } from '@/features/nutrition/types/nutrition';

/** Where a static library row's numbers came from and how much trust to place in them. */
export type SourceConfidence = 'verified' | 'needs-review' | 'caffeine-override' | 'bug-flagged';

/**
 * A built-in food or drink: one serving, read-only, never written into the saved library.
 * The optional metadata below is static seed information only — it is never persisted into
 * user backups or saved meals.
 */
export interface FoodLibraryItem {
  id: string;
  name: string;
  category: string;
  nutrients: Nutrients;
  servingLabel?: string;
  volumeFlOz?: number;
  isDrink?: boolean;
  chain?: string;
  section?: string;
  sourceConfidence?: SourceConfidence;
  caffeineEstimated?: boolean;
  notes?: string;
}
