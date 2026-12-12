import { useState } from 'react';
import { Switch, Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { PillToggle } from '@/components/pill-toggle';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { NetCarbRule, SugarAlcoholMode } from '@/features/nutrition/types/nutrition';
import { DEFAULT_NET_CARB_RULE, describeRule } from '@/features/nutrition/utils/net-carbs';
import { parseNumber, trimNumber } from '@/lib/units';

type NetCarbSheetProps = { open: boolean; onClose: () => void; onAliases?: () => void };

export function NetCarbSheet(props: NetCarbSheetProps) {
  if (!props.open) return null;
  return <NetCarbBody {...props} />;
}

const pct = (v: number) => trimNumber(v * 100, 0);

function NetCarbBody({ open, onClose, onAliases }: NetCarbSheetProps) {
  const current = useNutritionStore((s) => s.netCarbRule) ?? DEFAULT_NET_CARB_RULE;
  const setRule = useNutritionStore((s) => s.setNetCarbRule);
  const [fiber, setFiber] = useState(current.subtractFiber);
  const [mode, setMode] = useState<SugarAlcoholMode>(current.sugarAlcohols);
  const [ery, setEry] = useState(pct(current.rates.erythritol));
  const [allu, setAllu] = useState(pct(current.rates.allulose));
  const [other, setOther] = useState(pct(current.rates.other));

  const rate = (s: string, fallback: number) => {
    const v = parseNumber(s);
    if (v === undefined) return fallback;
    return Math.max(0, Math.min(100, v)) / 100;
  };
  const draft: NetCarbRule = {
    subtractFiber: fiber,
    sugarAlcohols: mode,
    rates: {
      erythritol: rate(ery, DEFAULT_NET_CARB_RULE.rates.erythritol),
      allulose: rate(allu, DEFAULT_NET_CARB_RULE.rates.allulose),
      other: rate(other, DEFAULT_NET_CARB_RULE.rates.other),
    },
  };
  const resetDefaults = () => {
    const d = DEFAULT_NET_CARB_RULE;
    setFiber(d.subtractFiber);
    setMode(d.sugarAlcohols);
    setEry(pct(d.rates.erythritol));
    setAllu(pct(d.rates.allulose));
    setOther(pct(d.rates.other));
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Net-carb rule"
      subtitle="One rule for Nutrition, Dashboard, Charts and Reports. Stored meals are not changed."
      footer={
        <View className="gap-2">
          <MintButton
            label="Save rule"
            icon="check"
            onPress={() => {
              setRule(draft);
              onClose();
            }}
          />
          <MintButton label="Reset to defaults" icon="restore" variant="ghost" onPress={resetDefaults} />
          {onAliases ? <MintButton label="Remembered paste aliases" icon="tag-text-outline" variant="ghost" onPress={onAliases} /> : null}
        </View>
      }>
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <Text className="text-sm text-foreground">Subtract fiber</Text>
          <Text className="text-xs text-muted">Uses total fiber, or soluble + insoluble when no total is entered.</Text>
        </View>
        <Switch accessibilityLabel="Subtract fiber" value={fiber} onValueChange={setFiber} trackColor={{ true: Palette.mint, false: Palette.inset }} thumbColor={Palette.white} />
      </View>
      <View className="gap-2">
        <Text className="text-sm text-foreground">Sugar alcohols</Text>
        <PillToggle values={['none', 'all', 'byType'] as const} labels={["Don't subtract", 'Subtract all', 'By type']} value={mode} onChange={setMode} fill />
      </View>
      {mode === 'byType' ? (
        <View className="gap-3">
          <View className="flex-row gap-2">
            <FieldInput className="flex-1" label="Erythritol" value={ery} onChangeText={setEry} numeric unit="%" />
            <FieldInput className="flex-1" label="Allulose" value={allu} onChangeText={setAllu} numeric unit="%" />
            <FieldInput className="flex-1" label="Other polyols" value={other} onChangeText={setOther} numeric unit="%" />
          </View>
          <Text className="text-xs text-muted">
            The share of each sugar alcohol subtracted from total carbs. A sugar-alcohol total with no type entered (including meals logged before this setting) counts at the Other rate.
          </Text>
        </View>
      ) : null}
      <View className="gap-0.5 rounded-xl bg-inset px-3 py-2.5">
        <Text className="text-xs font-semibold text-foreground">Net carbs =</Text>
        <Text className="text-xs text-muted">{describeRule(draft)}</Text>
      </View>
    </Sheet>
  );
}
