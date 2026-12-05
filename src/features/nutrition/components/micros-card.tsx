import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Card } from '@/components/card';
import { Chevron } from '@/components/chevron';
import { Icon } from '@/components/icon-badge';
import { PillToggle } from '@/components/pill-toggle';
import { Pressable } from '@/components/pressable';
import { ProgressBar, type BarTone } from '@/components/progress-bar';
import { Palette } from '@/constants/theme';
import { useMicros } from '@/features/nutrition/hooks/use-micros';
import { useSelection } from '@/features/selection/store/selection-store';
import { useUIStore } from '@/features/settings/store/settings-store';
import type { Nutrients, Targets } from '@/features/nutrition/types/nutrition';
import { fadeIn } from '@/lib/motion';
import { trimNumber } from '@/lib/units';

const TONES: BarTone[] = ['mint', 'violet', 'sky', 'amber'];
const CORE = ['vitamin_d', 'calcium', 'iron', 'potassium'];
const LIMITS = new Set(['sodium', 'sat_fat', 'trans_fat', 'cholesterol', 'added_sugar', 'sugar_alcohol']);

export function MicrosCard({ total, targets }: { total: Nutrients; targets: Targets }) {
  const [tier, setTier] = useState<'core' | 'expanded'>('core');
  const [open, setOpen] = useState(false);
  const sel = useSelection();
  const openPicker = useUIStore((s) => s.openMetricPicker);
  const all = useMicros();
  const chosen = all.filter((m) => sel.isOn(`micro:${m.key}`));
  const legacyList = open || tier === 'expanded' ? all : all.filter((m) => CORE.includes(m.key));
  const list = sel.active ? chosen : legacyList;
  if (sel.active && chosen.length === 0) {
    return (
      <Card compact className="flex-row items-center gap-2.5 px-3">
        <Icon name="leaf" size={24} color={Palette.mint} />
        <View className="flex-1">
          <Text className="text-base font-semibold text-foreground">Micronutrients</Text>
          <Text className="text-xs text-muted">None selected. Logged values are kept.</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={openPicker} className="rounded-full bg-inset px-3 py-1.5">
          <Text className="text-xs font-medium text-foreground">Choose</Text>
        </Pressable>
      </Card>
    );
  }
  return (
    <Card compact className="px-3">
      <View className="flex-row items-center gap-2.5">
        <Icon name="leaf" size={24} color={Palette.mint} />
        <View className="flex-1">
          <Text className="text-base font-semibold text-foreground">Micronutrients</Text>
          <Text className="text-xs text-lavender">Vitamins · Minerals · Electrolytes · Fats</Text>
        </View>
        {sel.active ? (
          <Pressable accessibilityRole="button" onPress={openPicker} className="rounded-full bg-inset px-3 py-1.5">
            <Text className="text-xs font-medium text-foreground">Edit</Text>
          </Pressable>
        ) : (
          <>
            <PillToggle values={['core', 'expanded'] as const} labels={['Core', 'Expanded']} value={tier} onChange={setTier} />
            <Pressable accessibilityRole="button" accessibilityLabel={open ? 'Collapse' : 'Expand'} onPress={() => setOpen((o) => !o)} className="p-1">
              <Chevron direction={open ? 'up' : 'down'} />
            </Pressable>
          </>
        )}
      </View>
      <Animated.View entering={fadeIn} key={list.length} className="flex-row flex-wrap gap-y-3">
        {list.map((m, i) => {
          const v = total.micros[m.key] ?? 0;
          const t = targets.micros[m.key] ?? 0;
          const up = targets.upper?.[m.key];
          const over = (up !== undefined && v > up) || (LIMITS.has(m.key) && t > 0 && v > t);
          return (
            <View key={m.key} className="w-1/4 gap-1 pr-2">
              <Text className="text-xs text-muted">
                {m.label}
              </Text>
              <Text className="text-xs text-foreground">
                <Text style={{ color: over ? Palette.rose : Palette.text }}>{trimNumber(v, v < 10 ? 1 : 0)}</Text>
                <Text className="text-muted"> / {trimNumber(t, 1)} {m.unit}</Text>
              </Text>
              {up !== undefined ? <Text className="text-xs text-dim">max {trimNumber(up, 1)}</Text> : null}
              <ProgressBar value={t ? v / t : 0} tone={over ? 'rose' : TONES[i % TONES.length]} />
            </View>
          );
        })}
      </Animated.View>
      {tier === 'expanded' || sel.active ? <Text className="text-xs text-dim">Limits and upper bounds you set turn the bar rose when a day goes over them.</Text> : null}
    </Card>
  );
}
