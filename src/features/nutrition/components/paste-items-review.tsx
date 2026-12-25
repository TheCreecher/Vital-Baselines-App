import { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Chip } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { CeilingPreview } from '@/features/nutrition/components/ceiling-preview';
import { PasteItemCard } from '@/features/nutrition/components/paste-item-card';
import { type LiveItem, useMultiPasteReview } from '@/features/nutrition/hooks/use-multi-paste-review';
import { netCarbs, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MealSlot, RecipeIngredient } from '@/features/nutrition/types/nutrition';
import type { AliasIndex } from '@/features/nutrition/utils/parse/aliases';
import type { SplitResult } from '@/features/nutrition/utils/parse/split-items';
import { trimNumber } from '@/lib/units';
import { uid } from '@/lib/uid';
import { savePresets as savePresetsPrompt } from '@/features/nutrition/utils/save-preset';

type PasteItemsReviewProps = {
  split: SplitResult;
  index: AliasIndex;
  source: 'paste' | 'ocr';
  onClose: () => void;
  onBack?: () => void;
  onSaved?: () => void;
  /** Switch to reading the whole paste as one food. */
  onReadAsOne: () => void;
  profileID: string;
  slots: MealSlot[];
  slotID?: string;
  defaultAt: Date;
  mode: 'meal' | 'ingredient';
  onAddToRecipe?: (ingredients: RecipeIngredient[]) => void;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Review for a paste that lists several foods: each food keeps its own values, then log them apart or as one meal. */
export function PasteItemsReview({ split, index, source, onClose, onBack, onSaved, onReadAsOne, profileID, slots, slotID, defaultAt, mode, onAddToRecipe }: PasteItemsReviewProps) {
  const r = useMultiPasteReview(split.items, index, { profileID, sourceType: source === 'ocr' ? 'scan' : 'paste' });
  const addMeal = useNutritionStore((s) => s.addMeal);
  const [slot, setSlot] = useState(slotID ?? slots[0]?.id ?? '');
  const [at, setAt] = useState(defaultAt);
  const [combinedName, setCombinedName] = useState('');
  const [savedPresets, setSavedPresets] = useState(0);
  const done = onSaved ?? onClose;
  const isIngredient = mode === 'ingredient';
  const n = r.chosen.length;
  const nameOf = (it: LiveItem, i: number) => it.name.trim() || `Food ${i + 1}`;
  const autoName = r.chosen.map((it, i) => nameOf(it, i)).join(' + ');
  const fromPhoto = source === 'ocr';
  const c = r.combined;

  const logSeparate = () => {
    Keyboard.dismiss();
    r.recordCorrections();
    const now = new Date().toISOString();
    r.chosen.forEach((it, i) => {
      const s = it.result.serving;
      addMeal({
        ...it.out.nutrients,
        profileID,
        slotID: slot,
        name: nameOf(it, i),
        eatenAt: at.toISOString(),
        source,
        serving: { label: s.label, grams: s.grams, ml: s.ml, multiplier: it.review.multiplier, base: it.out.base },
        flags: it.out.flags,
        createdAt: now,
        updatedAt: now,
      });
    });
    Presets.System.notificationSuccess();
    done();
  };

  const logCombined = () => {
    Keyboard.dismiss();
    r.recordCorrections();
    const now = new Date().toISOString();
    addMeal({
      ...c,
      profileID,
      slotID: slot,
      name: combinedName.trim() || autoName,
      eatenAt: at.toISOString(),
      source,
      serving: { label: plural(n, 'food', 'foods'), multiplier: 1, base: c },
      flags: r.combinedFlags,
      createdAt: now,
      updatedAt: now,
    });
    Presets.System.notificationSuccess();
    done();
  };

  const addIngredients = () => {
    Keyboard.dismiss();
    if (!onAddToRecipe) return;
    r.recordCorrections();
    onAddToRecipe(
      r.chosen.map((it, i) => {
        const s = it.result.serving;
        const m = it.review.multiplier;
        return {
          ...it.out.nutrients,
          id: uid('ing'),
          name: nameOf(it, i),
          amount: s.grams ? s.grams * m : m,
          unit: s.grams ? 'g' : m === 1 ? 'serving' : 'servings',
          source,
          flags: it.out.flags,
        };
      }),
    );
    Presets.System.notificationSuccess();
    done();
  };

  const savePresets = async () => {
    const count = await savePresetsPrompt(r.chosen.map((it, i) => ({ ...it.out.base, profileID, name: nameOf(it, i) })));
    if (count === 0) return;
    Presets.System.notificationSuccess();
    setSavedPresets(count);
  };

  const footer = isIngredient ? (
    <MintButton label={n === 0 ? 'Nothing to add yet' : `Add ${plural(n, 'ingredient', 'ingredients')}`} icon="check" onPress={addIngredients} disabled={n === 0} />
  ) : (
    <View className="gap-2">
      <MintButton label={n === 0 ? 'Nothing to log yet' : `Log as separate items (${n})`} icon="format-list-checks" onPress={logSeparate} disabled={n === 0} />
      <MintButton label="Combine as 1 meal" icon="call-merge" variant="ghost" onPress={logCombined} disabled={n === 0} />
    </View>
  );

  return (
    <Sheet
      open
      onClose={onClose}
      title="Check what was read"
      subtitle={`Read ${plural(r.items.length, 'food', 'foods')} from your ${fromPhoto ? 'photo' : 'text'} on this phone. Each keeps its own values; nothing is saved until you choose below.`}
      footer={footer}>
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

      {split.totals.length > 0 ? (
        <Text className="text-xs text-muted">
          Left out {split.totals.length === 1 ? 'a total line' : `${split.totals.length} total lines`} (“{split.totals[0]}”) so these foods are not counted twice.
        </Text>
      ) : null}

      {r.items.map((it, i) => (
        <PasteItemCard
          key={it.id}
          item={it}
          position={i + 1}
          total={r.items.length}
          ingredient={isIngredient}
          onName={(v) => r.setName(it.id, v)}
          onToggleIncluded={() => r.toggleIncluded(it.id)}
          onMultiplier={(m) => r.setMultiplier(it.id, m)}
          onEdit={(rowID, v) => r.setEdit(it.id, rowID, v)}
          onToggleExcluded={(rowID) => r.toggleExcluded(it.id, rowID)}
          onToggleDV={(rowID) => r.toggleDV(it.id, rowID)}
          onPickForm={(rowID, form) => r.pickForm(it.id, rowID, form)}
          onPickConflict={(key, rowID) => r.pickConflict(it.id, key, rowID)}
        />
      ))}

      <View className="gap-2">
        <Text className="text-xs font-semibold uppercase text-muted">
          Included · {n} of {r.items.length}
        </Text>
        <View className="gap-0.5 rounded-xl bg-inset px-3 py-2.5">
          <Text className="text-sm font-semibold text-foreground">
            {Math.round(c.calories)} cal · {trimNumber(c.protein, 1)} g protein
          </Text>
          <Text className="text-xs text-muted">
            {trimNumber(c.carbs, 1)} g carbs · {trimNumber(netCarbs(c), 1)} g net · {trimNumber(c.fat, 1)} g fat
          </Text>
        </View>
      </View>
      {isIngredient ? null : <CeilingPreview profileID={profileID} draft={c} at={at} />}
      {isIngredient ? null : <FieldInput label="Name if combined" value={combinedName} onChangeText={setCombinedName} placeholder={autoName || 'Combined meal'} />}

      <View className="gap-2">
        {isIngredient || !onAddToRecipe ? null : (
          <MintButton label="Add to recipe" sublabel={`As ${plural(n, 'separate ingredient', 'separate ingredients')}`} icon="chef-hat" variant="ghost" onPress={addIngredients} disabled={n === 0} />
        )}
        <MintButton
          label={savedPresets > 0 ? `Saved ${plural(savedPresets, 'preset', 'presets')}` : 'Save as preset'}
          sublabel={savedPresets > 0 ? undefined : `${plural(n, 'preset', 'presets')}, one per food`}
          icon={savedPresets > 0 ? 'bookmark-check' : 'bookmark-outline'}
          variant="ghost"
          onPress={savePresets}
          disabled={n === 0 || savedPresets > 0}
        />
        <MintButton label="Read as one food instead" sublabel="Every value as one label" icon="text-box-outline" variant="ghost" onPress={onReadAsOne} />
      </View>
      {savedPresets > 0 ? <Text className="text-xs text-mint">Saved at 1 serving each. Find them in the Saved Library.</Text> : null}
      {onBack ? <MintButton label={fromPhoto ? 'Back to the photo' : 'Back to the text'} icon="arrow-left" variant="ghost" onPress={onBack} /> : null}
      <Text className="text-xs text-dim">
        Informational record only. Values come from the {fromPhoto ? 'photo you scanned' : 'text you pasted'} and may contain reading errors; this is not medical or dietary advice.
      </Text>
      <View className="h-20" />
    </Sheet>
  );
}
