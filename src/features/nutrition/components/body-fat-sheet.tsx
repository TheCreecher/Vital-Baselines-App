import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { PillToggle } from '@/components/pill-toggle';
import { Pressable } from '@/components/pressable';
import { latestEntryWith, useLogStore } from '@/features/log/store/log-store';
import type { BodyProfile, MetabolicForm } from '@/features/nutrition/types/nutrition';
import { deurenberg, navy, type BodyFatSex } from '@/features/nutrition/utils/body-fat-estimate';
import { IN_CM, LB_KG, imperialOf } from '@/features/nutrition/utils/metabolic-form';
import type { Units } from '@/features/profile/types/profile';
import { fmtShort } from '@/lib/dates';
import { parseNumber, trimNumber } from '@/lib/units';

interface Props {
  open: boolean;
  form: Pick<MetabolicForm, 'height' | 'weight' | 'age'>;
  profile: BodyProfile;
  units: Units;
  profileID: string;
  onUse: (pct: number) => void;
  onClose: () => void;
}

type Method = 'navy' | 'bmi';

interface Prefill {
  value: string;
  from?: string;
}

/**
 * A rough body-fat estimate, opened inline under the Body fat field (it sits inside other sheets, and a second
 * modal over a sheet is unreliable). Nothing is written to the form until "Use this".
 */
export function BodyFatSheet(props: Props) {
  if (!props.open) return null;
  return <Body {...props} />;
}

function Body({ form, profile, units, profileID, onUse, onClose }: Props) {
  const entries = useLogStore((s) => s.entries);
  const imperial = imperialOf(units);
  const lenUnit = imperial.h ? 'in' : 'cm';

  // Log lengths are stored in inches; show them in the profile's length unit.
  const logged = (...keys: string[]): Prefill => {
    for (const key of keys) {
      const e = latestEntryWith(entries, profileID, key);
      const v = e ? Number(e.values[key]) : NaN;
      if (!e || !Number.isFinite(v) || v <= 0) continue;
      return { value: trimNumber(imperial.h ? v : v * IN_CM, 1), from: fmtShort(e.measuredAt) };
    }
    return { value: '' };
  };

  const [method, setMethod] = useState<Method>('navy');
  const [sex, setSex] = useState<BodyFatSex | undefined>(profile === 'custom' ? undefined : profile);
  const [height, setHeight] = useState(form.height);
  const [weight, setWeight] = useState(form.weight);
  const [age, setAge] = useState(form.age);
  const [waist] = useState(() => logged('vitals_waist', 'natural_waist'));
  const [neck] = useState(() => logged('lower_neck'));
  const [hip] = useState(() => logged('full_hip'));
  const [waistText, setWaistText] = useState(waist.value);
  const [neckText, setNeckText] = useState(neck.value);
  const [hipText, setHipText] = useState(hip.value);

  const toIn = (s: string) => {
    const v = parseNumber(s);
    if (v === undefined) return undefined;
    return imperial.h ? v : v / IN_CM;
  };
  const toCm = (s: string) => {
    const v = parseNumber(s);
    if (v === undefined) return undefined;
    return imperial.h ? v * IN_CM : v;
  };
  const kg = () => {
    const v = parseNumber(weight);
    if (v === undefined) return undefined;
    return imperial.w ? v * LB_KG : v;
  };

  const result = !sex
    ? { problem: 'Choose which formula basis to use.' }
    : method === 'navy'
      ? navy(toIn(height), toIn(waistText), toIn(neckText), toIn(hipText), sex)
      : deurenberg(toCm(height), kg(), parseNumber(age), sex);

  const fromNote = (p: Prefill, text: string) => (p.from && text === p.value ? `From Log, ${p.from}` : undefined);

  return (
    <View className="gap-3 rounded-xl border border-border bg-field p-3">
      <View className="flex-row items-center gap-2">
        <Text className="flex-1 text-sm font-semibold text-foreground">Estimate body fat (rough)</Text>
        <Pressable accessibilityRole="button" onPress={onClose} className="px-1 py-0.5">
          <Text className="text-xs font-semibold text-lavender">Close</Text>
        </Pressable>
      </View>
      <PillToggle values={['navy', 'bmi'] as const} labels={['Tape (U.S. Navy)', 'BMI (Deurenberg)']} value={method} onChange={setMethod} size="md" fill />
      {profile === 'custom' ? (
        <View className="gap-2">
          <Text className="text-xs text-muted">Your profile type is Custom. These formulas were fitted separately for male and female bodies; pick the basis to use.</Text>
          <View className="flex-row gap-2">
            <Chip label="Male basis" selected={sex === 'male'} onPress={() => setSex('male')} />
            <Chip label="Female basis" selected={sex === 'female'} onPress={() => setSex('female')} />
          </View>
        </View>
      ) : null}
      <View className="flex-row flex-wrap gap-y-3">
        <View className="w-1/2 pr-2">
          <FieldInput label="Height" unit={lenUnit} numeric value={height} onChangeText={setHeight} />
        </View>
        {method === 'bmi' ? (
          <>
            <View className="w-1/2 pr-2">
              <FieldInput label="Weight" unit={units.weight} numeric value={weight} onChangeText={setWeight} />
            </View>
            <View className="w-1/2 pr-2">
              <FieldInput label="Age" unit="yr" numeric value={age} onChangeText={setAge} />
            </View>
          </>
        ) : (
          <>
            <View className="w-1/2 pr-2">
              <FieldInput label="Waist" unit={lenUnit} numeric value={waistText} onChangeText={setWaistText} hint={fromNote(waist, waistText)} />
            </View>
            <View className="w-1/2 pr-2">
              <FieldInput label="Neck" unit={lenUnit} numeric value={neckText} onChangeText={setNeckText} hint={fromNote(neck, neckText)} />
            </View>
            {sex === 'female' ? (
              <View className="w-1/2 pr-2">
                <FieldInput label="Hip" unit={lenUnit} numeric value={hipText} onChangeText={setHipText} hint={fromNote(hip, hipText)} />
              </View>
            ) : null}
          </>
        )}
      </View>
      {result.pct !== undefined ? (
        <View className="gap-0.5 rounded-xl bg-inset p-3">
          <Text className="text-base font-semibold text-foreground">About {trimNumber(result.pct, 1)}%</Text>
          <Text className="text-xs text-muted">Rough estimate, not a measurement. Formulas like this can be off by several points either way.</Text>
        </View>
      ) : (
        <Text className="text-xs text-muted">{result.problem}</Text>
      )}
      <MintButton
        label="Use this"
        icon="check"
        variant="ghost"
        disabled={result.pct === undefined}
        onPress={() => {
          if (result.pct === undefined) return;
          onUse(result.pct);
          onClose();
        }}
      />
    </View>
  );
}
