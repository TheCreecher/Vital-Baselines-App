import { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { DrinkDayPreview } from '@/features/nutrition/components/drink-day-preview';
import { DrinkFields } from '@/features/nutrition/components/drink-fields';
import { NutrientFields } from '@/features/nutrition/components/nutrient-fields';
import { TimeShortcuts } from '@/features/nutrition/components/time-shortcuts';
import { infoFrom } from '@/features/nutrition/hooks/use-drink-review';
import { useNutrientForm } from '@/features/nutrition/hooks/use-nutrient-form';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { DrinkDraft, DrinkInfo, Meal, Nutrients, SavedMeal, VolumeUnit } from '@/features/nutrition/types/nutrition';
import { DRINK_SLOT, fromOz, ML_PER_OZ, guessKind, kindDef, waterPortion, withAlcoholEstimate } from '@/features/nutrition/utils/drinks';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { confirmDelete } from '@/lib/confirm';
import { trimNumber } from '@/lib/units';
import { savePreset as savePresetPrompt } from '@/features/nutrition/utils/save-preset';

type DrinkSheetProps = {
  open: boolean;
  onClose: () => void;
  profileID: string;
  /** Editing a logged drink. */
  meal?: Meal;
  defaultAt: Date;
  savedDrinks: SavedMeal[];
  recentDrinks: Meal[];
};

const ZERO: Nutrients = { calories: 0, protein: 0, carbs: 0, fiberSoluble: 0, fiberInsoluble: 0, fat: 0, micros: {} };

function draftOf(name: string, d: DrinkInfo | undefined, unit: VolumeUnit): DrinkDraft {
  const kind = d?.kind ?? guessKind(name);
  return { volume: fromOz(d?.volumeOz, unit), unit, kind, waterBased: d?.waterBased ?? kindDef(kind).waterBased, abv: d?.abv === undefined ? '' : String(d.abv) };
}

export function DrinkSheet(props: DrinkSheetProps) {
  if (!props.open) return null;
  return <DrinkSheetBody key={props.meal?.id ?? 'new'} {...props} />;
}

function DrinkSheetBody({ onClose, profileID, meal, defaultAt, savedDrinks, recentDrinks }: DrinkSheetProps) {
  const profile = useActiveProfile();
  const unit: VolumeUnit = profile.units.fluid === 'oz' ? 'oz' : 'ml';
  const addMeal = useNutritionStore((s) => s.addMeal);
  const updateMeal = useNutritionStore((s) => s.updateMeal);
  const deleteMeal = useNutritionStore((s) => s.deleteMeal);
  const [name, setName] = useState(meal?.name ?? '');
  const [draft, setDraft] = useState<DrinkDraft>(() => draftOf(meal?.name ?? '', meal?.drink, unit));
  const nf = useNutrientForm(meal ?? ZERO);
  const [at, setAt] = useState(meal ? new Date(meal.eatenAt) : defaultAt);
  const [asPreset, setAsPreset] = useState(false);
  const [kindTouched, setKindTouched] = useState(meal !== undefined);

  const { info } = infoFrom(draft, 1);
  const typedNutrients = nf.build();
  const { nutrients, estimated } = withAlcoholEstimate(typedNutrients, info);
  const canSave = name.trim() !== '' && (info.volumeOz > 0 || nutrients.calories > 0);

  const useTemplate = (t: { name: string; nutrients: Nutrients; drink?: DrinkInfo }) => {
    Presets.System.selection();
    setName(t.name);
    nf.reset(t.nutrients);
    setDraft(draftOf(t.name, t.drink, unit));
    setKindTouched(true);
  };

  const onName = (v: string) => {
    setName(v);
    if (kindTouched) return;
    const kind = guessKind(v);
    if (kind !== draft.kind || kindDef(kind).waterBased !== draft.waterBased) {
      setDraft((d) => ({ ...d, kind, waterBased: kindDef(kind).waterBased }));
    }
  };

  const save = () => {
    Keyboard.dismiss();
    const entry = {
      ...nutrients,
      profileID,
      slotID: DRINK_SLOT,
      name: name.trim(),
      eatenAt: at.toISOString(),
      drink: info,
      serving: { label: 'drink', ml: info.volumeOz > 0 ? Math.round(info.volumeOz * ML_PER_OZ) : undefined, multiplier: 1, base: nutrients },
    };
    if (meal) updateMeal(meal.id, entry);
    else addMeal({ ...entry, source: 'manual' });
    Presets.System.notificationSuccess();
    onClose();
    if (asPreset) void savePresetPrompt({ ...nutrients, profileID, name: name.trim(), drink: info });
  };

  const remove = () => {
    if (!meal) return;
    confirmDelete({
      title: 'Delete this drink?',
      message: `${meal.name} comes off the day's fluid and nutrient totals. This can't be undone.`,
      onConfirm: () => {
        deleteMeal(meal.id);
        onClose();
      },
    });
  };

  const quick = [
    ...savedDrinks.map((s) => ({ id: s.id, name: s.name, nutrients: s as Nutrients, drink: s.drink, saved: true })),
    ...recentDrinks.filter((m) => !savedDrinks.some((s) => s.name.toLowerCase() === m.name.toLowerCase())).map((m) => ({ id: m.id, name: m.name, nutrients: m as Nutrients, drink: m.drink, saved: false })),
  ].slice(0, 12);

  return (
    <Sheet
      open
      onClose={onClose}
      title={meal ? 'Edit drink' : 'Log a drink'}
      subtitle="Record any drink with its volume and the label values you have. Every drink counts toward total fluid."
      footer={<MintButton label={meal ? 'Save changes' : 'Log drink'} icon="check" onPress={save} disabled={!canSave} />}>
      {meal || quick.length === 0 ? null : (
        <View className="gap-1.5">
          <Text className="text-xs font-semibold uppercase text-muted">Saved and recent drinks</Text>
          <View className="flex-row flex-wrap gap-2">
            {quick.map((q) => (
              <Chip key={q.id} label={q.saved ? `★ ${q.name}` : q.name} tone="indigo" selected={false} onPress={() => useTemplate(q)} />
            ))}
          </View>
        </View>
      )}
      <FieldInput label="Drink" value={name} onChangeText={onName} placeholder="Water, cold brew, cola, IPA…" />
      <DrinkFields
        draft={draft}
        onChange={(p) => {
          if (p.kind !== undefined) setKindTouched(true);
          setDraft({ ...draft, ...p });
        }}
      />
      <Text className="text-xs font-semibold uppercase text-muted">Label values (optional)</Text>
      <NutrientFields nf={nf} />
      {estimated ? <Text className="text-xs text-muted">Alcohol grams estimated from volume × ABV × 0.789 g/mL: ≈ {trimNumber(nutrients.micros.alcohol ?? 0, 1)} g. Enter a value under Drinks › Alcohol to use the label's instead.</Text> : null}
      <TimeShortcuts label="Drank" value={at} onChange={setAt} />
      <DrinkDayPreview profileID={profileID} at={at} addOz={info.volumeOz} addWaterOz={waterPortion(info)} excludeMealID={meal?.id} />
      <Chip label={asPreset ? 'Saving as a preset too' : 'Also save as a preset'} tone="mint" selected={asPreset} onPress={() => setAsPreset(!asPreset)} />
      {meal ? <MintButton label="Delete drink" icon="trash-can-outline" variant="ghost" onPress={remove} /> : null}
      <Text className="text-xs text-dim">Informational record only; not medical or dietary advice.</Text>
      <View className="h-16" />
    </Sheet>
  );
}
