import { useState } from 'react';

import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { MetricPicker } from '@/features/selection/components/metric-picker';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import { turnOnPickedPurposes } from '@/features/settings/utils/purpose-effects';
import { useUIStore } from '@/features/settings/store/settings-store';

/** Settings › Choose tracked metrics. Unticking only hides a metric; logged values stay. */
export function MetricPickerSheet() {
  const open = useUIStore((s) => s.metricPickerOpen);
  const close = useUIStore((s) => s.closeMetricPicker);
  const profile = useActiveProfile();
  const keys = useSelectionStore((s) => s.byProfile[profile.id]);
  const [before, setBefore] = useState<string[] | null>(null);
  if (open && before === null) setBefore(keys ?? []);
  if (!open && before !== null) setBefore(null);
  const done = () => {
    turnOnPickedPurposes(profile.id, before ?? []);
    close();
  };
  if (!open) return null;
  return (
    <Sheet
      open
      onClose={done}
      title="Tracked metrics"
      subtitle={`For ${profile.name}. Unticked metrics are hidden, never deleted, and come back with their history when ticked again.`}
      footer={<MintButton label="Done" icon="check" onPress={done} />}>
      <MetricPicker profileID={profile.id} />
    </Sheet>
  );
}
