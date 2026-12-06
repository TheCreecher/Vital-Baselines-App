import type { CustomField, Draft, SectionID } from '@/features/log/types/log';
import { sectionKeys } from '@/features/selection/utils/pick-catalog';

/** The section's keys (built-in and custom) that hold an unsaved draft value, including ones hidden by Core/Expanded or the metric picker. */
export function sectionDraftKeys(draft: Draft, sectionID: SectionID, profileID: string, customFields: CustomField[]): string[] {
  return sectionKeys(sectionID, profileID, customFields).filter((k) => draft.values[k] !== undefined && draft.values[k] !== '');
}

/** Whether a section card has anything its own Save button would commit. */
export function sectionHasDraft(draft: Draft, sectionID: SectionID, profileID: string, customFields: CustomField[]): boolean {
  if (sectionID === 'energy' && draft.tags.length > 0) return true;
  return sectionDraftKeys(draft, sectionID, profileID, customFields).length > 0;
}
