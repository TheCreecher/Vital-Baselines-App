import { useState } from 'react';
import { Text, View } from 'react-native';
import { DayBadge } from '@/features/day/components/day-badge';
import { Presets } from 'react-native-pulsar';

import { Chip } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { PillToggle } from '@/components/pill-toggle';
import { pressHaptic } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { NutrientFields } from '@/features/nutrition/components/nutrient-fields';
import { ServingMultiplier } from '@/features/nutrition/components/serving-multiplier';
import { ServingSummary } from '@/features/nutrition/components/serving-summary';
import { SlotChips } from '@/features/nutrition/components/slot-chips';
import { useNutrientForm } from '@/features/nutrition/hooks/use-nutrient-form';
import { useProfileSlots } from '@/features/nutrition/hooks/use-profile-slots';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { PlanInput, PlannedMeal, PlanSourceKind } from '@/features/nutrition/types/nutrition';
import { fromDayKey, slotTimeOn } from '@/features/nutrition/utils/planner';
import { nutrientsOf, perServing, planTotal } from '@/features/nutrition/utils/recipe';
import { confirmDelete } from '@/lib/confirm';
import { dayKey, fmtDate, fmtTime } from '@/lib/dates';

export interface PlanDraft {
  date: string;
  slotID?: string;
  recipeID?: string;
  servings?: number;
}

type PlanItemSheetProps = {
  profileID: string;
  /** An existing item to edit, log, skip or delete. */
  plan: PlannedMeal | null;
  /** A new item, prefilled. */
  draft: PlanDraft | null;
  onClose: () => void;
  onLogged: (name: string) => void;
};

export function PlanItemSheet(props: PlanItemSheetProps) {
  if (!props.plan && !props.draft) return null;
  return <Body {...props} key={props.plan?.id ?? 'new'} />;
}

const SOURCES: readonly PlanSourceKind[] = ['recipe', 'preset', 'manual'];

function Body({ profileID, plan, draft, onClose, onLogged }: PlanItemSheetProps) {
  const recipes = useNutritionStore((s) => s.recipes ?? []).filter((r) => r.profileID === profileID);
  const saved = useNutritionStore((s) => s.saved).filter((s) => s.profileID === profileID);
  const meals = useNutritionStore((s) => s.meals);
  const addPlan = useNutritionStore((s) => s.addPlan);
  const updatePlan = useNutritionStore((s) => s.updatePlan);
  const deletePlan = useNutritionStore((s) => s.deletePlan);
  const logPlan = useNutritionStore((s) => s.logPlan);
  const slots = useProfileSlots(profileID);

  const initialKind: PlanSourceKind = plan?.sourceKind ?? (draft?.recipeID || recipes.length > 0 ? 'recipe' : saved.length > 0 ? 'preset' : 'manual');
  const [kind, setKind] = useState<PlanSourceKind>(initialKind);
  const [recipeID, setRecipeID] = useState(plan?.recipeID ?? draft?.recipeID ?? recipes[0]?.id);
  const [savedID, setSavedID] = useState(plan?.savedID ?? saved[0]?.id);
  const [name, setName] = useState(plan?.sourceKind === 'manual' ? plan.name : '');
  const nf = useNutrientForm(plan?.sourceKind === 'manual' ? plan.nutrients : undefined);
  const [servings, setServings] = useState(plan?.servings ?? draft?.servings ?? 1);
  const [date, setDate] = useState(() => fromDayKey(plan?.date ?? draft?.date ?? dayKey(new Date())));
  const [slotID, setSlotID] = useState(plan?.slotID ?? draft?.slotID ?? slots[0]?.id ?? '');
  const [notes, setNotes] = useState(plan?.notes ?? '');
  const [eatenAt, setEatenAt] = useState(() => slotTimeOn(plan?.date ?? dayKey(new Date()), slots.find((s) => s.id === (plan?.slotID ?? slotID))));

  const recipe = recipes.find((r) => r.id === recipeID);
  const preset = saved.find((s) => s.id === savedID);
  const resolve = (): { name: string; nutrients: PlanInput['nutrients'] } | null => {
    if (kind === 'recipe') return recipe ? { name: recipe.name, nutrients: perServing(recipe) } : null;
    if (kind === 'preset') return preset ? { name: preset.name, nutrients: nutrientsOf(preset) } : null;
    return { name: name.trim() || 'Planned meal', nutrients: nf.build() };
  };
  const picked = resolve();
  // A recipe deleted since the item was planned keeps the item's own copy of the nutrients.
  const shown = picked ?? (plan ? { name: plan.name, nutrients: plan.nutrients } : null);

  if (plan?.status === 'logged') {
    const meal = meals.find((m) => m.id === plan.mealID);
    return (
      <Sheet open onClose={onClose} title={plan.name} subtitle={`Planned for ${fmtDate(fromDayKey(plan.date))}`}>
        <Text className="text-sm text-foreground">{meal ? `Logged as a meal at ${fmtTime(meal.eatenAt)} on ${fmtDate(meal.eatenAt)}. Edit or delete it on Nutrition.` : 'Logged as a meal. That meal has since been deleted.'}</Text>
        <ServingSummary n={planTotal(plan)} />
        <MintButton
          label="Remove from planner"
          icon="trash-can-outline"
          variant="ghost"
          onPress={() =>
            confirmDelete({
              title: 'Remove this plan item?',
              message: 'Only the plan item is removed. The logged meal stays on Nutrition.',
              confirmLabel: 'Remove',
              onConfirm: () => {
                deletePlan(plan.id);
                onClose();
              },
            })
          }
        />
      </Sheet>
    );
  }

  const save = () => {
    if (!shown) return;
    const input: PlanInput = {
      profileID,
      date: dayKey(date),
      slotID,
      name: shown.name,
      sourceKind: kind,
      recipeID: kind === 'recipe' ? recipeID : undefined,
      savedID: kind === 'preset' ? savedID : undefined,
      servings,
      nutrients: shown.nutrients,
      notes: notes.trim() || undefined,
    };
    if (plan) updatePlan(plan.id, input);
    else addPlan(input);
    pressHaptic();
    onClose();
  };

  const logActual = () => {
    if (!plan) return;
    save();
    const id = logPlan(plan.id, eatenAt, slotID);
    if (!id) return;
    Presets.System.notificationSuccess();
    onLogged(shown?.name ?? plan.name);
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={plan ? 'Plan item' : 'Plan a meal'}
      subtitle="Planned items are kept apart from what you record. They never count toward totals or ceilings."
      keyboardRoom={40}
      footer={
        plan ? (
          <View className="flex-row gap-2">
            <MintButton label="Save changes" icon="check" variant="ghost" onPress={save} disabled={!shown || !slotID} className="flex-1" />
            <MintButton label="Log as actual" icon="silverware-fork-knife" variant="indigo" onPress={logActual} disabled={!shown || !slotID} className="flex-1" />
          </View>
        ) : (
          <MintButton label="Add to plan" icon="check" onPress={save} disabled={!shown || !slotID} />
        )
      }>
      {plan ? (
        <View className="gap-3 rounded-xl border border-border px-3 py-3">
          <Text className="text-xs text-muted">Log as actual records this as a real meal on Nutrition, at the time below. From then on it counts like any meal you log.</Text>
          <DateField label="Eaten at" value={eatenAt} onChange={setEatenAt} mode="datetime" maximumDate={new Date()} />
        </View>
      ) : null}
      <PillToggle values={SOURCES} labels={['Recipe', 'Preset', 'Manual']} value={kind} onChange={setKind} fill />
      {kind === 'recipe' ? (
        recipes.length > 0 ? (
          <View className="flex-row flex-wrap gap-2">
            {recipes.map((r) => (
              <Chip key={r.id} label={r.name} tone="mint" selected={recipeID === r.id} onPress={() => setRecipeID(r.id)} />
            ))}
          </View>
        ) : (
          <Text className="text-sm text-muted">No recipes yet. Add one in the Cookbook, or plan a preset or manual item.</Text>
        )
      ) : null}
      {kind === 'preset' ? (
        saved.length > 0 ? (
          <View className="flex-row flex-wrap gap-2">
            {saved.map((s) => (
              <Chip key={s.id} label={s.name} tone="indigo" selected={savedID === s.id} onPress={() => setSavedID(s.id)} />
            ))}
          </View>
        ) : (
          <Text className="text-sm text-muted">No saved meals yet. Save one from a logged meal, or plan a manual item.</Text>
        )
      ) : null}
      {kind === 'manual' ? (
        <View className="gap-3">
          <FieldInput label="Name" value={name} onChangeText={setName} placeholder="e.g. Steak and eggs" />
          <Text className="text-xs text-muted">Values for one serving</Text>
          <NutrientFields nf={nf} />
        </View>
      ) : null}
      <ServingMultiplier serving={{}} value={servings} onChange={setServings} label="Servings" />
      {shown ? <ServingSummary n={planTotal({ nutrients: shown.nutrients, servings })} /> : null}
      <DateField label="Planned for" value={date} onChange={setDate} mode="date" />
      <DayBadge dayKey={dayKey(date)} today={dayKey(new Date())} />
      <View className="gap-2">
        <Text className="text-xs text-muted">Meal slot</Text>
        <SlotChips
          slots={slots}
          value={slotID}
          onChange={(s) => {
            setSlotID(s.id);
            setEatenAt(slotTimeOn(dayKey(date), s));
          }}
        />
      </View>
      <FieldInput label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Prep, swaps…" />
      {plan ? (
        <View className="gap-2">
          <MintButton
            label={plan.status === 'skipped' ? 'Restore to planned' : 'Skip this item'}
            icon={plan.status === 'skipped' ? 'restore' : 'debug-step-over'}
            variant="ghost"
            onPress={() => {
              updatePlan(plan.id, { status: plan.status === 'skipped' ? 'planned' : 'skipped' });
              pressHaptic();
              onClose();
            }}
          />
          <MintButton
            label="Delete plan item"
            icon="trash-can-outline"
            variant="ghost"
            onPress={() =>
              confirmDelete({
                title: 'Delete this plan item?',
                message: `${plan.name} is removed from the planner.`,
                confirmLabel: 'Delete',
                onConfirm: () => {
                  deletePlan(plan.id);
                  onClose();
                },
              })
            }
          />
        </View>
      ) : null}
    </Sheet>
  );
}
