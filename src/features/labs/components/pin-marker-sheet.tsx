import { Sheet } from '@/components/sheet';
import { PinMarkerList } from '@/features/labs/components/pin-marker-list';
import type { PanelID } from '@/features/labs/types/labs';
import { panelByID } from '@/features/labs/utils/lab-catalog';

export function PinMarkerSheet({ panelID, onClose }: { panelID: PanelID | null; onClose: () => void }) {
  const id = panelID ?? 'cmp';
  return (
    <Sheet open={panelID !== null} onClose={onClose} title={`Pin a ${panelByID(id).short} marker`} subtitle="The pinned marker shows on this panel's row.">
      <PinMarkerList panelID={id} onDone={onClose} />
    </Sheet>
  );
}
