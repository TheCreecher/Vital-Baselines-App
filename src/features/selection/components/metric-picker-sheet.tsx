import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { MetricPicker } from '@/features/selection/components/metric-picker';
import { useUIStore } from '@/features/settings/store/settings-store';

/** Settings › Choose tracked metrics. Unticking only hides a metric; logged values stay. */
export function MetricPickerSheet() {
  const open = useUIStore((s) => s.metricPickerOpen);
  const close = useUIStore((s) => s.closeMetricPicker);
  const profile = useActiveProfile();
  if (!open) return null;
  return (
    <Sheet
      open
      onClose={close}
      title="Tracked metrics"
      subtitle={`For ${profile.name}. Unticked metrics are hidden, never deleted, and come back with their history when ticked again.`}
      footer={<MintButton label="Done" icon="check" onPress={close} />}>
      <MetricPicker profileID={profile.id} />
    </Sheet>
  );
}
