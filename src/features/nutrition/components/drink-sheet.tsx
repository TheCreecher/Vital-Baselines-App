import { useState } from 'react';
import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { DrinkDayPreview } from '@/features/nutrition/components/drink-day-preview';
import { DrinkFields } from '@/features/nutrition/components/drink-fields';
import { TimeShortcuts } from '@/features/nutrition/components/time-shortcuts';
import { infoFrom } from '@/features/nutrition/hooks/use-drink-review';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { DrinkDraft, DrinkInfo, Meal, Nutrients, SavedMeal, VolumeUnit } from '@/features/nutrition/types/nutrition';
import { DRINK_SLOT, fromOz, ML_PER_OZ, guessKind, kindDef, waterPortion, withAlcoholEstimate } from '@/features/nutrition/utils/drinks';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { confirmDelete } from '@/lib/confirm';
import { parseNumber, trimNumber } from '@/lib/units';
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

/** The values a drink sheet edits; everything else on the entry is kept as it was. */
const FIELDS = [
  { key: 'calories', label: 'Calories', unit: 'kcal' },
  { key: 'carbs', label: 'Total carbs', unit: 'g' },
  { key: 'total_sugar', label: 'Total sugars', unit: 'g' },
  { key: 'added_sugar', label: 'Added sugars', unit: 'g' },
  { key: 'sodium', label: 'Sodium', unit: 'mg' },
  { key: 'potassium', label: 'Potassium', unit: 'mg' },
  { key: 'caffeine', label: 'Caffeine', unit: 'mg' },
  { key: 'alcohol', label: 'Alcohol', unit: 'g' },
] as const;

type FieldKey = (typeof FIELDS)[number]['key'];
const PAIRS = [0, 2, 4, 6].map((i) => FIELDS.slice(i, i + 2));

function valuesOf(n: Nutrients): Record<FieldKey, string> {
  const get = (k: FieldKey) => {
    const v = k === 'calories' ? n.calories : k === 'carbs' ? n.carbs : n.micros[k];
    if (v === undefined || ((k === 'calories' || k === 'carbs') && v === 0)) return '';
    return trimNumber(v, 1);
  };
  return Object.fromEntries(FIELDS.map((f) => [f.key, get(f.key)])) as Record<FieldKey, string>;
}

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
  const [base, setBase] = useState<Nutrients>(meal ?? ZERO);
  const [name, setName] = useState(meal?.name ?? '');
  const [draft, setDraft] = useState<DrinkDraft>(() => draftOf(meal?.name ?? '', meal?.drink, unit));
  const [values, setValues] = useState(() => valuesOf(meal ?? ZERO));
  const [at, setAt] = useState(meal ? new Date(meal.eatenAt) : defaultAt);
  const [asPreset, setAsPreset] = useState(false);
  const [kindTouched, setKindTouched] = useState(meal !== undefined);

  const { info } = infoFrom(draft, 1);
  const typed = (k: FieldKey) => parseNumber(values[k]);
  const micros = { ...base.micros };
  for (const f of FIELDS) {
    if (f.key === 'calories' || f.key === 'carbs') continue;
    const v = typed(f.key);
    if (v === undefined) delete micros[f.key];
    else micros[f.key] = v;
  }
  const typedNutrients: Nutrients = { ...base, calories: typed('calories') ?? 0, carbs: typed('carbs') ?? 0, micros };
  const { nutrients, estimated } = withAlcoholEstimate(typedNutrients, info);
  const canSave = name.trim() !== '' && (info.volumeOz > 0 || nutrients.calories > 0);

  const useTemplate = (t: { name: string; nutrients: Nutrients; drink?: DrinkInfo }) => {
    Presets.System.selection();
    setName(t.name);
    setBase(t.nutrients);
    setValues(valuesOf(t.nutrients));
    setDraft(draftOf(t.name, t.drink, unit));
    setKindTouched(true);
  };

  const onName = (v: string) => {
    setName(v);
    if (kindTouched) return;
    const kind = guessKind(v);
    setDraft({ ...draft, kind, waterBased: kindDef(kind).waterBased });
  };

  const save = () => {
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
      {PAIRS.map((pair) => (
        <View key={pair[0].key} className="flex-row gap-2">
          {pair.map((f) => (
          <View key={f.key} className="flex-1">
            <FieldInput
              label={f.label}
              value={values[f.key]}
              onChangeText={(v) => setValues({ ...values, [f.key]: v })}
              placeholder={f.key === 'alcohol' && estimated ? `≈ ${trimNumber(nutrients.micros.alcohol ?? 0, 1)}` : '—'}
              unit={f.unit}
              numeric
            />
          </View>
          ))}
        </View>
      ))}
      {estimated ? <Text className="text-xs text-muted">Alcohol grams estimated from volume × ABV × 0.789 g/mL. Type a value to use the label's instead.</Text> : null}
      <TimeShortcuts label="Drank" value={at} onChange={setAt} />
      <DrinkDayPreview profileID={profileID} at={at} addOz={info.volumeOz} addWaterOz={waterPortion(info)} excludeMealID={meal?.id} />
      <Chip label={asPreset ? 'Saving as a preset too' : 'Also save as a preset'} tone="mint" selected={asPreset} onPress={() => setAsPreset(!asPreset)} />
      {meal ? <MintButton label="Delete drink" icon="trash-can-outline" variant="ghost" onPress={remove} /> : null}
      <Text className="text-xs text-dim">Informational record only; not medical or dietary advice.</Text>
      <View className="h-16" />
    </Sheet>
  );
}
