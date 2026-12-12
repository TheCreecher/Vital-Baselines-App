import { useState } from 'react';
import { View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { NutrientFields } from '@/features/nutrition/components/nutrient-fields';
import { useNutrientForm } from '@/features/nutrition/hooks/use-nutrient-form';
import type { RecipeIngredient } from '@/features/nutrition/types/nutrition';
import { confirmDelete } from '@/lib/confirm';
import { parseNumber, trimNumber } from '@/lib/units';
import { uid } from '@/lib/uid';

type IngredientSheetProps = {
  /** Null keeps the sheet closed. An ingredient with an id already in the recipe is edited in place. */
  ingredient: Partial<RecipeIngredient> | null;
  isNew: boolean;
  onSave: (ingredient: RecipeIngredient) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
};

export function IngredientSheet(props: IngredientSheetProps) {
  if (props.ingredient === null) return null;
  return <IngredientBody {...props} ingredient={props.ingredient} />;
}

function IngredientBody({ ingredient, isNew, onSave, onDelete, onClose }: IngredientSheetProps & { ingredient: Partial<RecipeIngredient> }) {
  const nf = useNutrientForm(ingredient);
  const [name, setName] = useState(ingredient.name ?? '');
  const [amount, setAmount] = useState(ingredient.amount !== undefined ? trimNumber(ingredient.amount, 2) : '');
  const [unit, setUnit] = useState(ingredient.unit ?? '');

  const save = () => {
    onSave({
      ...nf.build(),
      id: ingredient.id ?? uid('ing'),
      name: name.trim() || 'Ingredient',
      amount: parseNumber(amount),
      unit: unit.trim() || undefined,
      source: ingredient.source ?? 'manual',
      flags: ingredient.flags,
    });
    onClose();
  };

  const remove = () => {
    const id = ingredient.id;
    if (!id || !onDelete) return;
    confirmDelete({
      title: 'Remove this ingredient?',
      message: 'It comes off this recipe when you save the recipe.',
      onConfirm: () => {
        onDelete(id);
        onClose();
      },
    });
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={isNew ? 'Add ingredient' : 'Edit ingredient'}
      subtitle="Enter what this amount adds to the whole recipe. Per-serving values are calculated from the recipe's yield."
      footer={
        <View className="gap-2">
          <MintButton label={isNew ? 'Add to recipe' : 'Save ingredient'} icon="check" onPress={save} />
          {!isNew && onDelete ? <MintButton label="Remove ingredient" icon="trash-can-outline" variant="ghost" onPress={remove} /> : null}
        </View>
      }>
      <FieldInput label="Ingredient" value={name} onChangeText={setName} placeholder="e.g. Chicken thigh, raw" />
      <View className="flex-row gap-2">
        <FieldInput className="flex-1" label="Amount" value={amount} onChangeText={setAmount} numeric placeholder="200" />
        <FieldInput className="flex-1" label="Unit" value={unit} onChangeText={setUnit} placeholder="g, cup, tbsp" />
      </View>
      <NutrientFields nf={nf} />
    </Sheet>
  );
}
