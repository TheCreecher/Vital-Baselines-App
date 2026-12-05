import { Canvas, Line, RoundedRect, vec } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { Palette } from '@/constants/theme';
import type { Point } from '@/features/trends/types/trends';
import { timing } from '@/lib/motion';
import { trimNumber } from '@/lib/units';

/** Per-entry change as bars around a zero line: violet up, mint down. Grows in from zero. */
export function ChangeBars({ changes, unit, digits, animateKey }: { changes: Point[]; unit: string; digits: number; animateKey: string }) {
  const [width, setWidth] = useState(0);
  const height = 96;
  const grow = useSharedValue(0);
  useEffect(() => {
    grow.set(0);
    grow.set(withTiming(1, timing.draw));
  }, [animateKey, grow]);
  const shown = changes.slice(-30);
  const maxAbs = Math.max(1e-6, ...shown.map((c) => Math.abs(c.v)));
  const mid = height / 2;
  const slot = shown.length ? width / shown.length : 0;
  const barW = Math.max(2, Math.min(14, slot * 0.6));
  const scale = useDerivedValue(() => grow.get());
  return (
    <View className="gap-1">
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
        {width > 0 ? (
          <Canvas style={{ width, height }}>
            <Line p1={vec(0, mid)} p2={vec(width, mid)} color={Palette.border} strokeWidth={1} />
            {shown.map((c, i) => (
              <Bar key={c.t} x={i * slot + (slot - barW) / 2} w={barW} h={(Math.abs(c.v) / maxAbs) * (mid - 4)} up={c.v > 0} mid={mid} scale={scale} />
            ))}
          </Canvas>
        ) : null}
      </View>
      <View className="flex-row justify-between">
        <Text className="text-xs text-muted">Largest swing ±{trimNumber(maxAbs, digits)} {unit}</Text>
        <Text className="text-xs text-muted">Last {shown.length} entries</Text>
      </View>
    </View>
  );
}

function Bar({ x, w, h, up, mid, scale }: { x: number; w: number; h: number; up: boolean; mid: number; scale: { get: () => number } & object }) {
  const height = useDerivedValue(() => Math.max(1, h * (scale as { get: () => number }).get()));
  const y = useDerivedValue(() => (up ? mid - height.get() : mid));
  return <RoundedRect x={x} y={y} width={w} height={height} r={2} color={up ? Palette.violet : Palette.mint} />;
}
