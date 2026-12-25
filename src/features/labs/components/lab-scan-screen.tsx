import { ActivityIndicator, Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Palette } from '@/constants/theme';
import { LabRecordBanner } from '@/features/labs/components/lab-record-banner';
import { useLabScan } from '@/features/labs/hooks/use-lab-scan';
import { useLabsUIStore } from '@/features/labs/store/labs-ui-store';
import { OverlayFrame, OverlayHeader } from '@/features/nutrition/components/overlay-frame';
import { ScanCrop } from '@/features/nutrition/components/scan-crop';
import { ScanTips } from '@/features/nutrition/components/scan-tips';

/** Scan lab report: a full-screen page over Medical. The photo is read on the phone and deleted when the text is handed to review or the screen closes. */
export function LabScanScreen() {
  const open = useLabsUIStore((s) => s.scanOpen);
  const close = useLabsUIStore((s) => s.closeScan);
  if (!open) return null;
  return <LabScanBody onClose={close} />;
}

function LabScanBody({ onClose }: { onClose: () => void }) {
  const flow = useLabScan((text) => {
    const st = useLabsUIStore.getState();
    st.setPendingImportText(text);
    st.openImport();
    onClose();
  });

  const closeAll = () => {
    flow.discard();
    onClose();
  };
  const back = () => {
    if (flow.back()) return;
    closeAll();
  };

  const subtitle =
    flow.step === 'tips'
      ? 'Read a printed lab report on this phone'
      : flow.step === 'adjust'
        ? 'Frame the results table'
        : flow.step === 'reading'
          ? 'Reading on this phone'
          : 'Check the text, then review the rows';

  return (
    <OverlayFrame open onBack={back}>
      <View className="flex-1">
        <OverlayHeader title="Scan lab report" subtitle={subtitle} onBack={flow.step === 'tips' ? undefined : back} onClose={closeAll} closeLabel="Close Scan lab report" />
        {flow.step === 'tips' ? <ScanTips variant="lab" busy={flow.busy} error={flow.error} onTake={flow.take} /> : null}
        {flow.step === 'adjust' && flow.photo ? (
          <ScanCrop
            photo={flow.photo}
            crop={flow.crop}
            onCrop={flow.setCrop}
            busy={flow.busy}
            error={flow.error}
            onRotate={flow.rotate}
            onRead={() => flow.readArea()}
            onReadAll={flow.readAll}
            hint="Drag the corners so the box holds only the results table. Rotate until the text reads level."
          />
        ) : null}
        {flow.step === 'reading' ? (
          <View className="flex-1 items-center justify-center gap-3 px-5">
            <ActivityIndicator color={Palette.mint} size="large" />
            <Text className="text-center text-sm text-muted">Reading the report on this phone…</Text>
          </View>
        ) : null}
        {flow.step === 'done' ? (
          <View className="flex-1 gap-4 px-5 pt-2 pb-safe-offset-4">
            <LabRecordBanner />
            <FieldInput label="Text read from the photo" value={flow.text} onChangeText={flow.setText} multiline placeholder="Glucose 95 mg/dL 65-99" />
            <Text className="text-xs text-muted">Reading is best-effort. Check the text against the printed report, then review each row before saving.</Text>
            <View className="flex-row gap-2">
              <MintButton className="flex-1" label="Retake" icon="camera-outline" variant="ghost" onPress={flow.retake} />
              <MintButton className="flex-1" label="Review rows" icon="check" onPress={flow.useText} disabled={flow.text.trim() === ''} />
            </View>
          </View>
        ) : null}
      </View>
    </OverlayFrame>
  );
}
