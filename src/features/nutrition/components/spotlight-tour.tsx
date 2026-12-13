import { useEffect, useState } from 'react';
import { Modal, Pressable as RNPressable, Text, useWindowDimensions, View } from 'react-native';
import { Presets } from 'react-native-pulsar';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { IconBadge } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import type { TourBounds, TourRect, TourStep } from '@/features/nutrition/types/tour';
import { fadeIn, timing } from '@/lib/motion';

/** Space between the target and its highlight ring, and between the ring and the step card. */
const PAD = 6;
const GAP = 12;
const SIDE = 16;

type SpotlightTourProps = {
  step: TourStep | null;
  index: number;
  count: number;
  rect: TourRect | null;
  bounds: TourBounds;
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
};

/**
 * A dimmed overlay with a ring around the measured target and a step card kept fully on screen,
 * above the tab bar and below the status bar. The ring glides from one target to the next.
 */
export function SpotlightTour({ step, index, count, rect, bounds, onBack, onNext, onSkip }: SpotlightTourProps) {
  const win = useWindowDimensions();
  const [cardH, setCardH] = useState(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const w = useSharedValue(0);
  const h = useSharedValue(0);

  // The ring is clipped to the visible band, so a target taller than the screen still reads.
  const top = rect ? Math.max(bounds.top, rect.y - PAD) : 0;
  const fullBottom = rect ? Math.min(bounds.bottom, rect.y + rect.height + PAD) : 0;
  const left = rect ? Math.max(SIDE / 2, rect.x - PAD) : 0;
  const right = rect ? Math.min(win.width - SIDE / 2, rect.x + rect.width + PAD) : 0;

  // Below the target, else above it; a target too tall for either keeps its top part lit above the card.
  const below = fullBottom + GAP;
  const above = top - GAP - cardH;
  const fitsBelow = below + cardH <= bounds.bottom;
  const fitsAbove = above >= bounds.top;
  const cardTop = fitsBelow ? below : fitsAbove ? above : Math.max(bounds.top, bounds.bottom - cardH);
  const bottom = fitsBelow || fitsAbove || cardH === 0 ? fullBottom : Math.max(top + 48, Math.min(fullBottom, cardTop - GAP));

  useEffect(() => {
    if (!rect) return;
    const first = w.get() === 0;
    const go = (v: number) => (first ? v : withTiming(v, timing.move));
    x.set(go(left));
    y.set(go(top));
    w.set(go(right - left));
    h.set(go(bottom - top));
  }, [rect, left, top, right, bottom, x, y, w, h]);

  useEffect(() => {
    if (rect) Presets.System.selection();
  }, [rect]);

  const ring = useAnimatedStyle(() => ({ left: x.get(), top: y.get(), width: w.get(), height: h.get() }));
  const dimTop = useAnimatedStyle(() => ({ height: y.get() }));
  const dimBottom = useAnimatedStyle(() => ({ top: y.get() + h.get() }));
  const dimLeft = useAnimatedStyle(() => ({ top: y.get(), height: h.get(), width: x.get() }));
  const dimRight = useAnimatedStyle(() => ({ top: y.get(), height: h.get(), left: x.get() + w.get() }));

  if (!step) return null;

  const last = index === count - 1;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onSkip}>
      <View className="flex-1">
        {rect ? (
          <>
            <Animated.View pointerEvents="none" className="absolute left-0 right-0 top-0 bg-ink/80" style={dimTop} />
            <Animated.View pointerEvents="none" className="absolute bottom-0 left-0 right-0 bg-ink/80" style={dimBottom} />
            <Animated.View pointerEvents="none" className="absolute left-0 bg-ink/80" style={dimLeft} />
            <Animated.View pointerEvents="none" className="absolute right-0 bg-ink/80" style={dimRight} />
            <Animated.View pointerEvents="none" className="absolute rounded-3xl border-2 border-sky" style={ring} />
          </>
        ) : (
          <View pointerEvents="none" className="absolute inset-0 bg-ink/80" />
        )}
        {/* Taps outside the card do nothing, so the tour is never closed by accident. */}
        <RNPressable accessible={false} className="absolute inset-0" onPress={() => undefined} />
        {rect ? (
          <Animated.View
            key={index}
            entering={fadeIn}
            onLayout={(e) => setCardH(e.nativeEvent.layout.height)}
            className="absolute gap-3 rounded-3xl border border-border bg-overlay p-4"
            style={{ top: cardTop, left: SIDE, right: SIDE, opacity: cardH === 0 ? 0 : 1 }}
            accessibilityViewIsModal>
            <View className="flex-row items-center gap-2.5">
              <IconBadge icon={step.icon} tint="sky" />
              <View className="flex-1 gap-0.5">
                <Text className="text-xs font-semibold uppercase tracking-wider text-lavender">
                  {index + 1} of {count}
                </Text>
                <Text className="text-base font-semibold text-foreground" accessibilityRole="header">
                  {step.title}
                </Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Skip tour" onPress={onSkip} className="rounded-full bg-inset px-3 py-1.5">
                <Text className="text-xs font-semibold text-muted">Skip tour</Text>
              </Pressable>
            </View>
            <Text className="text-sm text-foreground">{step.body}</Text>
            {step.points ? (
              <View className="gap-1.5">
                {step.points.map((p) => (
                  <View key={p} className="flex-row gap-2">
                    <Text className="text-sm text-sky">•</Text>
                    <Text className="flex-1 text-xs text-muted">{p}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            <View className="flex-row items-center gap-2">
              <View className="flex-row gap-1.5">
                {Array.from({ length: count }, (_, i) => (
                  <View key={i} className={i === index ? 'h-1.5 w-4 rounded-full bg-sky' : 'h-1.5 w-1.5 rounded-full bg-border'} />
                ))}
              </View>
              <View className="flex-1" />
              {index > 0 ? <MintButton label="Back" variant="ghost" onPress={onBack} /> : null}
              <MintButton label={last ? 'Done' : 'Next'} icon={last ? 'check' : 'arrow-right'} variant="indigo" onPress={onNext} />
            </View>
          </Animated.View>
        ) : null}
      </View>
    </Modal>
  );
}
