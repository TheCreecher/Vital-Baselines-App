import { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { FieldInput } from '@/components/field-input';
import { IconBadge } from '@/components/icon-badge';
import { ListRow } from '@/components/list-row';
import { MintButton } from '@/components/mint-button';
import { Section } from '@/components/section';
import { Segmented } from '@/components/segmented';
import { IngredientSheet } from '@/features/nutrition/components/ingredient-sheet';
import { OverlayHeader } from '@/features/nutrition/components/overlay-frame';
import { PasteReviewSheet } from '@/features/nutrition/components/paste-review-sheet';
import { PasteSheet } from '@/features/nutrition/components/paste-sheet';
import { PresetIngredientSheet } from '@/features/nutrition/components/preset-ingredient-sheet';
import { PresetPickerSheet } from '@/features/nutrition/components/preset-picker-sheet';
import { ServingSummary } from '@/features/nutrition/components/serving-summary';
import { useRecipeEditor } from '@/features/nutrition/hooks/use-recipe-editor';
import { netCarbs, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Recipe, RecipeIngredient, SavedMeal } from '@/features/nutrition/types/nutrition';
import { useNutritionUIStore } from '@/features/nutrition/store/nutrition-ui-store';
import { trimNumber } from '@/lib/units';

type RecipeEditorProps = {
  profileID: string;
  recipe?: Recipe;
  pending?: RecipeIngredient[];
  onSaved: (id: string) => void;
  onBack: () => void;
  onClose: () => void;
};

type Panel = 'manual' | 'paste' | 'presets' | null;

const amountText = (i: RecipeIngredient) => (i.amount !== undefined ? `${trimNumber(i.amount, 2)}${i.unit ? ` ${i.unit}` : ''} · ` : '');

export function RecipeEditor({ profileID, recipe, pending, onSaved, onBack, onClose }: RecipeEditorProps) {
  const e = useRecipeEditor(profileID, recipe, pending);
  const openScan = useNutritionUIStore((st) => st.openScan);
  const show = (p: Panel) => {
    Keyboard.dismiss();
    setPanel(p);
  };
  const rule = useNutritionStore((s) => s.netCarbRule);
  const saved = useNutritionStore((s) => s.saved).filter((s) => s.profileID === profileID);
  const [panel, setPanel] = useState<Panel>(null);
  const [editing, setEditing] = useState<RecipeIngredient | null>(null);
  const [pasted, setPasted] = useState('');
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [preset, setPreset] = useState<SavedMeal | null>(null);

  const save = () => {
    const id = e.save();
    Presets.System.notificationSuccess();
    onSaved(id);
  };

  return (
    <View className="flex-1">
      <OverlayHeader title={recipe ? 'Edit recipe' : 'New recipe'} subtitle="Saved only on this phone" onBack={onBack} onClose={onClose} closeLabel="Close cookbook" />
      <KeyboardAwareScrollView bottomOffset={96} keyboardShouldPersistTaps="handled" className="flex-1" contentContainerClassName="px-5 pt-2 pb-safe-offset-4 gap-6">
        {/* Android gives focus back to the first focusable view when a sheet closes; this keeps it off Recipe name. */}
        <View focusable accessible={false} importantForAccessibility="no" className="h-0" />
        <View className="gap-3">
          <FieldInput label="Recipe name" value={e.name} onChangeText={e.setName} placeholder="e.g. Chipotle chicken bowls" />
          <View className="flex-row gap-2">
            <FieldInput className="flex-1" label="Makes" value={e.servings} onChangeText={e.setServings} numeric unit="servings" hint="The yield the totals are divided by" />
            <FieldInput className="flex-1" label="Category" value={e.category} onChangeText={e.setCategory} placeholder="e.g. Dinner" />
          </View>
          <FieldInput label="Tags" value={e.tags} onChangeText={e.setTags} placeholder="meal prep, low carb" hint="Separate with commas" />
          <View className="flex-row gap-2">
            <FieldInput className="flex-1" label="Prep" value={e.prep} onChangeText={e.setPrep} numeric unit="min" />
            <FieldInput className="flex-1" label="Cook" value={e.cook} onChangeText={e.setCook} numeric unit="min" />
          </View>
        </View>

        <Section title={`Ingredients · ${e.ingredients.length}`}>
          {e.ingredients.length > 0 ? (
            <Card list>
              {e.ingredients.map((i) => (
                <ListRow
                  key={i.id}
                  title={i.name}
                  subtitle={`${amountText(i)}${Math.round(i.calories)} cal · ${trimNumber(i.protein, 1)} g protein · ${trimNumber(netCarbs(i, rule), 1)} g net`}
                  onPress={() => {
                    Keyboard.dismiss();
                    setEditing(i);
                  }}
                />
              ))}
            </Card>
          ) : (
            <Text className="text-sm text-muted">No ingredients yet. Add them below; the totals update as you go.</Text>
          )}
          <Card list>
            <ListRow title="Type it in" subtitle="Name, amount and nutrients" left={<IconBadge icon="pencil-outline" tint="violet" size="sm" />} onPress={() => show('manual')} />
            <ListRow title="Paste text" subtitle="A label or nutrition table, read on this phone" left={<IconBadge icon="clipboard-text-outline" tint="mint" size="sm" />} onPress={() => show('paste')} />
            <ListRow
              title="From preset"
              subtitle={saved.length > 0 ? 'A meal you saved before' : 'No saved meals yet'}
              left={<IconBadge icon="bookmark-outline" tint="indigo" size="sm" />}
              onPress={saved.length > 0 ? () => show('presets') : undefined}
            />
            <ListRow
              title="Scan label"
              subtitle="Photograph a Nutrition Facts panel, read on this phone"
              left={<IconBadge icon="barcode-scan" tint="amber" size="sm" />}
              onPress={() => {
                Keyboard.dismiss();
                openScan({ mode: 'ingredient', profileID, onIngredient: (list) => list.forEach(e.upsert) });
              }}
            />
          </Card>
        </Section>

        <Section title={`Steps · ${e.steps.split('\n').filter((l) => l.trim() !== '').length}`}>
          <FieldInput
            label="One step per line"
            value={e.steps}
            onChangeText={e.setSteps}
            multiline
            placeholder={'Heat the oil in a skillet.\nCook the chicken 6 min per side.\nRest 5 minutes, then slice.'}
            hint="A time in a step (\u201c12 min\u201d) becomes a timer in Cook Mode"
          />
        </Section>

        <Section title={`Per serving · makes ${trimNumber(e.yieldOf, 2)}`}>
          <Segmented values={['ingredients', 'entered'] as const} value={e.mode} onChange={e.setMode} labels={['Add up ingredients', 'Enter per serving']} />
          {e.mode === 'entered' ? (
            <View className="gap-2">
              <View className="flex-row gap-2">
                <FieldInput className="flex-1" label="Calories" value={e.entered.calories} onChangeText={(v) => e.setEntered('calories', v)} numeric unit="kcal" />
                <FieldInput className="flex-1" label="Protein" value={e.entered.protein} onChangeText={(v) => e.setEntered('protein', v)} numeric unit="g" />
              </View>
              <View className="flex-row gap-2">
                <FieldInput className="flex-1" label="Total carbs" value={e.entered.carbs} onChangeText={(v) => e.setEntered('carbs', v)} numeric unit="g" />
                <FieldInput className="flex-1" label="Fat" value={e.entered.fat} onChangeText={(v) => e.setEntered('fat', v)} numeric unit="g" />
              </View>
              <FieldInput label="Fiber" value={e.entered.fiber} onChangeText={(v) => e.setEntered('fiber', v)} numeric unit="g" hint="Used for net carbs" />
            </View>
          ) : null}
          <ServingSummary n={e.serving} />
        </Section>

        <FieldInput label="Notes" value={e.notes} onChangeText={e.setNotes} multiline placeholder="Swaps, storage, where it came from…" />
        <MintButton label={recipe ? 'Save recipe' : 'Save to cookbook'} icon="check" onPress={save} />
        <Text className="text-xs text-dim">An organized record of what goes into a recipe. Values come from what you enter; this is not dietary advice.</Text>
      </KeyboardAwareScrollView>

      <IngredientSheet
        ingredient={panel === 'manual' ? { source: 'manual' } : editing}
        isNew={panel === 'manual'}
        onSave={e.upsert}
        onDelete={e.remove}
        onClose={() => {
          setPanel(null);
          setEditing(null);
        }}
      />
      <PasteSheet
        open={panel === 'paste'}
        initial={pasted}
        onClose={() => setPanel(null)}
        onRead={(t) => {
          setPasted(t);
          setPanel(null);
          setReviewing(t);
        }}
      />
      <PasteReviewSheet
        text={reviewing}
        source="paste"
        mode="ingredient"
        onAddToRecipe={(list) => list.forEach(e.upsert)}
        onClose={() => {
          setReviewing(null);
          setPasted('');
        }}
        onBack={() => {
          setReviewing(null);
          setPanel('paste');
        }}
        profileID={profileID}
        slots={[]}
        defaultAt={new Date()}
      />
      <PresetPickerSheet
        open={panel === 'presets'}
        saved={saved}
        onClose={() => setPanel(null)}
        onPick={(s) => {
          setPanel(null);
          setPreset(s);
        }}
      />
      <PresetIngredientSheet preset={preset} onAdd={e.upsert} onClose={() => setPreset(null)} />
    </View>
  );
}
