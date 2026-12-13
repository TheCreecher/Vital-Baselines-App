import { Canvas, Circle, DashPathEffect, Line, Path, Skia, vec } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/icon-badge';
import { Palette } from '@/constants/theme';
import type { ChartMarker, Point } from '@/features/trends/types/trends';
import { assignLanes, badgeSpan, badgeWidth, LANE_STEP, pillLabel } from '@/features/trends/utils/marker-lanes';
import { dateTicks, fmtTick, scaleFor } from '@/features/trends/utils/scale';
import { dayKey, startOfDay } from '@/lib/dates';
import { timing } from '@/lib/motion';
import { cn } from '@/lib/cn';

type TrendChartProps = {
  a: Point[];
  b?: Point[];
  start: number;
  end: number;
  markers: ChartMarker[];
  animateKey: string;
  height?: number;
};

const PAD = { l: 34, r: 34, t: 30, b: 22 };
const MARKER_ICON: Record<ChartMarker['kind'], IconName> = { medication: 'pill', supplement: 'pill', treatment: 'medical-bag', therapy: 'account-voice', condition: 'clipboard-pulse-outline', exam: 'glasses', lab: 'flask-outline', note: 'note-text-outline' };
const TONE_BORDER: Record<ChartMarker['tone'], string> = { violet: 'border-violet', mint: 'border-mint', rose: 'border-rose', amber: 'border-amber' };
const TONE_TEXT: Record<ChartMarker['tone'], string> = { violet: 'text-violet', mint: 'text-mint', rose: 'text-rose', amber: 'text-amber' };
const markerColor = (tone: ChartMarker['tone']): string => ({ violet: Palette.violet, mint: Palette.mint, rose: Palette.rose, amber: Palette.amber })[tone];

function smoothPath(pts: { x: number; y: number }[]) {
  const p = Skia.Path.Make();
  if (pts.length === 0) return p;
  p.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) {
    const prev = pts[i - 1];
    const cur = pts[i];
    const cx = (prev.x + cur.x) / 2;
    p.cubicTo(cx, prev.y, cx, cur.y, cur.x, cur.y);
  }
  return p;
}

/** Dual-axis line chart: A on the left axis (violet), B on the right (mint), dated markers as dashed lines. */
export function TrendChart({ a, b, start, end, markers, animateKey, height = 210 }: TrendChartProps) {
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(0);
    progress.set(withTiming(1, timing.draw));
  }, [animateKey, progress]);
  const drawn = useDerivedValue(() => progress.get());

  const all = [...a, ...(b ?? [])];
  const t0 = Number.isFinite(start) ? start : Math.min(...all.map((p) => p.t), end - 86400000);
  const t1 = Math.max(end, t0 + 1);
  const sa = scaleFor(a);
  const sb = scaleFor(b ?? []);
  const plotW = Math.max(1, width - PAD.l - PAD.r);
  const x = (t: number) => PAD.l + (Math.max(0, t - t0) / (t1 - t0)) * plotW;
  const visibleMarkers = markers.filter((m) => m.t >= startOfDay(t0).getTime() && m.t <= t1);
  const merged: { m: ChartMarker; extra: number }[] = [];
  for (const m of visibleMarkers) {
    const last = merged[merged.length - 1];
    if (last && dayKey(last.m.t) === dayKey(m.t)) {
      merged[merged.length - 1] = { m: last.m.kind === 'lab' || last.m.kind === 'exam' ? last.m : m, extra: last.extra + 1 };
      continue;
    }
    merged.push({ m, extra: 0 });
  }
  const pills: { m: ChartMarker; extra: number; lane: number }[] = [];
  const ends: [number, number][] = [];
  for (const p of merged) {
    const label = pillLabel(p.m.label, p.extra);
    const span = badgeSpan(x(p.m.t), badgeWidth(label), width);
    const lane = assignLanes([...ends, span]).at(-1) ?? -1;
    const prev = pills[pills.length - 1];
    if (lane < 0 && prev) {
      prev.extra += p.extra + 1;
      continue;
    }
    ends.push(span);
    pills.push({ ...p, lane: Math.max(0, lane) });
  }
  const laneCount = pills.reduce((n, p) => Math.max(n, p.lane + 1), 1);
  // Stacked rows get extra room so the lowest badge clears the top axis labels.
  const padT = laneCount > 1 ? laneCount * LANE_STEP + 17 : PAD.t;
  const fullH = height + (padT - PAD.t);
  const plotH = fullH - padT - PAD.b;
  const ya = (v: number) => padT + plotH - ((v - sa.min) / (sa.max - sa.min || 1)) * plotH;
  const yb = (v: number) => padT + plotH - ((v - sb.min) / (sb.max - sb.min || 1)) * plotH;
  const ptsA = a.map((p) => ({ x: x(p.t), y: ya(p.v) }));
  const ptsB = (b ?? []).map((p) => ({ x: x(p.t), y: yb(p.v) }));
  const dots = a.length <= 32;
  const ticks = dateTicks(t0, t1, plotW);

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: fullH }}>
      {width > 0 ? (
        <>
          <Canvas style={{ width, height: fullH, position: 'absolute' }}>
            {sa.ticks.map((tk) => (
              <Line key={`g${tk}`} p1={vec(PAD.l, ya(tk))} p2={vec(width - PAD.r, ya(tk))} color={Palette.grid} strokeWidth={1} />
            ))}
            {visibleMarkers.map((m) => (
              <Line key={m.id} p1={vec(x(m.t), padT - 4)} p2={vec(x(m.t), padT + plotH)} color={markerColor(m.tone)} strokeWidth={1.2}>
                <DashPathEffect intervals={[4, 4]} />
              </Line>
            ))}
            {ptsB.length > 1 ? <Path path={smoothPath(ptsB)} style="stroke" strokeWidth={2.5} strokeCap="round" color={Palette.mint} start={0} end={drawn} /> : null}
            {ptsA.length > 1 ? <Path path={smoothPath(ptsA)} style="stroke" strokeWidth={2.5} strokeCap="round" color={Palette.violet} start={0} end={drawn} /> : null}
            {dots ? ptsA.map((p, i) => <Circle key={`a${i}`} cx={p.x} cy={p.y} r={4} color={Palette.violet} />) : null}
            {ptsB.length <= 32 ? ptsB.map((p, i) => <Circle key={`b${i}`} cx={p.x} cy={p.y} r={4} color={Palette.mint} />) : null}
          </Canvas>
          {sa.ticks.map((tk) => (
            <Text key={`la${tk}`} className="absolute text-xs text-muted" style={{ left: 0, top: ya(tk) - 8, width: PAD.l - 6, textAlign: 'right' }}>
              {fmtTick(tk)}
            </Text>
          ))}
          {b && b.length > 0
            ? sb.ticks.map((tk) => (
                <Text key={`lb${tk}`} className="absolute text-xs text-muted" style={{ right: 0, top: yb(tk) - 8, width: PAD.r - 6 }}>
                  {fmtTick(tk)}
                </Text>
              ))
            : null}
          {ticks.map((tk) => (
            <Text key={`d${tk.t}`} className="absolute text-xs text-muted" style={{ top: fullH - 16, left: Math.min(width - 44, Math.max(0, x(tk.t) - 22)), width: 44, textAlign: 'center' }} numberOfLines={1}>
              {tk.label}
            </Text>
          ))}
          {pills.map(({ m, extra, lane }) => (
            <View
              key={`p${m.id}`}
              className={cn('absolute flex-row items-center gap-1 rounded-full px-2 py-0.5', m.tone === 'violet' ? 'bg-violet' : cn('border bg-ink', TONE_BORDER[m.tone]))}
              style={pillPlacement(x(m.t), width, lane * LANE_STEP)}>
              <Icon name={MARKER_ICON[m.kind]} size={11} color={m.tone === 'violet' ? Palette.white : markerColor(m.tone)} />
              <Text className={cn('text-xs', m.tone === 'violet' ? 'text-white' : TONE_TEXT[m.tone])}>
                {pillLabel(m.label, extra)}
              </Text>
            </View>
          ))}
          {a.length === 0 ? (
            <View className="absolute inset-0 items-center justify-center">
              <Text className="text-xs text-muted">No entries in this range yet</Text>
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

/** Pills on the right half grow leftwards from their marker, so a long label never runs off the card. */
function pillPlacement(at: number, width: number, top: number) {
  if (at > width / 2) return { top, right: Math.max(0, width - at - 44), maxWidth: width };
  return { top, left: Math.max(0, at - 44), maxWidth: width };
}
