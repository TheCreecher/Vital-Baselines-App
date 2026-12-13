import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { ListRow } from '@/components/list-row';
import { MintButton } from '@/components/mint-button';
import { Section } from '@/components/section';
import { OverlayHeader } from '@/features/nutrition/components/overlay-frame';
import { RecipeLogSheet } from '@/features/nutrition/components/recipe-log-sheet';
import { ServingSummary } from '@/features/nutrition/components/serving-summary';
import { netCarbs, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Recipe } from '@/features/nutrition/types/nutrition';
import { groceryFromIngredients } from '@/features/nutrition/utils/cook/grocery';
import { ingredientText, recipeTimes, servingFactor } from '@/features/nutrition/utils/cook/scale-recipe';
import { perServing } from '@/features/nutrition/utils/recipe';
import { scaleNutrients } from '@/features/nutrition/utils/scale';
import { confirmDelete } from '@/lib/confirm';
import { parseNumber, trimNumber } from '@/lib/units';

type RecipeDetailProps = {
  recipe: Recipe;
  /** Opened from "From recipe": the log sheet opens straight away. */
  startLogging: boolean;
  onBack: () => void;
  onClose: () => void;
  onEdit: () => void;
  onPlan: (servings: number) => void;
  onLogged: () => void;
  onCook: (factor: number) => void;
  onDuplicated: (id: string) => void;
};

const SCALES = [0.5, 1, 2];

export function RecipeDetail({ recipe, startLogging, onBack, onClose, onEdit, onPlan, onLogged, onCook, onDuplicated }: RecipeDetailProps) {
  const rule = useNutritionStore((s) => s.netCarbRule);
  const deleteRecipe = useNutritionStore((s) => s.deleteRecipe);
  const duplicateRecipe = useNutritionStore((s) => s.duplicateRecipe);
  const addGrocery = useNutritionStore((s) => s.addGrocery);
  const [factor, setFactor] = useState(1);
  const [custom, setCustom] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [logging, setLogging] = useState(startLogging);
  const [added, setAdded] = useState('');
  const one = perServing(recipe);
  const makes = recipe.servings * factor;
  const steps = recipe.steps ?? [];
  const times = recipeTimes(recipe);

  const pickScale = (f: number) => {
    setShowCustom(false);
    setCustom('');
    setFactor(f);
  };
  const typeCustom = (t: string) => {
    setCustom(t);
    const n = parseNumber(t);
    if (n !== undefined && n > 0) setFactor(servingFactor(recipe.servings, n));
  };

  const toGrocery = () => {
    const lines = groceryFromIngredients(recipe.ingredients, factor, recipe.name);
    addGrocery(recipe.profileID, lines);
    Presets.System.notificationSuccess();
    setAdded(`Added ${lines.length} ${lines.length === 1 ? 'item' : 'items'} to the grocery list at ${trimNumber(factor, 2)}x.`);
  };

  const remove = () =>
    confirmDelete({
      title: 'Delete this recipe?',
      message: `${recipe.name} is removed from the cookbook. Meals already logged from it and plan items stay as they are.`,
      confirmLabel: 'Delete recipe',
      onConfirm: () => {
        deleteRecipe(recipe.id);
        onBack();
      },
    });

  const subtitle = [recipe.category, `Makes ${trimNumber(recipe.servings, 2)} ${recipe.servings === 1 ? 'serving' : 'servings'}`, times].filter((x) => !!x).join(' · ');

  return (
    <View className="flex-1">
      <OverlayHeader title={recipe.name} subtitle={subtitle} onBack={onBack} onClose={onClose} closeLabel="Close cookbook" />
      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled" contentContainerClassName="px-5 pt-2 pb-safe-offset-4 gap-6">
        <Section title={`Per serving${recipe.nutritionFrom === 'entered' ? ' · as entered' : ''}`}>
          <ServingSummary n={one} />
        </Section>
        <View className="flex-row gap-2">
          <MintButton className="flex-1" label="Log" sublabel="Record as a meal" icon="silverware-fork-knife" onPress={() => setLogging(true)} />
          <MintButton className="flex-1" label="Plan" sublabel="Add to the planner" icon="calendar-plus" variant="indigo" onPress={() => onPlan(1)} />
        </View>
        <MintButton label="Cook Mode" sublabel={steps.length > 0 ? `${steps.length} ${steps.length === 1 ? 'step' : 'steps'} · screen stays on` : 'Add steps to cook along'} icon="chef-hat" variant="ghost" onPress={() => onCook(factor)} disabled={steps.length === 0} />

        <Section title={`Scale · makes ${trimNumber(makes, 2)} ${makes === 1 ? 'serving' : 'servings'}`}>
          <View className="flex-row flex-wrap items-center gap-2">
            {SCALES.map((f) => (
              <Chip key={f} label={`${f}x`} tone="mint" selected={!showCustom && factor === f} onPress={() => pickScale(f)} />
            ))}
            <Chip label="Custom" tone="mint" selected={showCustom} onPress={() => setShowCustom(true)} />
          </View>
          {showCustom ? <FieldInput label="Servings to make" value={custom} onChangeText={typeCustom} numeric unit="servings" autoFocus /> : null}
          <Text className="text-xs text-muted">Whole batch at {trimNumber(factor, 2)}x</Text>
          <ServingSummary n={scaleNutrients(one, makes)} />
        </Section>

        <Section title={`Ingredients · ${recipe.ingredients.length}`}>
          {recipe.ingredients.length > 0 ? (
            <Card list>
              {recipe.ingredients.map((i) => (
                <ListRow
                  key={i.id}
                  title={ingredientText(i, factor)}
                  subtitle={i.calories > 0 || i.protein > 0 ? `${Math.round(i.calories * factor)} cal · ${trimNumber(i.protein * factor, 1)} g protein · ${trimNumber(netCarbs(i, rule) * factor, 1)} g net` : undefined}
                />
              ))}
            </Card>
          ) : (
            <Text className="text-sm text-muted">No ingredients yet. Edit the recipe to add them.</Text>
          )}
          {recipe.ingredients.length > 0 ? <MintButton label="Add to grocery list" sublabel={`At ${trimNumber(factor, 2)}x`} icon="cart-plus" variant="ghost" onPress={toGrocery} /> : null}
          {added !== '' ? <Text className="text-xs text-muted">{added}</Text> : null}
        </Section>

        {steps.length > 0 ? (
          <Section title={`Steps · ${steps.length}`}>
            <Card>
              {steps.map((st, i) => (
                <View key={`${i}-${st}`} className="flex-row gap-3">
                  <Text className="w-6 text-sm font-bold text-accent">{i + 1}</Text>
                  <Text className="flex-1 text-sm text-foreground">{st}</Text>
                </View>
              ))}
            </Card>
          </Section>
        ) : null}
        {recipe.tags && recipe.tags.length > 0 ? <Text className="text-xs text-muted">Tags: {recipe.tags.join(', ')}</Text> : null}
        {recipe.notes ? (
          <Section title="Notes">
            <Card>
              <Text className="text-sm text-foreground">{recipe.notes}</Text>
            </Card>
          </Section>
        ) : null}
        <View className="gap-2">
          <MintButton label="Edit recipe" icon="pencil-outline" variant="ghost" onPress={onEdit} />
          <MintButton
            label="Duplicate recipe"
            icon="content-copy"
            variant="ghost"
            onPress={() => {
              const id = duplicateRecipe(recipe.id);
              if (id) onDuplicated(id);
            }}
          />
          <MintButton label="Delete recipe" icon="trash-can-outline" variant="ghost" onPress={remove} />
        </View>
      </ScrollView>
      <RecipeLogSheet
        recipe={logging ? recipe : null}
        servings={1}
        onClose={() => setLogging(false)}
        onLogged={() => {
          setLogging(false);
          onLogged();
        }}
      />
    </View>
  );
}
