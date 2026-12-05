import { useLogStore } from '@/features/log/store/log-store';
import type { SectionID } from '@/features/log/types/log';
import type { ReportSection } from '@/features/prefs/store/prefs-store';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useSelection } from '@/features/selection/store/selection-store';
import { sectionKeys } from '@/features/selection/utils/pick-catalog';

/** Which report sections the profile's tracked metrics can fill. Meds are always available. */
export function useReportAvailability(): Record<ReportSection, boolean> {
  const profile = useActiveProfile();
  const customFields = useLogStore((s) => s.customFields);
  const sel = useSelection();
  if (!sel.active) return { body: true, sleep: true, fasting: true, meds: true, vision: true, labs: true };
  const any = (ids: SectionID[]) => ids.some((id) => sectionKeys(id, profile.id, customFields).some((k) => sel.isOn(k)));
  const keys = sel.keys;
  return {
    body: any(['body']),
    sleep: sel.isOn('session:sleep') || any(['apnea', 'wearable']),
    fasting: sel.isOn('session:fasting') || keys.some((k) => k.startsWith('macro:')),
    meds: true,
    vision: any(['vision', 'eyes']),
    labs: keys.some((k) => k === 'lab:quick' || k.startsWith('panel:')),
  };
}
