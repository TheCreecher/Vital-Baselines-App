import { useRef, useState } from 'react';
import { Text, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { Image } from '@/components/image';
import { MintButton } from '@/components/mint-button';
import type { Box, Photo } from '@/features/nutrition/types/scan';

type ScanCropProps = {
  photo: Photo;
  crop: Box;
  onCrop: (box: Box) => void;
  busy: boolean;
  error: string | null;
  onRotate: (degrees: 90 | -90) => void;
  onRead: () => void;
  onReadAll: () => void;
  /** Copy under the photo; defaults to the Nutrition Facts wording. */
  hint?: string;
};

const MIN = 0.12;
// Room on every side so the 44 pt corner handles never hang off the screen edge.
const HANDLE_ROOM = 48;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The photo fitted to the space, with a crop box: drag a corner to resize, drag inside to move. */
export function ScanCrop({ photo, crop, onCrop, busy, error, onRotate, onRead, onReadAll, hint }: ScanCropProps) {
  const [area, setArea] = useState({ width: 0, height: 0 });
  const start = useRef<Box>(crop);
  const scale = Math.max(0, Math.min((area.width - HANDLE_ROOM) / photo.width, (area.height - HANDLE_ROOM) / photo.height)) || 0;
  const w = photo.width * scale;
  const h = photo.height * scale;

  const drag = (kind: 'tl' | 'br' | 'move') =>
    Gesture.Pan()
      .runOnJS(true)
      .minDistance(0)
      .onStart(() => {
        start.current = crop;
      })
      .onUpdate((e) => {
        const s = start.current;
        const dx = w > 0 ? e.translationX / w : 0;
        const dy = h > 0 ? e.translationY / h : 0;
        if (kind === 'move') {
          onCrop({
            ...s,
            x: clamp(s.x + dx, 0, 1 - s.width),
            y: clamp(s.y + dy, 0, 1 - s.height),
          });
          return;
        }
        if (kind === 'tl') {
          const right = s.x + s.width;
          const bottom = s.y + s.height;
          const x = clamp(s.x + dx, 0, right - MIN);
          const y = clamp(s.y + dy, 0, bottom - MIN);
          onCrop({ x, y, width: right - x, height: bottom - y });
          return;
        }
        onCrop({
          ...s,
          width: clamp(s.width + dx, MIN, 1 - s.x),
          height: clamp(s.height + dy, MIN, 1 - s.y),
        });
      });

  const onLayout = (e: LayoutChangeEvent) =>
    setArea({
      width: e.nativeEvent.layout.width,
      height: e.nativeEvent.layout.height,
    });
  const left = crop.x * w;
  const top = crop.y * h;
  const cw = crop.width * w;
  const ch = crop.height * h;

  return (
    <View className="flex-1 gap-3 pb-safe-offset-4">
      <View className="flex-1 bg-inset p-6">
        <View className="flex-1 items-center justify-center" onLayout={onLayout}>
          {scale > 0 ? (
            <View style={{ width: w, height: h }}>
              <Image source={{ uri: photo.uri }} className="absolute inset-0" contentFit="fill" />
              <View pointerEvents="none" className="absolute bg-ink/60" style={{ left: 0, top: 0, width: w, height: top }} />
              <View
                pointerEvents="none"
                className="absolute bg-ink/60"
                style={{
                  left: 0,
                  top: top + ch,
                  width: w,
                  height: h - top - ch,
                }}
              />
              <View pointerEvents="none" className="absolute bg-ink/60" style={{ left: 0, top, width: left, height: ch }} />
              <View
                pointerEvents="none"
                className="absolute bg-ink/60"
                style={{
                  left: left + cw,
                  top,
                  width: w - left - cw,
                  height: ch,
                }}
              />
              <GestureDetector gesture={drag('move')}>
                <View accessibilityLabel="Crop area. Drag to move." className="absolute border-2 border-mint" style={{ left, top, width: cw, height: ch }} />
              </GestureDetector>
              <GestureDetector gesture={drag('tl')}>
                <View accessibilityLabel="Top left corner. Drag to resize." className="absolute size-11 items-center justify-center" style={{ left: left - 22, top: top - 22 }}>
                  <View className="size-5 rounded-full border-2 border-white bg-mint" />
                </View>
              </GestureDetector>
              <GestureDetector gesture={drag('br')}>
                <View accessibilityLabel="Bottom right corner. Drag to resize." className="absolute size-11 items-center justify-center" style={{ left: left + cw - 22, top: top + ch - 22 }}>
                  <View className="size-5 rounded-full border-2 border-white bg-mint" />
                </View>
              </GestureDetector>
            </View>
          ) : null}
        </View>
      </View>
      <View className="gap-3 px-5">
        <Text className="text-xs text-muted">{hint ?? 'Drag the corners so the box holds only the Nutrition Facts panel. Rotate until the text reads level.'}</Text>
        <View className="flex-row gap-2">
          <MintButton label="Rotate left" icon="rotate-left" variant="ghost" onPress={() => onRotate(-90)} disabled={busy} className="flex-1" />
          <MintButton label="Rotate right" icon="rotate-right" variant="ghost" onPress={() => onRotate(90)} disabled={busy} className="flex-1" />
        </View>
        {error ? <Text className="text-sm text-rose">{error}</Text> : null}
        <View className="flex-row gap-2">
          <MintButton label="Use full photo" icon="fullscreen" variant="ghost" onPress={onReadAll} disabled={busy} className="flex-1" />
          <MintButton label="Read this area" icon="text-recognition" onPress={onRead} disabled={busy} className="flex-1" />
        </View>
      </View>
    </View>
  );
}
