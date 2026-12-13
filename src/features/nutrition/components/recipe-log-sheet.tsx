import { useState } from 'react';
import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { DateField } from '@/components/date-field';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { CeilingPreview } from '@/features/nutrition/components/ceiling-preview';
import { ServingMultiplier } from '@/features/nutrition/components/serving-multiplier';
import { ServingSummary } from '@/features/nutrition/components/serving-summary';
import { useSelectedDay } from '@/features/day/hooks/use-selected-day';
import { SlotChips } from '@/features/nutrition/components/slot-chips';
import { timeOnDay } from '@/features/nutrition/hooks/use-nutrition-screen';
import { slotForNow, useProfileSlots } from '@/features/nutrition/hooks/use-profile-slots';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Recipe } from '@/features/nutrition/types/nutrition';
import { perServing } from '@/features/nutrition/utils/recipe';
import { scaleNutrients } from '@/features/nutrition/utils/scale';
import { trimNumber } from '@/lib/units';

type RecipeLogSheetProps = {
  recipe: Recipe | null;
  servings: number;
  onLogged: () => void;
  onClose: () => void;
};

export function RecipeLogSheet({ recipe, ...rest }: RecipeLogSheetProps) {
  if (!recipe) return null;
  return <Body recipe={recipe} {...rest} />;
}

function Body({ recipe, servings, onLogged, onClose }: RecipeLogSheetProps & { recipe: Recipe }) {
  const slots = useProfileSlots(recipe.profileID);
  const addMeal = useNutritionStore((s) => s.addMeal);
  const [by, setBy] = useState(servings);
  const day = useSelectedDay().date;
  const [slotID, setSlotID] = useState(slotForNow(slots)?.id ?? '');
  // Starts on the day the Date Bar shows, so a past day's meal lands on that day.
  const [at, setAt] = useState(() => timeOnDay(day, slots.find((s) => s.id === slotID)));
  const base = perServing(recipe);
  const total = scaleNutrients(base, by);

  const log = () => {
    const now = new Date().toISOString();
    addMeal({
      ...total,
      profileID: recipe.profileID,
      slotID,
      name: recipe.name,
      eatenAt: at.toISOString(),
      source: 'recipe',
      serving: { label: 'serving', multiplier: by, base },
      createdAt: now,
      updatedAt: now,
    });
    Presets.System.notificationSuccess();
    onLogged();
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={`Log ${recipe.name}`}
      subtitle={`Records what you ate as a meal. Makes ${trimNumber(recipe.servings, 2)} ${recipe.servings === 1 ? 'serving' : 'servings'}.`}
      footer={<MintButton label={`Log ${trimNumber(by, 2)} ${by === 1 ? 'serving' : 'servings'}`} icon="check" onPress={log} disabled={!slotID} />}>
      <ServingMultiplier serving={{}} value={by} onChange={setBy} label="Servings eaten" />
      <ServingSummary n={total} />
      <View className="gap-2">
        <Text className="text-xs text-muted">Meal slot</Text>
        <SlotChips
          slots={slots}
          value={slotID}
          onChange={(s) => {
            setSlotID(s.id);
            setAt(timeOnDay(at, s));
          }}
        />
      </View>
      <DateField label="Eaten at" value={at} onChange={setAt} mode="datetime" maximumDate={new Date()} />
      <CeilingPreview profileID={recipe.profileID} draft={total} at={at} />
    </Sheet>
  );
}
