import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Card } from '@/components/card';
import { Chevron } from '@/components/chevron';
import { Icon } from '@/components/icon-badge';
import { Image } from '@/components/image';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { netCarbs } from '@/features/nutrition/store/nutrition-store';
import type { SlotView } from '@/features/nutrition/hooks/use-nutrition-screen';
import type { Meal } from '@/features/nutrition/types/nutrition';
import { MEAL_IMAGES } from '@/features/nutrition/utils/meal-images';
import { fmtTime } from '@/lib/dates';
import { fadeIn, reflow } from '@/lib/motion';
import { cn } from '@/lib/cn';

type MealSlotCardProps = {
  view: SlotView;
  index: number;
  onRepeat: () => void;
  onMenu: () => void;
  onOpenMeal: (m: Meal) => void;
  onAdd: () => void;
};

const fmtMinutes = (min: number) => {
  const d = new Date();
  d.setHours(Math.floor(min / 60), min % 60, 0, 0);
  return fmtTime(d);
};

export function MealSlotCard({ view, index, onRepeat, onMenu, onOpenMeal, onAdd }: MealSlotCardProps) {
  const { slot, meals, last } = view;
  return (
    <Card compact className="px-3">
      <View className="flex-row items-center gap-2.5">
        <View className={cn('size-9 items-center justify-center rounded-full', index % 2 === 0 ? 'bg-mint' : 'bg-violet')}>
          <Text className={cn('text-base font-bold', index % 2 === 0 ? 'text-ink' : 'text-white')}>{slot.order}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-base text-foreground">
            {slot.name}
            {slot.label ? <Text className="text-lavender"> {slot.label}</Text> : null}
          </Text>
          <Text className="text-xs text-muted">{meals[0] ? fmtTime(meals[0].eatenAt) : fmtMinutes(slot.defaultMinutes)}</Text>
        </View>
        {last ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Repeat last ${slot.name}`} onPress={onRepeat} className="flex-row items-center gap-1.5 rounded-full bg-inset px-3 py-1.5">
            <Icon name="refresh" size={14} color={Palette.text} />
            <Text className="text-xs font-medium text-foreground">Repeat last meal</Text>
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" accessibilityLabel={`${slot.name} options`} onPress={onMenu} className="p-1">
          <Icon name="dots-vertical" size={18} color={Palette.muted} />
        </Pressable>
      </View>
      {meals.map((m) => (
        <Animated.View key={m.id} entering={fadeIn} layout={reflow}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${m.name}`} onPress={() => onOpenMeal(m)} className="flex-row items-center gap-3">
            {m.image ? (
              <Image source={MEAL_IMAGES[m.image]} className="size-14 rounded-xl" contentFit="cover" />
            ) : (
              <View className="size-14 items-center justify-center rounded-xl bg-inset">
                <Icon name="silverware-fork-knife" size={20} color={Palette.lavender} />
              </View>
            )}
            <View className="flex-1 gap-0.5">
              <View className="flex-row items-center gap-1.5">
                <Text className="shrink text-sm text-foreground">{m.name}</Text>
                {m.flags?.includes('rough') ? (
                  <View className="rounded-full bg-inset px-2 py-0.5">
                    <Text className="text-xs font-medium text-amber">rough</Text>
                  </View>
                ) : null}
                {m.serving && m.serving.multiplier !== 1 ? (
                  <View className="rounded-full bg-inset px-2 py-0.5">
                    <Text className="text-xs font-medium text-lavender">× {m.serving.multiplier}</Text>
                  </View>
                ) : null}
              </View>
              <Text className="text-xs text-foreground">
                {Math.round(m.calories)} cal{'  '}
                <Text className="text-lavender">
                  {Math.round(m.protein)}P {Math.round(m.carbs)}C {Math.round(m.fat)}F
                </Text>
                <Text className="text-sky"> · {Math.round(netCarbs(m))}g net</Text>
              </Text>
            </View>
            <Chevron />
          </Pressable>
        </Animated.View>
      ))}
      {meals.length === 0 ? (
        <Pressable accessibilityRole="button" onPress={onAdd} className="flex-row items-center gap-2 rounded-xl border border-dashed border-border px-3 py-3">
          <Icon name="plus" size={16} color={Palette.lavender} />
          <Text className="flex-1 text-sm text-muted">{last ? `Last time: ${last.name}` : 'Nothing logged yet'}</Text>
        </Pressable>
      ) : null}
    </Card>
  );
}
