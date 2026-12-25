import { useLogStore } from '@/features/log/store/log-store';
import { useMindStore } from '@/features/mind/store/mind-store';
import { useSettingsStore } from '@/features/settings/store/settings-store';
import type { SectionID } from '@/features/log/types/log';
import type { ReportSection } from '@/features/prefs/store/prefs-store';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useSelection } from '@/features/selection/store/selection-store';
import { useSectionVisible } from '@/features/selection/hooks/use-section-visible';
import { useAnnotationsStore } from '@/features/trends/store/annotations-store';
import { sectionKeys } from '@/features/selection/utils/pick-catalog';

/** Which report sections the profile's tracked metrics can fill. Meds are always available; chart notes need a saved note; mental needs its purpose on plus a chosen mind metric or a journal entry. */
export function useReportAvailability(): Record<ReportSection, boolean> {
  const profile = useActiveProfile();
  const customFields = useLogStore((s) => s.customFields);
  const sel = useSelection();
  const notes = useAnnotationsStore((s) => s.notes.some((n) => n.profileID === profile.id));
  const mindOn = useSectionVisible('mind');
  const mentalPurpose = useSettingsStore((s) => s.purposes.includes('mental'));
  const hasJournal = useMindStore((s) => s.entries.some((e) => e.profileID === profile.id));
  const mental = mindOn || (mentalPurpose && hasJournal);
  if (!sel.active) return { body: true, sleep: true, fasting: true, meds: true, vision: true, labs: true, notes, mental, hydration: true };
  const any = (ids: SectionID[]) => ids.some((id) => sectionKeys(id, profile.id, customFields).some((k) => sel.isOn(k)));
  const keys = sel.keys;
  return {
    body: any(['body', 'edema']),
    sleep: sel.isOn('session:sleep') || any(['apnea', 'wearable']),
    fasting: sel.isOn('session:fasting') || keys.some((k) => k.startsWith('macro:')),
    meds: true,
    vision: any(['vision', 'eyes']),
    labs: keys.some((k) => k === 'lab:quick' || k.startsWith('panel:')),
    notes,
    mental,
    hydration: any(['hydration']),
  };
}
