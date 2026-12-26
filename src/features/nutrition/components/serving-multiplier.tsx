import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import type { ServingParse } from '@/features/nutrition/types/parse';
import { parseNumber, trimNumber } from '@/lib/units';

type ServingMultiplierProps = {
  serving: ServingParse;
  value: number;
  onChange: (m: number) => void;
  label?: string;
};

const PRESETS = [0.5, 1, 1.5, 2];

/** Servings eaten. Every value on the review sheet scales with it; the 1x values are kept on the meal. */
export function ServingMultiplier({ serving, value, onChange, label = 'Servings eaten' }: ServingMultiplierProps) {
  const [custom, setCustom] = useState(PRESETS.includes(value) ? '' : String(value));
  const [showCustom, setShowCustom] = useState(!PRESETS.includes(value));
  const size = [serving.label, serving.grams ? `${trimNumber(serving.grams, 1)} g` : null, serving.ml ? `${trimNumber(serving.ml, 1)} ml` : null]
    .filter((x) => !!x)
    .filter((x, i, all) => all.indexOf(x) === i);

  return (
    <View className="gap-2">
      <Text className="text-xs text-muted">{label}</Text>
      {size.length > 0 || serving.perContainer ? (
        <Text className="text-xs text-dim">
          {size.length > 0 ? `Serving size: ${size.join(' · ')}` : ''}
          {size.length > 0 && serving.perContainer ? ' · ' : ''}
          {serving.perContainer ? `${trimNumber(serving.perContainer, 1)} per container` : ''}
        </Text>
      ) : null}
      <View className="flex-row flex-wrap items-center gap-2">
        {PRESETS.map((p) => (
          <Chip
            key={p}
            label={`${p}×`}
            selected={!showCustom && value === p}
            onPress={() => {
              setShowCustom(false);
              onChange(p);
            }}
          />
        ))}
        {serving.perContainer && !PRESETS.includes(serving.perContainer) ? (
          <Chip
            label={`Whole container (${trimNumber(serving.perContainer, 1)}×)`}
            selected={!showCustom && value === serving.perContainer}
            onPress={() => {
              setShowCustom(false);
              onChange(serving.perContainer ?? 1);
            }}
          />
        ) : null}
        <Chip label="Custom" selected={showCustom} onPress={() => setShowCustom(true)} />
      </View>
      {showCustom ? (
        <FieldInput
          className="w-32"
          value={custom}
          autoFocus
          onChangeText={(t) => {
            setCustom(t);
            const n = parseNumber(t);
            if (n !== undefined && n > 0) onChange(n);
          }}
          numeric
          unit="×"
          placeholder="1.25"
        />
      ) : null}
    </View>
  );
}
