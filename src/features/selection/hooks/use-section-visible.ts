import { useLogStore } from '@/features/log/store/log-store';
import type { SectionID } from '@/features/log/types/log';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useSelection } from '@/features/selection/store/selection-store';
import { SECTION_PURPOSE, sectionKeys } from '@/features/selection/utils/pick-catalog';
import { useSettingsStore } from '@/features/settings/store/settings-store';

/** Purpose-gated sections (mind) show only while their purpose is on, and, with a selection, when one of their keys is picked. */
export function useSectionVisible(id: SectionID): boolean {
  const profile = useActiveProfile();
  const purposes = useSettingsStore((s) => s.purposes);
  const customFields = useLogStore((s) => s.customFields);
  const sel = useSelection();
  if (!SECTION_PURPOSE[id].some((p) => purposes.includes(p))) return false;
  if (!sel.active) return true;
  return sectionKeys(id, profile.id, customFields).some((k) => sel.isOn(k));
}
