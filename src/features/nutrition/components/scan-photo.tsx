import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Image } from '@/components/image';
import { Pressable } from '@/components/pressable';
import type { Photo, ScanRow } from '@/features/nutrition/types/scan';
import { cn } from '@/lib/cn';
import { timing } from '@/lib/motion';

type ScanPhotoProps = {
  photo: Photo;
  rows: ScanRow[];
  highlight: string | null;
  onPickRow: (id: string) => void;
};

/** The read photo with a box around each row. Pinch to zoom, drag to pan, double-tap to reset, tap a box to select its row. */
export function ScanPhoto({ photo, rows, highlight, onPickRow }: ScanPhotoProps) {
  const [area, setArea] = useState({ width: 0, height: 0 });
  const scale = useSharedValue(1);
  const saved = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  const fit = Math.min(area.width / photo.width, area.height / photo.height) || 0;
  const w = photo.width * fit;
  const h = photo.height * fit;

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      scale.set(Math.min(6, Math.max(1, saved.get() * e.scale)));
    })
    .onEnd(() => {
      saved.set(scale.get());
    });
  const pan = Gesture.Pan()
    .minPointers(1)
    .averageTouches(true)
    .onUpdate((e) => {
      const s = scale.get();
      const maxX = (w * (s - 1)) / 2;
      const maxY = (h * (s - 1)) / 2;
      tx.set(Math.min(maxX, Math.max(-maxX, savedX.get() + e.translationX)));
      ty.set(Math.min(maxY, Math.max(-maxY, savedY.get() + e.translationY)));
    })
    .onEnd(() => {
      savedX.set(tx.get());
      savedY.set(ty.get());
    });
  const reset = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      scale.set(withTiming(1, timing.move));
      tx.set(withTiming(0, timing.move));
      ty.set(withTiming(0, timing.move));
      saved.set(1);
      savedX.set(0);
      savedY.set(0);
    });
  const gesture = Gesture.Simultaneous(pinch, pan, reset);

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: tx.get() }, { translateY: ty.get() }, { scale: scale.get() }] }));
  const onLayout = (e: LayoutChangeEvent) => setArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height });

  return (
    <GestureDetector gesture={gesture}>
      <View className="flex-1 items-center justify-center overflow-hidden bg-inset" onLayout={onLayout}>
        {fit > 0 ? (
          <Animated.View style={[{ width: w, height: h }, style]}>
            <Image source={{ uri: photo.uri }} className="absolute inset-0" contentFit="fill" accessibilityLabel="The label photo" />
            {rows.map((r) => (
              <Pressable
                key={r.id}
                accessibilityRole="button"
                accessibilityLabel={`Row: ${r.text}`}
                onPress={() => onPickRow(r.id)}
                className={cn('absolute rounded-sm', highlight === r.id ? 'border-2 border-amber bg-amber/25' : 'border border-mint/50')}
                style={{ left: r.box.x * w - 2, top: r.box.y * h - 2, width: r.box.width * w + 4, height: r.box.height * h + 4 }}
              />
            ))}
          </Animated.View>
        ) : null}
      </View>
    </GestureDetector>
  );
}
