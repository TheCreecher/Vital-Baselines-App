import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { PillToggle } from '@/components/pill-toggle';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { DayChips } from '@/features/nutrition/components/day-chips';
import { useMetricTiers } from '@/features/nutrition/hooks/use-metric-tiers';
import { effectiveMicros, netCarbs, sumNutrients, useNutritionStore, DEFAULT_TARGETS } from '@/features/nutrition/store/nutrition-store';
import type { Meal, MealSlot, MetricDef, Nutrients } from '@/features/nutrition/types/nutrition';
import { goalLine, goalOf } from '@/features/nutrition/utils/ceilings';
import { METRIC_GROUPS } from '@/features/nutrition/utils/metric-catalog';
import { describeRule, fiberOf } from '@/features/nutrition/utils/net-carbs';
import { confirmDelete } from '@/lib/confirm';
import { dayKey } from '@/lib/dates';
import { parseNumber, trimNumber } from '@/lib/units';

type MealSheetProps = {
  open: boolean;
  onClose: () => void;
  profileID: string;
  slots: MealSlot[];
  /** Editing an existing meal, or a template (saved meal) to start from. */
  meal?: Meal;
  template?: Partial<Nutrients> & { name?: string; image?: Meal['image']; serving?: Meal['serving'] };
  slotID?: string;
  /** When a new meal happened, defaulting to now. The day switcher passes a time on a past day. */
  defaultAt?: Date;
};

type MacroKey = 'calories' | 'protein' | 'carbs' | 'fiberTotal' | 'fiberSoluble' | 'fiberInsoluble' | 'fat';

const MACROS: { key: MacroKey; label: string; unit: string; sel: string }[] = [
  { key: 'calories', label: 'Calories', unit: 'cal', sel: 'macro:calories' },
  { key: 'protein', label: 'Protein', unit: 'g', sel: 'macro:protein' },
  { key: 'fat', label: 'Total fat', unit: 'g', sel: 'macro:fat' },
  { key: 'carbs', label: 'Total carbs', unit: 'g', sel: 'macro:carbs' },
  { key: 'fiberTotal', label: 'Fiber (total)', unit: 'g', sel: 'macro:fiber' },
  { key: 'fiberSoluble', label: 'Soluble fiber', unit: 'g', sel: 'macro:fiber' },
  { key: 'fiberInsoluble', label: 'Insoluble fiber', unit: 'g', sel: 'macro:fiber' },
];

function initial(list: MetricDef[], source?: Partial<Nutrients> & { name?: string }): Record<string, string> {
  const out: Record<string, string> = { name: source?.name ?? '' };
  for (const m of MACROS) {
    const v = source?.[m.key];
    out[m.key] = v !== undefined && v !== null ? trimNumber(v as number, 1) : '';
  }
  for (const m of list) out[`micro_${m.key}`] = source?.micros?.[m.key] !== undefined ? trimNumber(source.micros[m.key], 2) : '';
  return out;
}

export function MealSheet(props: MealSheetProps) {
  if (!props.open) return null;
  return <MealSheetBody {...props} />;
}

function MealSheetBody({ open, onClose, profileID, slots, meal, template, slotID, defaultAt }: MealSheetProps) {
  const addMeal = useNutritionStore((s) => s.addMeal);
  const updateMeal = useNutritionStore((s) => s.updateMeal);
  const deleteMeal = useNutritionStore((s) => s.deleteMeal);
  const saveMealAsSaved = useNutritionStore((s) => s.saveMealAsSaved);
  const meals = useNutritionStore((s) => s.meals);
  const rule = useNutritionStore((s) => s.netCarbRule);
  const targets = useNutritionStore((s) => s.targets[profileID]) ?? DEFAULT_TARGETS;
  const tiers = useMetricTiers();
  const microOf = (want: 'primary' | 'secondary') =>
    tiers.all.filter((m) => m.def.kind === 'micro' && (m.placement === want || (want === 'secondary' && m.placement === 'hidden' && meal?.micros?.[m.def.key] !== undefined)));
  const primaryMicros = microOf('primary').map((m) => m.def);
  const secondaryMicros = microOf('secondary').map((m) => m.def);
  const list = [...primaryMicros, ...secondaryMicros];
  const [form, setForm] = useState<Record<string, string>>(() => initial(list, meal ?? template));
  const [slot, setSlot] = useState(meal?.slotID ?? slotID ?? slots[0]?.id ?? '');
  const [at, setAt] = useState(() => (meal ? new Date(meal.eatenAt) : (defaultAt ?? new Date())));
  const [tier, setTier] = useState<'core' | 'expanded'>('core');
  const [notes, setNotes] = useState(meal?.notes ?? '');
  const [rough, setRough] = useState(meal?.flags?.includes('rough') ?? false);
  const set = (k: string) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const pickDay = (d: Date) => {
    const next = new Date(d);
    next.setHours(at.getHours(), at.getMinutes(), 0, 0);
    setAt(next > new Date() ? new Date() : next);
  };

  const build = (): Omit<Meal, 'id'> => {
    const micros: Record<string, number> = { ...(meal?.micros ?? template?.micros ?? {}) };
    for (const m of list) {
      const v = parseNumber(form[`micro_${m.key}`]);
      if (v === undefined) delete micros[m.key];
      if (v !== undefined) micros[m.key] = v;
    }
    const num = (k: string) => parseNumber(form[k]) ?? 0;
    const flags = (meal?.flags ?? []).filter((f) => f !== 'rough');
    return {
      profileID,
      slotID: slot,
      name: form.name.trim() || 'Meal',
      eatenAt: at.toISOString(),
      notes: notes.trim() || undefined,
      image: meal?.image ?? template?.image,
      source: meal?.source ?? (template ? 'repeat' : 'manual'),
      serving: meal?.serving ?? template?.serving,
      flags: rough ? [...flags, 'rough'] : flags,
      calories: num('calories'),
      protein: num('protein'),
      carbs: num('carbs'),
      fiberTotal: parseNumber(form.fiberTotal),
      fiberSoluble: num('fiberSoluble'),
      fiberInsoluble: num('fiberInsoluble'),
      fat: num('fat'),
      micros,
    };
  };

  const draft = build();
  const dayMeals = meals.filter((m) => m.profileID === profileID && m.id !== meal?.id && dayKey(m.eatenAt) === dayKey(at));
  const after = sumNutrients([...dayMeals, { ...draft, id: 'draft' }]);
  const draftMicros = effectiveMicros(draft.micros);
  const preview = [
    ...tiers.primary.map((m) => {
      const key = m.def.key;
      const macroValues: Record<string, number> = {
        calories: after.calories,
        protein: after.protein,
        fat: after.fat,
        carbs: after.carbs,
        netCarbs: netCarbs(after, rule),
        fiber: fiberOf(after),
      };
      const value = m.def.kind === 'macro' ? (macroValues[key] ?? 0) : (after.micros[key] ?? 0);
      const goal = goalOf(targets, m.def.kind, key);
      return { id: m.id, label: m.def.label, unit: m.def.unit, value, goal, line: goalLine(value, goal, m.def.unit) };
    }),
  ].filter((p) => p.goal.ceiling !== undefined);
  const overs = preview.filter((p) => p.line.over);

  const save = (alsoSave: boolean) => {
    const id = meal ? meal.id : addMeal(draft);
    if (meal) updateMeal(meal.id, draft);
    if (alsoSave) saveMealAsSaved(id);
    onClose();
  };

  const microField = (m: MetricDef) => {
    const derivedNatural = m.key === 'natural_sugar' && draftMicros.natural_sugar !== undefined ? trimNumber(draftMicros.natural_sugar, 1) : undefined;
    return (
      <View key={m.key} className="w-1/2 pr-2">
        <FieldInput
          label={m.label}
          value={form[`micro_${m.key}`]}
          onChangeText={set(`micro_${m.key}`)}
          unit={m.unit}
          numeric
          placeholder={derivedNatural ?? '—'}
          hint={derivedNatural ? 'Calculated from total − added' : m.hint}
        />
      </View>
    );
  };

  const groups = [...METRIC_GROUPS, 'Custom'].map((g) => ({ g, items: secondaryMicros.filter((m) => m.group === g) })).filter((x) => x.items.length > 0);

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
            <MintButton label={meal ? 'Save & add to Saved' : 'Log & save meal'} icon="bookmark-plus-outline" variant="ghost" onPress={() => save(true)} className="flex-1" />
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
      <View className="gap-2">
        <DateField label="Eaten at" value={at} onChange={(d) => setAt(d > new Date() ? new Date() : d)} mode="datetime" maximumDate={new Date()} />
        <DayChips value={at} onPick={pickDay} />
      </View>
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-semibold text-foreground">Nutrients</Text>
        <PillToggle values={['core', 'expanded'] as const} labels={['Core', 'Expanded']} value={tier} onChange={setTier} />
      </View>
      <View className="flex-row flex-wrap gap-y-3">
        {MACROS.map((m) => (
          <View key={m.key} className="w-1/2 pr-2">
            <FieldInput
              label={m.label}
              value={form[m.key]}
              onChangeText={set(m.key)}
              unit={m.unit}
              numeric
              placeholder={m.key === 'fiberTotal' ? trimNumber((parseNumber(form.fiberSoluble) ?? 0) + (parseNumber(form.fiberInsoluble) ?? 0), 1) : '0'}
              hint={m.key === 'fiberTotal' ? 'Used over soluble + insoluble when entered' : undefined}
            />
          </View>
        ))}
        {primaryMicros.map(microField)}
      </View>
      <View className="gap-0.5 rounded-xl bg-inset px-3 py-2.5">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-muted">Net carbs</Text>
          <Text className="text-base font-semibold text-sky">{trimNumber(netCarbs(draft, rule), 1)} g</Text>
        </View>
        <Text className="text-xs text-dim">{describeRule(rule)}</Text>
      </View>
      {tier === 'expanded' ? (
        <View className="gap-4">
          {groups.length === 0 ? <Text className="text-xs text-muted">No Secondary metrics. Choose them in Nutrition › Metrics.</Text> : null}
          {groups.map(({ g, items }) => (
            <View key={g} className="gap-2">
              <Text className="text-xs font-semibold uppercase text-lavender">{g}</Text>
              <View className="flex-row flex-wrap gap-y-3">{items.map(microField)}</View>
            </View>
          ))}
        </View>
      ) : (
        <Text className="text-xs text-dim">{secondaryMicros.length} more in Expanded.</Text>
      )}
      {preview.length > 0 ? (
        <View className="gap-1.5 rounded-xl border border-border px-3 py-2.5">
          <View className="flex-row items-center gap-1.5">
            <Icon name={overs.length > 0 ? 'alert-circle-outline' : 'check-circle-outline'} size={14} color={overs.length > 0 ? Palette.rose : Palette.mint} />
            <Text className="text-xs font-semibold text-foreground">Day after this meal</Text>
          </View>
          {preview.map((p) => (
            <Text key={p.id} className={p.line.over ? 'text-xs font-medium text-rose' : 'text-xs text-muted'}>
              {p.label}: {trimNumber(p.value, p.value < 10 ? 1 : 0)} {p.unit} · {p.line.text}
            </Text>
          ))}
        </View>
      ) : null}
      <View className="flex-row items-center gap-2">
        <Chip label={rough ? 'Rough estimate ✓' : 'Mark as rough estimate'} tone="indigo" selected={rough} onPress={() => setRough((r) => !r)} />
      </View>
      <FieldInput label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="How you felt, where you ate…" />
    </Sheet>
  );
}
