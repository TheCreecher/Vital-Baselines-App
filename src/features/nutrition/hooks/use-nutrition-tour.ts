import { useFocusEffect } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Dimensions, Platform, type View } from 'react-native';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { TourBounds, TourRect, TourTargetID } from '@/features/nutrition/types/tour';
import { NUTRITION_TOUR, TOUR_VERSION } from '@/features/nutrition/utils/tour-steps';

/** Room kept under a target for the step card, so scrolling leaves it a place to sit. */
const CARD_ROOM = 260;
const EDGE = 12;
/** Long enough for an animated scrollTo to settle on both platforms. */
const SETTLE_MS = 420;
/** The native tab bar's height; on Android the screen's frame runs underneath it. */
const TAB_BAR = Platform.OS === 'android' ? 80 : 49;

interface Measurable {
  measureInWindow: (cb: (x: number, y: number, width: number, height: number) => void) => void;
}

const measure = (node: Measurable | null | undefined) =>
  new Promise<TourRect | null>((resolve) => {
    if (!node) return resolve(null);
    node.measureInWindow((x, y, width, height) => resolve(width > 0 || height > 0 ? { x, y, width, height } : null));
  });

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * The Nutrition tab's first-visit tour. Opens once on first focus, measures each target on screen,
 * scrolls it into view when needed and can be replayed at any time.
 */
export function useNutritionTour() {
  const done = useNutritionStore((s) => !!s.nutritionTourDone && (s.nutritionTourVersion ?? 1) >= TOUR_VERSION);
  const setDone = useNutritionStore((s) => s.setNutritionTourDone);
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
  const scrollY = useRef(0);
  const header = useRef<View>(null);
  const day = useRef<View>(null);
  const targets = useRef<View>(null);
  const library = useRef<View>(null);
  const top = useRef<View>(null);
  const refs: Record<TourTargetID, typeof header> = { header, day, targets, library, top };
  const [index, setIndex] = useState<number | null>(null);
  const [rect, setRect] = useState<TourRect | null>(null);
  const [bounds, setBounds] = useState<TourBounds>({ top: insets.top + EDGE, bottom: Dimensions.get('window').height - EDGE });
  const run = useRef(0);

  useFocusEffect(() => {
    if (done || index !== null) return;
    const t = setTimeout(() => setIndex(0), 700);
    return () => clearTimeout(t);
  });

  useEffect(() => {
    if (index === null) return;
    const ticket = ++run.current;
    const step = NUTRITION_TOUR[index];
    const place = async () => {
      setRect(null);
      const frame = await measure(scrollRef.current as unknown as Measurable);
      const limits: TourBounds = {
        top: insets.top + EDGE,
        bottom: Math.min(frame ? frame.y + frame.height : Infinity, Dimensions.get('window').height - insets.bottom - TAB_BAR) - EDGE,
      };
      const first = await measure(refs[step.target].current);
      if (ticket !== run.current) return;
      if (!first) return setIndex((i) => (i === null || i >= NUTRITION_TOUR.length - 1 ? null : i + 1));
      const fits = first.y >= limits.top && first.y + Math.min(first.height, limits.bottom - limits.top - CARD_ROOM) <= limits.bottom - CARD_ROOM;
      if (!fits) {
        scrollRef.current?.scrollTo({ y: Math.max(0, scrollY.current + first.y - limits.top - EDGE), animated: true });
        await wait(SETTLE_MS);
      }
      const settled = (await measure(refs[step.target].current)) ?? first;
      if (ticket !== run.current) return;
      setBounds(limits);
      setRect(settled);
    };
    place();
    // Only a new step re-places the spotlight.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const finish = () => {
    run.current++;
    setDone(true);
    setIndex(null);
    setRect(null);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  return {
    scrollRef,
    onScroll: (y: number) => {
      scrollY.current = y;
    },
    targets: refs,
    index,
    step: index === null ? null : NUTRITION_TOUR[index],
    count: NUTRITION_TOUR.length,
    rect,
    bounds,
    start: () => {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      scrollY.current = 0;
      setIndex(0);
    },
    back: () => setIndex((i) => (i === null || i === 0 ? i : i - 1)),
    next: () => {
      if (index === null) return;
      if (index >= NUTRITION_TOUR.length - 1) return finish();
      setIndex(index + 1);
    },
    skip: finish,
  };
}
