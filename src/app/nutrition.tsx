import { useState } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Presets } from 'react-native-pulsar';

import { DisclaimerFooter } from '@/components/disclaimer-footer';
import { MintButton } from '@/components/mint-button';
import { ScreenHeader } from '@/components/screen-header';
import { TopBar } from '@/components/top-bar';
import { Palette } from '@/constants/theme';
import { HydrationCard } from '@/features/nutrition/components/hydration-card';
import { MealSheet } from '@/features/nutrition/components/meal-sheet';
import { MealSlotCard } from '@/features/nutrition/components/meal-slot-card';
import { MicrosCard } from '@/features/nutrition/components/micros-card';
import { SavedMealsCard } from '@/features/nutrition/components/saved-meals-card';
import { SlotSheet } from '@/features/nutrition/components/slot-sheet';
import { TargetsSheet } from '@/features/nutrition/components/targets-sheet';
import { TargetsCard } from '@/features/nutrition/components/targets-card';
import { useNutritionScreen } from '@/features/nutrition/hooks/use-nutrition-screen';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Meal, MealSlot, SavedMeal } from '@/features/nutrition/types/nutrition';

interface MealEditor {
  meal?: Meal;
  template?: SavedMeal;
  slotID?: string;
}

export default function NutritionScreen() {
  const s = useNutritionScreen();
  const deleteSaved = useNutritionStore((st) => st.deleteSaved);
  const [editor, setEditor] = useState<MealEditor | null>(null);
  const [slotTarget, setSlotTarget] = useState<MealSlot | 'new' | null>(null);
  const [targetsOpen, setTargetsOpen] = useState(false);
  const slots = s.slotViews.map((v) => v.slot);
  const nextSlot = s.slotViews.find((v) => v.meals.length === 0)?.slot ?? slots[slots.length - 1];

  return (
    <KeyboardAwareScrollView
      bottomOffset={96}
      className="flex-1 bg-background"
      contentContainerClassName="px-3 pt-safe-offset-2 pb-safe-offset-22 gap-2.5"
      keyboardShouldPersistTaps="handled">
      <TopBar />
      <ScreenHeader icon="food-apple" iconColor={Palette.mint} title="Nutrition" subtitle="Fuel your goals" art={require('../../assets/images/art/mascot-nutrition.png')} />
      <TargetsCard total={s.total} net={s.net} fiber={s.fiber} targets={s.targets} lastMealAt={s.lastMealAt} onEdit={() => setTargetsOpen(true)} />
      {s.slotViews.map((v, i) => (
        <MealSlotCard
          key={v.slot.id}
          view={v}
          index={i}
          onRepeat={() => {
            if (s.repeatLast(v)) Presets.System.notificationSuccess();
          }}
          onMenu={() => setSlotTarget(v.slot)}
          onOpenMeal={(meal) => setEditor({ meal })}
          onAdd={() => setEditor({ slotID: v.slot.id })}
        />
      ))}
      <View className="flex-row gap-2">
        <MintButton label="Add a meal" icon="plus" variant="indigo" onPress={() => setEditor({ slotID: nextSlot?.id })} className="flex-1" />
        <MintButton label="Add slot" icon="playlist-plus" variant="ghost" onPress={() => setSlotTarget('new')} />
      </View>
      <HydrationCard />
      <SavedMealsCard saved={s.saved} onUse={(t) => setEditor({ template: t, slotID: nextSlot?.id })} onDelete={deleteSaved} />
      <MicrosCard total={s.total} targets={s.targets} />
      <DisclaimerFooter />
      <MealSheet
        open={editor !== null}
        onClose={() => setEditor(null)}
        profileID={s.profile.id}
        slots={slots}
        meal={editor?.meal}
        template={editor?.template}
        slotID={editor?.slotID}
      />
      <SlotSheet target={slotTarget} profileID={s.profile.id} onClose={() => setSlotTarget(null)} onAddMeal={(slot) => setEditor({ slotID: slot.id })} />
      <TargetsSheet open={targetsOpen} onClose={() => setTargetsOpen(false)} profileID={s.profile.id} targets={s.targets} />
    </KeyboardAwareScrollView>
  );
}
