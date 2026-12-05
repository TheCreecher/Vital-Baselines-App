import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { PillToggle } from '@/components/pill-toggle';
import { Sheet } from '@/components/sheet';
import { useMicros } from '@/features/nutrition/hooks/use-micros';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useSelection } from '@/features/selection/store/selection-store';
import type { Meal, MealSlot, MicroDef, Nutrients } from '@/features/nutrition/types/nutrition';
import { confirmDelete } from '@/lib/confirm';
import { parseNumber, trimNumber } from '@/lib/units';

type MealSheetProps = {
  open: boolean;
  onClose: () => void;
  profileID: string;
  slots: MealSlot[];
  /** Editing an existing meal, or a template (saved meal) to start from. */
  meal?: Meal;
  template?: Partial<Nutrients> & { name?: string; image?: Meal['image'] };
  slotID?: string;
};

const MACROS: { key: 'calories' | 'protein' | 'carbs' | 'fiberSoluble' | 'fiberInsoluble' | 'fat'; label: string; unit: string }[] = [
  { key: 'calories', label: 'Calories', unit: 'cal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'carbs', label: 'Total carbs', unit: 'g' },
  { key: 'fat', label: 'Fat', unit: 'g' },
  { key: 'fiberSoluble', label: 'Soluble fiber', unit: 'g' },
  { key: 'fiberInsoluble', label: 'Insoluble fiber', unit: 'g' },
];

function initial(list: MicroDef[], source?: Partial<Nutrients> & { name?: string }): Record<string, string> {
  const out: Record<string, string> = { name: source?.name ?? '' };
  for (const m of MACROS) out[m.key] = source?.[m.key] !== undefined ? trimNumber(source[m.key] as number, 1) : '';
  for (const m of list) out[`micro_${m.key}`] = source?.micros?.[m.key] !== undefined ? trimNumber(source.micros[m.key], 2) : '';
  return out;
}

export function MealSheet(props: MealSheetProps) {
  if (!props.open) return null;
  return <MealSheetBody {...props} />;
}

function MealSheetBody({ open, onClose, profileID, slots, meal, template, slotID }: MealSheetProps) {
  const addMeal = useNutritionStore((s) => s.addMeal);
  const updateMeal = useNutritionStore((s) => s.updateMeal);
  const deleteMeal = useNutritionStore((s) => s.deleteMeal);
  const saveMealAsSaved = useNutritionStore((s) => s.saveMealAsSaved);
  const sel = useSelection();
  const list = useMicros().filter((m) => sel.isOn(`micro:${m.key}`) || meal?.micros?.[m.key] !== undefined);
  const [form, setForm] = useState<Record<string, string>>(() => initial(list, meal ?? template));
  const [slot, setSlot] = useState(meal?.slotID ?? slotID ?? slots[0]?.id ?? '');
  const [at, setAt] = useState(() => (meal ? new Date(meal.eatenAt) : new Date()));
  const [tier, setTier] = useState<'core' | 'expanded'>('core');
  const [notes, setNotes] = useState(meal?.notes ?? '');
  const set = (k: string) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const build = (): Omit<Meal, 'id'> => {
    const micros: Record<string, number> = { ...(meal?.micros ?? template?.micros ?? {}) };
    for (const m of list) {
      const v = parseNumber(form[`micro_${m.key}`]);
      if (v === undefined) delete micros[m.key];
      if (v !== undefined) micros[m.key] = v;
    }
    const num = (k: string) => parseNumber(form[k]) ?? 0;
    return {
      profileID,
      slotID: slot,
      name: form.name.trim() || 'Meal',
      eatenAt: at.toISOString(),
      notes: notes.trim() || undefined,
      image: meal?.image ?? template?.image,
      calories: num('calories'),
      protein: num('protein'),
      carbs: num('carbs'),
      fiberSoluble: num('fiberSoluble'),
      fiberInsoluble: num('fiberInsoluble'),
      fat: num('fat'),
      micros,
    };
  };

  const save = (alsoSave: boolean) => {
    const data = build();
    const id = meal ? meal.id : addMeal(data);
    if (meal) updateMeal(meal.id, data);
    if (alsoSave) saveMealAsSaved(id);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={meal ? 'Edit meal' : 'Log a meal'}
      subtitle="Logging a meal resets your fasting timer."
      footer={
        <View className="gap-2">
          <MintButton label={meal ? 'Save changes' : 'Log meal'} icon="check" onPress={() => save(false)} />
          <View className="flex-row gap-2">
            <MintButton label="Log & save meal" icon="bookmark-plus-outline" variant="ghost" onPress={() => save(true)} className="flex-1" />
            {meal ? (
              <MintButton
                label="Delete"
                icon="trash-can-outline"
                variant="ghost"
                onPress={() => confirmDelete({ title: 'Delete this meal?', onConfirm: () => { deleteMeal(meal.id); onClose(); } })}
              />
            ) : null}
          </View>
        </View>
      }>
      <FieldInput label="Meal name" value={form.name} onChangeText={set('name')} placeholder="e.g. Chicken, rice & broccoli" />
      <View className="gap-2">
        <Text className="text-xs text-muted">Slot</Text>
        <View className="flex-row flex-wrap gap-2">
          {slots.map((s) => (
            <Chip key={s.id} label={s.label ? `${s.name} · ${s.label}` : s.name} selected={slot === s.id} onPress={() => setSlot(s.id)} />
          ))}
        </View>
      </View>
      <DateField label="Eaten at" value={at} onChange={setAt} mode="datetime" maximumDate={new Date()} />
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-semibold text-foreground">Nutrients</Text>
        <PillToggle values={['core', 'expanded'] as const} labels={['Core', 'Expanded']} value={tier} onChange={setTier} />
      </View>
      <View className="flex-row flex-wrap gap-y-3">
        {MACROS.map((m) => (
          <View key={m.key} className="w-1/2 pr-2">
            <FieldInput label={m.label} value={form[m.key]} onChangeText={set(m.key)} unit={m.unit} numeric placeholder="0" />
          </View>
        ))}
      </View>
      <View className="flex-row items-center justify-between rounded-xl bg-inset px-3 py-2.5">
        <Text className="text-sm text-muted">Net carbs (carbs − fiber)</Text>
        <Text className="text-base font-semibold text-sky">{trimNumber(Math.max(0, (parseNumber(form.carbs) ?? 0) - (parseNumber(form.fiberSoluble) ?? 0) - (parseNumber(form.fiberInsoluble) ?? 0)), 1)} g</Text>
      </View>
      {tier === 'expanded' ? (
        <View className="flex-row flex-wrap gap-y-3">
          {list.length === 0 ? <Text className="text-xs text-muted">No micronutrients selected. Pick some in Settings › Choose tracked metrics.</Text> : null}
          {list.map((m) => (
            <View key={m.key} className="w-1/2 pr-2">
              <FieldInput label={m.label} value={form[`micro_${m.key}`]} onChangeText={set(`micro_${m.key}`)} unit={m.unit} numeric placeholder="—" />
            </View>
          ))}
        </View>
      ) : null}
      <FieldInput label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="How you felt, where you ate…" />
    </Sheet>
  );
}
