import { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { CeilingPreview } from '@/features/nutrition/components/ceiling-preview';
import { DrinkReviewSheet } from '@/features/nutrition/components/drink-review-sheet';
import { PasteConflict } from '@/features/nutrition/components/paste-conflict';
import { PasteItemsReview } from '@/features/nutrition/components/paste-items-review';
import { PasteRow } from '@/features/nutrition/components/paste-row';
import { PasteUnmatched } from '@/features/nutrition/components/paste-unmatched';
import { ServingMultiplier } from '@/features/nutrition/components/serving-multiplier';
import { aliasIndexFor } from '@/features/nutrition/hooks/use-multi-paste-review';
import { usePasteReview } from '@/features/nutrition/hooks/use-paste-review';
import { netCarbs, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MealSlot, RecipeIngredient } from '@/features/nutrition/types/nutrition';
import { splitItems } from '@/features/nutrition/utils/parse/split-items';
import { trimNumber } from '@/lib/units';
import { uid } from '@/lib/uid';
import { savePreset as savePresetPrompt } from '@/features/nutrition/utils/save-preset';

type PasteReviewSheetProps = {
  /** The text to read. Null keeps the sheet closed. */
  text: string | null;
  /** 'ocr' is the hook point for Scan label: the photo's text arrives here the same way. */
  source: 'paste' | 'ocr';
  onClose: () => void;
  onBack?: () => void;
  /** Called after a meal or ingredient is saved, instead of onClose (Scan label also discards its photo). */
  onSaved?: () => void;
  profileID: string;
  slots: MealSlot[];
  slotID?: string;
  defaultAt: Date;
  /** 'ingredient' is the recipe editor: the values become one ingredient instead of a meal. */
  mode?: 'meal' | 'ingredient' | 'drink';
  /** Receives the reviewed values as recipe ingredients, one per food (the editor's add, or "Add to recipe" on Nutrition). */
  onAddToRecipe?: (ingredients: RecipeIngredient[]) => void;
};

export function PasteReviewSheet(props: PasteReviewSheetProps) {
  if (props.text === null) return null;
  if (props.mode === 'drink') return <DrinkReviewSheet {...props} text={props.text} />;
  return <ReviewRouter {...props} text={props.text} />;
}

/** A paste listing several foods opens as separate items; anything else reads as one food, as before. */
function ReviewRouter(props: PasteReviewSheetProps & { text: string }) {
  const [index] = useState(() => aliasIndexFor(props.profileID));
  const [split] = useState(() => splitItems(props.text, index));
  const [asOne, setAsOne] = useState(false);
  const multi = split.items.length >= 2;
  if (multi && !asOne) return <PasteItemsReview {...props} mode={props.mode === 'ingredient' ? 'ingredient' : 'meal'} split={split} index={index} onReadAsOne={() => setAsOne(true)} />;
  return <ReviewBody {...props} foods={multi ? split.items.length : 0} onSplit={() => setAsOne(false)} />;
}

function ReviewBody({
  text,
  source,
  onClose,
  onBack,
  onSaved,
  profileID,
  slots,
  slotID,
  defaultAt,
  mode = 'meal',
  onAddToRecipe,
  foods,
  onSplit,
}: PasteReviewSheetProps & { text: string; foods: number; onSplit: () => void }) {
  const r = usePasteReview(text, profileID, source === 'ocr' ? 'scan' : 'paste');
  const addMeal = useNutritionStore((s) => s.addMeal);
  const fallback = source === 'ocr' ? 'Scanned food' : 'Pasted food';
  const [name, setName] = useState(r.result.serving.label ? `${fallback} (${r.result.serving.label})` : fallback);
  const [slot, setSlot] = useState(slotID ?? slots[0]?.id ?? '');
  const [at, setAt] = useState(defaultAt);
  const [savedPreset, setSavedPreset] = useState(false);
  const columns = r.result.columns.filter((c) => c.kind !== 'dv');
  const { nutrients, base, flags, count } = r.out;
  const label = name.trim() || fallback;
  const m = r.review.multiplier;
  const empty = count === 0;
  const fromPhoto = source === 'ocr';
  const done = onSaved ?? onClose;

  const log = () => {
    Keyboard.dismiss();
    r.recordCorrections();
    const now = new Date().toISOString();
    const s = r.result.serving;
    addMeal({
      ...nutrients,
      profileID,
      slotID: slot,
      name: label,
      eatenAt: at.toISOString(),
      source,
      serving: { label: s.label, grams: s.grams, ml: s.ml, multiplier: m, base },
      flags,
      createdAt: now,
      updatedAt: now,
    });
    Presets.System.notificationSuccess();
    done();
  };

  const asIngredient = () => {
    Keyboard.dismiss();
    if (!onAddToRecipe) return;
    r.recordCorrections();
    const s = r.result.serving;
    const plain = label === fallback && s.label ? s.label : label;
    onAddToRecipe([
      {
        ...nutrients,
        id: uid('ing'),
        name: plain,
        amount: s.grams ? s.grams * m : m,
        unit: s.grams ? 'g' : m === 1 ? 'serving' : 'servings',
        source,
        flags,
      },
    ]);
    Presets.System.notificationSuccess();
    done();
  };
  const isIngredient = mode === 'ingredient';

  const savePreset = async () => {
    const id = await savePresetPrompt({ ...base, profileID, name: label });
    if (!id) return;
    Presets.System.notificationSuccess();
    setSavedPreset(true);
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title="Check what was read"
      subtitle={`Read on this phone from your ${fromPhoto ? 'photo' : 'text'}. Check each number against the label; nothing is saved until you choose below.`}
      footer={
        isIngredient ? (
          <MintButton label={empty ? 'Nothing to add yet' : `Add as ingredient · ${count} value${count === 1 ? '' : 's'}`} icon="check" onPress={asIngredient} disabled={empty} />
        ) : (
          <MintButton label={empty ? 'Nothing to log yet' : `Log as meal · ${count} value${count === 1 ? '' : 's'}`} icon="check" onPress={log} disabled={empty} />
        )
      }>
      <FieldInput label={isIngredient ? 'Ingredient' : 'Name'} value={name} onChangeText={setName} placeholder={fallback} />
      {isIngredient ? null : (
      <View className="gap-2">
        <Text className="text-xs text-muted">Slot</Text>
        <View className="flex-row flex-wrap gap-2">
          {slots.map((s) => (
            <Chip key={s.id} label={s.label ? `${s.name} · ${s.label}` : s.name} selected={slot === s.id} onPress={() => setSlot(s.id)} />
          ))}
        </View>
      </View>
      )}
      {isIngredient ? null : <DateField label="Eaten" mode="datetime" value={at} onChange={setAt} maximumDate={new Date()} />}

      {columns.length > 1 ? (
        <View className="gap-2">
          <Text className="text-xs text-muted">Read values from</Text>
          <View className="flex-row flex-wrap gap-2">
            {columns.map((c) => (
              <Chip key={c.id} label={c.label} tone="indigo" selected={r.review.column === c.id} onPress={() => r.setColumn(c.id)} />
            ))}
          </View>
        </View>
      ) : null}
      <ServingMultiplier serving={r.result.serving} value={m} onChange={r.setMultiplier} label={isIngredient ? 'Servings in the recipe' : 'Servings eaten'} />

      <View className="gap-0.5 rounded-xl bg-inset px-3 py-2.5">
        <Text className="text-sm font-semibold text-foreground">
          {Math.round(nutrients.calories)} cal · {trimNumber(nutrients.protein, 1)} g protein
        </Text>
        <Text className="text-xs text-muted">
          {trimNumber(nutrients.carbs, 1)} g carbs · {trimNumber(netCarbs(nutrients), 1)} g net · {trimNumber(nutrients.fat, 1)} g fat
          {m === 1 ? '' : ` · all at × ${trimNumber(m, 2)}`}
        </Text>
      </View>
      {isIngredient ? null : <CeilingPreview profileID={profileID} draft={nutrients} at={at} />}

      {foods > 1 ? <MintButton label={`Read as ${foods} separate foods`} sublabel="Each food keeps its own values" icon="format-list-checks" variant="ghost" onPress={onSplit} /> : null}

      {r.result.notes.length > 0 ? (
        <View className="gap-1">
          {r.result.notes.map((n) => (
            <Text key={n} className="text-xs text-muted">
              {n}
            </Text>
          ))}
        </View>
      ) : null}

      {r.conflicts.length > 0 ? (
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase text-rose">Printed twice · pick one</Text>
          <Card list>
            {r.conflicts.map((c) => (
              <PasteConflict key={c.key} metric={c.key} rows={c.rows} review={r.review} onPick={r.pickConflict} />
            ))}
          </Card>
        </View>
      ) : null}

      {r.plain.length > 0 ? (
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase text-muted">Values read · {r.plain.length}</Text>
          <Card list>
            {r.plain.map((row) => (
              <PasteRow
                key={row.id}
                row={row}
                review={r.review}
                onEdit={r.setEdit}
                onToggleExcluded={r.toggleExcluded}
                onToggleDV={r.toggleDV}
                onPickForm={r.pickForm}
                remembered={r.rememberedIDs[row.id] !== undefined}
                onUndoRemembered={() => r.undoRemembered(row.id)}
              />
            ))}
          </Card>
        </View>
      ) : (
        <Text className="text-sm text-muted">No nutrient amounts were found in this {fromPhoto ? 'photo' : 'text'}. Map a line below, or go back and {fromPhoto ? 'retake the photo' : 'paste a different text'}.</Text>
      )}

      {r.derived.length > 0 ? (
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase text-muted">Calculated from the values above</Text>
          <Card list>
            {r.derived.map((row) => (
              <PasteRow key={row.id} row={row} review={r.review} />
            ))}
          </Card>
        </View>
      ) : null}

      {r.unmatched.length > 0 ? (
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase text-amber">Not matched · {r.unmatched.length}</Text>
          <Card list>
            {r.unmatched.map((u) => (
              <PasteUnmatched
                key={u.id}
                line={u}
                targets={r.targets}
                onMap={r.mapLine}
                onServing={r.servingLine}
                onIgnore={r.ignoreLine}
                remembered={r.rememberedFor(u)}
                onUseRemembered={() => {
                  const c = r.rememberedFor(u);
                  return c ? r.useRemembered(u, c) : false;
                }}
              />
            ))}
          </Card>
        </View>
      ) : null}

      <View className="gap-2">
        {isIngredient || !onAddToRecipe ? null : <MintButton label="Add to recipe" sublabel="As an ingredient" icon="chef-hat" variant="ghost" onPress={asIngredient} disabled={empty} />}
        <MintButton
          label={savedPreset ? 'Saved as preset' : 'Save as preset'}
          icon={savedPreset ? 'bookmark-check' : 'bookmark-outline'}
          variant="ghost"
          onPress={savePreset}
          disabled={empty}
        />
      </View>
      {savedPreset ? <Text className="text-xs text-mint">Saved at 1 serving. Find it in the Saved Library.</Text> : null}
      {onBack ? <MintButton label={fromPhoto ? 'Back to the photo' : 'Back to the text'} icon="arrow-left" variant="ghost" onPress={onBack} /> : null}
      <Text className="text-xs text-dim">
        Informational record only. Values come from the {fromPhoto ? 'photo you scanned' : 'text you pasted'} and may contain reading errors; this is not medical or dietary advice.
      </Text>
      <View className="h-20" />
    </Sheet>
  );
}
