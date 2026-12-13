import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Palette } from '@/constants/theme';
import { OverlayFrame, OverlayHeader } from '@/features/nutrition/components/overlay-frame';
import { PasteReviewSheet } from '@/features/nutrition/components/paste-review-sheet';
import { ScanCrop } from '@/features/nutrition/components/scan-crop';
import { ScanReview } from '@/features/nutrition/components/scan-review';
import { ScanTips } from '@/features/nutrition/components/scan-tips';
import { slotForNow, useProfileSlots } from '@/features/nutrition/hooks/use-profile-slots';
import { useScanFlow } from '@/features/nutrition/hooks/use-scan-flow';
import { useNutritionUIStore } from '@/features/nutrition/store/nutrition-ui-store';
import type { ScanRequest } from '@/features/nutrition/types/scan';

/** Scan label: a full-screen page over Nutrition or the recipe editor. */
export function ScanScreen() {
  const request = useNutritionUIStore((s) => s.scan);
  const close = useNutritionUIStore((s) => s.closeScan);
  if (!request) return null;
  return <ScanBody request={request} onClose={close} />;
}

function ScanBody({ request, onClose }: { request: ScanRequest; onClose: () => void }) {
  const flow = useScanFlow(request.profileID);
  const slots = useProfileSlots(request.profileID);
  const openCookbook = useNutritionUIStore((s) => s.openCookbook);
  const [reviewing, setReviewing] = useState(false);
  const [defaultAt] = useState(() => request.defaultAt ?? new Date());

  const closeAll = () => {
    flow.discard();
    onClose();
  };
  const back = () => {
    if (flow.back()) return;
    closeAll();
  };

  const onIngredient =
    request.mode === 'ingredient'
      ? request.onIngredient
      : (ingredients: Parameters<NonNullable<ScanRequest['onIngredient']>>[0]) => {
          flow.discard();
          onClose();
          openCookbook({ ingredients });
        };

  const subtitle =
    flow.step === 'tips'
      ? request.mode === 'ingredient'
        ? 'Read a label into this recipe'
        : request.mode === 'drink'
          ? 'Read a drink label on this phone'
          : 'Read a Nutrition Facts label on this phone'
      : flow.step === 'adjust'
        ? 'Frame the Nutrition Facts panel'
        : flow.step === 'reading'
          ? 'Reading on this phone'
          : `${flow.rows.length} ${flow.rows.length === 1 ? 'line' : 'lines'} read`;

  return (
    <OverlayFrame open onBack={back}>
    <View className="flex-1">
      <OverlayHeader title="Scan label" subtitle={subtitle} onBack={flow.step === 'tips' ? undefined : back} onClose={closeAll} closeLabel="Close Scan label" />
      {flow.step === 'tips' ? <ScanTips busy={flow.busy} error={flow.error} onTake={flow.take} /> : null}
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
        />
      ) : null}
      {flow.step === 'reading' ? (
        <View className="flex-1 items-center justify-center gap-3 px-5">
          <ActivityIndicator color={Palette.mint} size="large" />
          <Text className="text-center text-sm text-muted">Reading the label on this phone…</Text>
        </View>
      ) : null}
      {flow.step === 'review' && flow.read ? (
        <ScanReview
          photo={flow.read}
          rows={flow.rows}
          parsed={flow.parsed}
          warnings={flow.warnings}
          highlight={flow.highlight}
          onHighlight={flow.setHighlight}
          onEditRow={flow.editRow}
          onContinue={() => setReviewing(true)}
          onRetake={flow.retake}
        />
      ) : null}
      <PasteReviewSheet
        text={reviewing ? flow.text : null}
        source="ocr"
        mode={request.mode}
        onClose={() => setReviewing(false)}
        onBack={() => setReviewing(false)}
        onSaved={closeAll}
        profileID={request.profileID}
        slots={slots}
        slotID={request.slotID ?? slotForNow(slots)?.id}
        defaultAt={defaultAt}
        onAddToRecipe={onIngredient}
      />
    </View>
    </OverlayFrame>
  );
}
