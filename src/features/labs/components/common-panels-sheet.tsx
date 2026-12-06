import { Sheet } from '@/components/sheet';
import { CommonPanelsList } from '@/features/labs/components/common-panels-list';

export function CommonPanelsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Common panels" subtitle="What a named lab order usually includes">
      <CommonPanelsList />
    </Sheet>
  );
}
