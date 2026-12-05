import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { PillToggle } from '@/components/pill-toggle';
import { Sheet } from '@/components/sheet';
import { CalorieCalculator, type MetabolicForm } from '@/features/nutrition/components/calorie-calculator';
import { CustomMacroTable } from '@/features/nutrition/components/custom-macro-table';
import { useMicros } from '@/features/nutrition/hooks/use-micros';
import { DEFAULT_TARGETS, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MetabolicInputs, NutritionPlan, Targets } from '@/features/nutrition/types/nutrition';
import { DEFAULT_METABOLIC, PRESETS, leanMassKg, macroKcal, macrosFor, planFromPreset, presetByID } from '@/features/nutrition/utils/plan';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useSelection } from '@/features/selection/store/selection-store';
import { formatNumber, parseNumber, trimNumber } from '@/lib/units';

const LB = 0.45359237;
const IN = 2.54;

export function TargetsSheet({ open, onClose, profileID, targets }: { open: boolean; onClose: () => void; profileID: string; targets: Targets }) {
  if (!open) return null;
  return <Body onClose={onClose} profileID={profileID} targets={targets} />;
}

function toForm(m: MetabolicInputs, imperial: { w: boolean; h: boolean }): MetabolicForm {
  const w = (kg?: number) => (kg === undefined ? '' : trimNumber(imperial.w ? kg / LB : kg, 1));
  return {
    height: m.heightCm === undefined ? '' : trimNumber(imperial.h ? m.heightCm / IN : m.heightCm, 1),
    weight: w(m.weightKg),
    goalWeight: w(m.goalWeightKg),
    age: m.age === undefined ? '' : String(m.age),
    bodyFat: m.bodyFatPct === undefined ? '' : trimNumber(m.bodyFatPct, 1),
    offset: String(m.offset),
    profile: m.profile,
    activity: m.activity,
    formula: m.formula,
    goal: m.goal,
  };
}

function fromForm(f: MetabolicForm, imperial: { w: boolean; h: boolean }): MetabolicInputs {
  const kg = (s: string) => {
    const v = parseNumber(s);
    if (v === undefined) return undefined;
    return imperial.w ? v * LB : v;
  };
  const h = parseNumber(f.height);
  return {
    heightCm: h === undefined ? undefined : imperial.h ? h * IN : h,
    weightKg: kg(f.weight),
    goalWeightKg: kg(f.goalWeight),
    age: parseNumber(f.age),
    bodyFatPct: parseNumber(f.bodyFat),
    offset: parseNumber(f.offset) ?? 0,
    profile: f.profile,
    activity: f.activity,
    formula: f.formula,
    goal: f.goal,
  };
}

function Body({ onClose, profileID, targets }: { onClose: () => void; profileID: string; targets: Targets }) {
  const setTargets = useNutritionStore((s) => s.setTargets);
  const addCustomMicro = useNutritionStore((s) => s.addCustomMicro);
  const units = useActiveProfile().units;
  const sel = useSelection();
  const micros = useMicros().filter((m) => sel.isOn(`micro:${m.key}`));
  const imperial = { w: units.weight === 'lb', h: units.length === 'in' };
  const [met, setMet] = useState<MetabolicForm>(() => toForm(targets.metabolic ?? DEFAULT_METABOLIC, imperial));
  const [plan, setPlan] = useState<NutritionPlan>(() => targets.plan ?? planFromPreset(presetByID('custom') ?? PRESETS[0]));
  const [calories, setCalories] = useState(trimNumber(targets.calories, 0));
  const [fiber, setFiber] = useState(trimNumber(targets.fiber, 1));
  const [grams, setGrams] = useState({ protein: targets.protein, netCarbs: targets.netCarbs, fat: targets.fat });
  const [micro, setMicro] = useState<Record<string, string>>(() => {
    const f: Record<string, string> = {};
    for (const m of micros) {
      f[m.key] = trimNumber(targets.micros[m.key] ?? DEFAULT_TARGETS.micros[m.key] ?? 0, 2);
      const up = targets.upper?.[m.key];
      f[`${m.key}_up`] = up === undefined ? '' : trimNumber(up, 2);
    }
    return f;
  });
  const [newMicro, setNewMicro] = useState({ label: '', unit: 'mg' });

  const metabolic = fromForm(met, imperial);
  const cal = parseNumber(calories) ?? targets.calories;
  const computed = plan.mode === 'custom' ? undefined : macrosFor(cal, plan, metabolic);
  const macros = computed ?? grams;
  const preset = presetByID(plan.presetID);
  const total = macroKcal(macros);
  const lean = leanMassKg(metabolic);
  const overSoft = preset?.softCap !== undefined && cal > preset.softCap;

  const pickPreset = (id: string) => {
    const p = presetByID(id);
    if (!p) return;
    if (p.mode === 'custom') setGrams(macros);
    if (p.kcalRange && (cal < p.kcalRange[0] || cal > p.kcalRange[1])) setCalories(String(p.kcalRange[1]));
    setPlan(planFromPreset(p, plan));
  };
  const num = (key: keyof NutritionPlan) => (v: string) => {
    const n = parseNumber(v);
    if (n === undefined) return;
    setPlan({ ...plan, [key]: n });
  };

  const save = () => {
    const nextMicros: Record<string, number> = { ...targets.micros };
    const upper: Record<string, number> = { ...(targets.upper ?? {}) };
    for (const m of micros) {
      nextMicros[m.key] = parseNumber(micro[m.key]) ?? targets.micros[m.key] ?? 0;
      const up = parseNumber(micro[`${m.key}_up`]);
      if (up === undefined) delete upper[m.key];
      if (up !== undefined) upper[m.key] = up;
    }
    if (computed?.satFatMax !== undefined) upper.sat_fat = computed.satFatMax;
    if (computed?.addedSugarMax !== undefined) upper.added_sugar = computed.addedSugarMax;
    setTargets(profileID, {
      calories: cal,
      protein: macros.protein,
      netCarbs: macros.netCarbs,
      fat: macros.fat,
      fiber: parseNumber(fiber) ?? targets.fiber,
      micros: nextMicros,
      upper,
      plan,
      metabolic,
    });
    onClose();
  };

  const addMicro = () => {
    const label = newMicro.label.trim();
    if (!label) return;
    const key = addCustomMicro(profileID, label, newMicro.unit.trim() || 'mg');
    setMicro((f) => ({ ...f, [key]: '0', [`${key}_up`]: '' }));
    setNewMicro({ label: '', unit: 'mg' });
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title="Daily targets"
      subtitle="Templates and arithmetic only, not advice. Net carbs = max(0, carbs − fiber)."
      footer={<MintButton label="Save targets" icon="check" onPress={save} />}>
      <CalorieCalculator
        form={met}
        metabolic={metabolic}
        units={units}
        onChange={(patch) => setMet((m) => ({ ...m, ...patch }))}
        onUseEstimate={(kcal) => setCalories(String(kcal))}
      />
      <View className="flex-row flex-wrap gap-y-3">
        <View className="w-1/2 pr-2">
          <FieldInput label="Calorie target" unit="kcal" numeric value={calories} onChangeText={setCalories} />
        </View>
        <View className="w-1/2 pr-2">
          <FieldInput label="Fiber" unit="g" numeric value={fiber} onChangeText={setFiber} />
        </View>
      </View>

      <Text className="text-sm font-semibold text-foreground">Lifestyle preset</Text>
      <View className="flex-row flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Chip key={p.id} label={p.name} selected={plan.presetID === p.id} onPress={() => pickPreset(p.id)} />
        ))}
      </View>
      {preset ? <Text className="text-xs text-lavender">{preset.note}</Text> : null}
      {overSoft ? <Text className="text-xs text-muted">Above this template's {formatNumber(preset?.softCap ?? 0)} kcal soft cap note.</Text> : null}
      {preset?.foodNotes ? (
        <View className="gap-1 rounded-xl bg-inset p-3">
          <Text className="text-xs font-semibold text-foreground">Optional whole-food notes</Text>
          {preset.foodNotes.map((n) => (
            <Text key={n} className="text-xs text-muted">• {n}</Text>
          ))}
        </View>
      ) : null}

      {plan.mode === 'carbCap' ? (
        <View className="flex-row flex-wrap gap-y-3">
          <View className="w-1/3 pr-2">
            <FieldInput label="Net-carb cap" unit="g" numeric value={trimNumber(plan.carbCap, 0)} onChangeText={num('carbCap')} />
          </View>
          <View className="w-1/3 pr-2">
            <FieldInput label="Protein" unit="%" numeric value={trimNumber(plan.proteinPct, 0)} onChangeText={num('proteinPct')} />
          </View>
          <View className="w-1/3 pr-2">
            <FieldInput label="Fat" unit="%" numeric value={trimNumber(plan.fatPct, 0)} onChangeText={num('fatPct')} />
          </View>
          <Text className="text-xs text-muted">Carb kcal = cap × 4. The calories left are split between protein and fat by these percents.</Text>
        </View>
      ) : null}

      {plan.mode === 'weight' ? (
        <View className="gap-3">
          <Text className="text-xs text-muted">Weight basis</Text>
          <PillToggle
            values={lean !== undefined ? (['current', 'goal', 'lean'] as const) : (['current', 'goal'] as const)}
            labels={lean !== undefined ? ['Current', 'Goal', 'Lean mass'] : ['Current', 'Goal']}
            value={plan.basis === 'lean' && lean === undefined ? 'current' : plan.basis}
            onChange={(basis) => setPlan({ ...plan, basis })}
            size="md"
            fill
          />
          {lean === undefined ? <Text className="text-xs text-muted">Lean mass appears once body fat % is entered above.</Text> : null}
          <View className="flex-row flex-wrap gap-y-3">
            <View className="w-1/2 pr-2">
              <FieldInput label="Protein" unit="g/kg" numeric value={trimNumber(plan.proteinPerKg, 2)} onChangeText={num('proteinPerKg')} hint="Template range 1.2–1.6" />
            </View>
            <View className="w-1/2 pr-2">
              <FieldInput label="Fat" unit="% kcal" numeric value={trimNumber(plan.fatPct, 0)} onChangeText={num('fatPct')} hint="Template range 20–35%" />
            </View>
          </View>
          <View className="flex-row flex-wrap gap-2">
            <Chip label="Saturated fat under 10%" selected={plan.satFatCap} onPress={() => setPlan({ ...plan, satFatCap: !plan.satFatCap })} />
            <Chip label="Added sugars under 10%" selected={plan.addedSugarCap} onPress={() => setPlan({ ...plan, addedSugarCap: !plan.addedSugarCap })} />
          </View>
          {computed === undefined ? <Text className="text-xs text-muted">Enter a weight in the calorie estimate above to anchor protein.</Text> : null}
          {computed?.satFatMax !== undefined ? <Text className="text-xs text-muted">Saturated fat upper bound: {computed.satFatMax} g</Text> : null}
          {computed?.addedSugarMax !== undefined ? <Text className="text-xs text-muted">Added sugars upper bound: {computed.addedSugarMax} g</Text> : null}
        </View>
      ) : null}

      {plan.mode === 'split' ? (
        <View className="flex-row flex-wrap gap-y-3">
          <View className="w-1/3 pr-2">
            <FieldInput label="Protein" unit="%" numeric value={trimNumber(plan.proteinPct, 0)} onChangeText={num('proteinPct')} />
          </View>
          <View className="w-1/3 pr-2">
            <FieldInput label="Carbs" unit="%" numeric value={trimNumber(plan.carbPct, 0)} onChangeText={num('carbPct')} />
          </View>
          <View className="w-1/3 pr-2">
            <FieldInput label="Fat" unit="%" numeric value={trimNumber(plan.fatPct, 0)} onChangeText={num('fatPct')} />
          </View>
          {plan.proteinPct + plan.carbPct + plan.fatPct !== 100 ? (
            <Text className="text-xs text-muted">These add to {plan.proteinPct + plan.carbPct + plan.fatPct}%.</Text>
          ) : null}
        </View>
      ) : null}

      {plan.mode === 'custom' ? (
        <CustomMacroTable calories={cal} grams={grams} onChange={setGrams} />
      ) : (
        <View className="gap-2 rounded-2xl bg-inset p-3">
          <Text className="text-xs font-semibold text-foreground">Resulting daily grams</Text>
          {computed ? (
            <View className="flex-row gap-2">
              <Gram label="Protein" g={computed.protein} kcal={computed.protein * 4} cal={cal} />
              <Gram label="Net carbs" g={computed.netCarbs} kcal={computed.netCarbs * 4} cal={cal} />
              <Gram label="Fat" g={computed.fat} kcal={computed.fat * 9} cal={cal} />
            </View>
          ) : (
            <Text className="text-xs text-muted">Waiting on the inputs above.</Text>
          )}
          <Text className="text-xs text-muted">Total macro kcal: {formatNumber(total)} of {formatNumber(cal)}</Text>
          <MintButton label="Fine-tune by hand" variant="ghost" icon="pencil-outline" onPress={() => pickPreset('custom')} />
        </View>
      )}

      <Text className="text-sm font-semibold text-foreground">Micronutrients</Text>
      <Text className="text-xs text-muted">Target and an optional upper bound. Leave the bound blank for none.</Text>
      {micros.length === 0 ? <Text className="text-xs text-muted">No micronutrients are tracked. Add them from Settings › Choose tracked metrics.</Text> : null}
      {micros.map((m) => (
        <View key={m.key} className="flex-row gap-2">
          <FieldInput className="flex-1" label={m.label} unit={m.unit} numeric value={micro[m.key] ?? ''} onChangeText={(v) => setMicro((f) => ({ ...f, [m.key]: v }))} hint={m.hint} />
          <FieldInput
            className="flex-1"
            label="Upper bound"
            unit={m.unit}
            numeric
            value={micro[`${m.key}_up`] ?? ''}
            onChangeText={(v) => setMicro((f) => ({ ...f, [`${m.key}_up`]: v }))}
          />
        </View>
      ))}
      <View className="flex-row items-end gap-2">
        <FieldInput className="flex-1" label="+ Add custom micronutrient" placeholder="e.g. Selenium" value={newMicro.label} onChangeText={(label) => setNewMicro((n) => ({ ...n, label }))} />
        <FieldInput className="w-20" label="Unit" placeholder="mg" value={newMicro.unit} onChangeText={(unit) => setNewMicro((n) => ({ ...n, unit }))} />
      </View>
      <MintButton label="Add micronutrient" variant="ghost" icon="plus" disabled={!newMicro.label.trim()} onPress={addMicro} />
      <MintButton
        label="Reset to defaults"
        variant="ghost"
        icon="restore"
        onPress={() => {
          setTargets(profileID, DEFAULT_TARGETS);
          onClose();
        }}
      />
    </Sheet>
  );
}

function Gram({ label, g, kcal, cal }: { label: string; g: number; kcal: number; cal: number }) {
  return (
    <View className="flex-1 gap-0.5 rounded-xl bg-field p-2.5">
      <Text className="text-xs text-muted">{label}</Text>
      <Text className="text-base font-semibold text-foreground">{g} g</Text>
      <Text className="text-xs text-muted">
        {formatNumber(kcal)} kcal · {formatNumber((kcal / Math.max(1, cal)) * 100)}%
      </Text>
    </View>
  );
}
