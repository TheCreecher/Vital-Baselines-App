import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { MintButton } from '@/components/mint-button';
import { Section } from '@/components/section';
import { OverlayHeader } from '@/features/nutrition/components/overlay-frame';
import { RecipeLogSheet } from '@/features/nutrition/components/recipe-log-sheet';
import { ServingMultiplier } from '@/features/nutrition/components/serving-multiplier';
import { ServingSummary } from '@/features/nutrition/components/serving-summary';
import { netCarbs, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Recipe } from '@/features/nutrition/types/nutrition';
import { perServing } from '@/features/nutrition/utils/recipe';
import { scaleNutrients } from '@/features/nutrition/utils/scale';
import { confirmDelete } from '@/lib/confirm';
import { trimNumber } from '@/lib/units';

type RecipeDetailProps = {
  recipe: Recipe;
  /** Opened from "From recipe": the log sheet opens straight away. */
  startLogging: boolean;
  onBack: () => void;
  onClose: () => void;
  onEdit: () => void;
  onPlan: (servings: number) => void;
  onLogged: () => void;
};

export function RecipeDetail({ recipe, startLogging, onBack, onClose, onEdit, onPlan, onLogged }: RecipeDetailProps) {
  const rule = useNutritionStore((s) => s.netCarbRule);
  const deleteRecipe = useNutritionStore((s) => s.deleteRecipe);
  const [by, setBy] = useState(1);
  const [logging, setLogging] = useState(startLogging);
  const one = perServing(recipe);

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

  return (
    <View className="flex-1">
      <OverlayHeader title={recipe.name} subtitle={`Makes ${trimNumber(recipe.servings, 2)} ${recipe.servings === 1 ? 'serving' : 'servings'}`} onBack={onBack} onClose={onClose} closeLabel="Close cookbook" />
      <ScrollView className="flex-1" contentContainerClassName="px-5 pt-2 pb-safe-offset-4 gap-6">
        <Section title="Per serving">
          <ServingSummary n={one} />
        </Section>
        <Section title={`At ${trimNumber(by, 2)}x`}>
          <ServingMultiplier serving={{}} value={by} onChange={setBy} label="Servings" />
          <ServingSummary n={scaleNutrients(one, by)} />
        </Section>
        <View className="flex-row gap-2">
          <MintButton className="flex-1" label="Log" sublabel="Record as a meal" icon="silverware-fork-knife" onPress={() => setLogging(true)} />
          <MintButton className="flex-1" label="Plan" sublabel="Add to the planner" icon="calendar-plus" variant="indigo" onPress={() => onPlan(by)} />
        </View>
        <Section title={`Ingredients · ${recipe.ingredients.length}`}>
          {recipe.ingredients.length > 0 ? (
            <Card list>
              {recipe.ingredients.map((i) => (
                <ListRow
                  key={i.id}
                  title={i.name}
                  subtitle={`${i.amount !== undefined ? `${trimNumber(i.amount, 2)}${i.unit ? ` ${i.unit}` : ''} · ` : ''}${Math.round(i.calories)} cal · ${trimNumber(i.protein, 1)} g protein · ${trimNumber(netCarbs(i, rule), 1)} g net`}
                />
              ))}
            </Card>
          ) : (
            <Text className="text-sm text-muted">No ingredients yet. Edit the recipe to add them.</Text>
          )}
        </Section>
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
          <MintButton label="Delete recipe" icon="trash-can-outline" variant="ghost" onPress={remove} />
        </View>
      </ScrollView>
      <RecipeLogSheet
        recipe={logging ? recipe : null}
        servings={by}
        onClose={() => setLogging(false)}
        onLogged={() => {
          setLogging(false);
          onLogged();
        }}
      />
    </View>
  );
}
