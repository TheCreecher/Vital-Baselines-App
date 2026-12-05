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
import { MICROS } from '@/features/nutrition/store/nutrition-store';
import type { Nutrients, Targets } from '@/features/nutrition/types/nutrition';
import { fadeIn } from '@/lib/motion';
import { trimNumber } from '@/lib/units';

const TONES: BarTone[] = ['mint', 'violet', 'sky', 'amber'];
const CORE = ['vitamin_d', 'calcium', 'iron', 'potassium'];
const LIMITS = new Set(['sodium', 'sat_fat', 'trans_fat', 'cholesterol', 'added_sugar', 'sugar_alcohol']);

export function MicrosCard({ total, targets }: { total: Nutrients; targets: Targets }) {
  const [tier, setTier] = useState<'core' | 'expanded'>('core');
  const [open, setOpen] = useState(false);
  const list = open || tier === 'expanded' ? MICROS : MICROS.filter((m) => CORE.includes(m.key));
  return (
    <Card compact className="px-3">
      <View className="flex-row items-center gap-2.5">
        <Icon name="leaf" size={24} color={Palette.mint} />
        <View className="flex-1">
          <Text className="text-base font-semibold text-foreground">Micronutrients</Text>
          <Text className="text-xs text-lavender">Vitamins · Minerals · Electrolytes · Fats</Text>
        </View>
        <PillToggle values={['core', 'expanded'] as const} labels={['Core', 'Expanded']} value={tier} onChange={setTier} />
        <Pressable accessibilityRole="button" accessibilityLabel={open ? 'Collapse' : 'Expand'} onPress={() => setOpen((o) => !o)} className="p-1">
          <Chevron direction={open ? 'up' : 'down'} />
        </Pressable>
      </View>
      <Animated.View entering={fadeIn} key={list.length} className="flex-row flex-wrap gap-y-3">
        {list.map((m, i) => {
          const v = total.micros[m.key] ?? 0;
          const t = targets.micros[m.key] ?? 0;
          const over = LIMITS.has(m.key) && t > 0 && v > t;
          return (
            <View key={m.key} className="w-1/4 gap-1 pr-2">
              <Text className="text-xs text-muted" numberOfLines={1}>
                {m.label}
              </Text>
              <Text className="text-xs text-foreground" numberOfLines={1} adjustsFontSizeToFit>
                <Text style={{ color: over ? Palette.rose : Palette.text }}>{trimNumber(v, v < 10 ? 1 : 0)}</Text>
                <Text className="text-muted"> / {trimNumber(t, 1)} {m.unit}</Text>
              </Text>
              <ProgressBar value={t ? v / t : 0} tone={over ? 'rose' : TONES[i % TONES.length]} />
            </View>
          );
        })}
      </Animated.View>
      {tier === 'expanded' ? <Text className="text-xs text-dim">Sodium, fats, cholesterol and sugars are limits: the bar turns rose when you go over.</Text> : null}
    </Card>
  );
}
