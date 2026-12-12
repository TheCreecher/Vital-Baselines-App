import { useState } from 'react';
import { Text, View } from 'react-native';

import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { ServingMultiplier } from '@/features/nutrition/components/serving-multiplier';
import { netCarbs } from '@/features/nutrition/store/nutrition-store';
import type { RecipeIngredient, SavedMeal } from '@/features/nutrition/types/nutrition';
import { nutrientsOf } from '@/features/nutrition/utils/recipe';
import { scaleNutrients } from '@/features/nutrition/utils/scale';
import { trimNumber } from '@/lib/units';
import { uid } from '@/lib/uid';

type PresetIngredientSheetProps = {
  preset: SavedMeal | null;
  onAdd: (ingredient: RecipeIngredient) => void;
  onClose: () => void;
};

/** A saved meal added to a recipe at a chosen number of servings. */
export function PresetIngredientSheet({ preset, onAdd, onClose }: PresetIngredientSheetProps) {
  if (!preset) return null;
  return <Body preset={preset} onAdd={onAdd} onClose={onClose} />;
}

function Body({ preset, onAdd, onClose }: { preset: SavedMeal; onAdd: (i: RecipeIngredient) => void; onClose: () => void }) {
  const [by, setBy] = useState(1);
  const n = scaleNutrients(nutrientsOf(preset), by);
  const add = () => {
    onAdd({ ...n, id: uid('ing'), name: preset.name, amount: by, unit: by === 1 ? 'serving' : 'servings', source: 'preset' });
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={preset.name} subtitle="Added from your saved meals. You can edit the numbers after adding." footer={<MintButton label="Add to recipe" icon="check" onPress={add} />}>
      <ServingMultiplier serving={{}} value={by} onChange={setBy} />
      <View className="gap-0.5 rounded-xl bg-inset px-3 py-2.5">
        <Text className="text-sm font-semibold text-foreground">
          {Math.round(n.calories)} cal · {trimNumber(n.protein, 1)} g protein
        </Text>
        <Text className="text-xs text-muted">
          {trimNumber(n.carbs, 1)} g carbs · {trimNumber(netCarbs(n), 1)} g net · {trimNumber(n.fat, 1)} g fat
        </Text>
      </View>
    </Sheet>
  );
}
