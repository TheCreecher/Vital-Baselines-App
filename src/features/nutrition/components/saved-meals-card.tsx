import { ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon } from '@/components/icon-badge';
import { Image } from '@/components/image';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import type { SavedMeal } from '@/features/nutrition/types/nutrition';
import { MEAL_IMAGES } from '@/features/nutrition/utils/meal-images';
import { confirmDelete } from '@/lib/confirm';

type SavedMealsCardProps = {
  saved: SavedMeal[];
  onUse: (s: SavedMeal) => void;
  onDelete: (id: string) => void;
};

export function SavedMealsCard({ saved, onUse, onDelete }: SavedMealsCardProps) {
  return (
    <Card compact className="px-3">
      <View className="flex-row items-center gap-2.5">
        <Icon name="bookmark" size={22} color={Palette.mint} />
        <Text className="flex-1 text-base font-semibold text-foreground">Saved meals</Text>
        <Text className="text-xs text-lavender">{saved.length} saved</Text>
      </View>
      {saved.length === 0 ? (
        <Text className="text-xs text-muted">Log a meal with “Log & save meal” to reuse it in one tap.</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
          {saved.map((s) => (
            <Pressable
              key={s.id}
              accessibilityRole="button"
              accessibilityLabel={`Log ${s.name}`}
              accessibilityHint="Long press to remove"
              onPress={() => onUse(s)}
              onLongPress={() => confirmDelete({ title: `Remove ${s.name}?`, message: 'Logged meals stay in your history.', confirmLabel: 'Remove', onConfirm: () => onDelete(s.id) })}
              className="w-40 flex-row items-center gap-2 rounded-2xl bg-inset p-2">
              {s.image ? (
                <Image source={MEAL_IMAGES[s.image]} className="size-11 rounded-full" contentFit="cover" />
              ) : (
                <View className="size-11 items-center justify-center rounded-full bg-surface">
                  <Icon name="silverware-fork-knife" size={16} color={Palette.lavender} />
                </View>
              )}
              <View className="flex-1">
                <Text className="text-xs font-medium text-foreground" numberOfLines={2}>
                  {s.name}
                </Text>
                <Text className="text-xs text-lavender">{Math.round(s.calories)} cal</Text>
                <Text className="text-xs text-muted" numberOfLines={1}>
                  {Math.round(s.protein)}P {Math.round(s.carbs)}C {Math.round(s.fat)}F
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </Card>
  );
}
