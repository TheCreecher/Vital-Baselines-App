import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { PillToggle } from '@/components/pill-toggle';
import type { DrinkDraft, DrinkKind, VolumeUnit } from '@/features/nutrition/types/nutrition';
import { DRINK_KINDS, fromOz, kindDef, toOz } from '@/features/nutrition/utils/drinks';
import { trimNumber } from '@/lib/units';

type DrinkFieldsProps = {
  draft: DrinkDraft;
  onChange: (patch: Partial<DrinkDraft>) => void;
  /** Servings drunk; the volume field is one serving. */
  multiplier?: number;
  /** Hide the type chips (a compact review card shows them collapsed). */
  compact?: boolean;
};

const UNIT_LABELS = ['fl oz', 'mL'] as const;
const UNITS: readonly VolumeUnit[] = ['oz', 'ml'];

/** Volume with a fl oz / mL switch, the drink type, whether it counts as water-based, and ABV. */
export function DrinkFields({ draft, onChange, multiplier = 1, compact }: DrinkFieldsProps) {
  const [picking, setPicking] = useState(!compact);
  const unitLabel = draft.unit === 'ml' ? 'mL' : 'fl oz';
  const perOz = toOz(draft.volume, draft.unit);
  const totalOz = perOz === undefined ? undefined : perOz * multiplier;

  const switchUnit = (unit: VolumeUnit) => {
    if (unit === draft.unit) return;
    onChange({ unit, volume: fromOz(toOz(draft.volume, draft.unit), unit) });
  };
  const pickKind = (kind: DrinkKind) => {
    onChange({ kind, waterBased: kindDef(kind).waterBased });
    if (compact) setPicking(false);
  };

  return (
    <View className="gap-3">
      <View className="flex-row items-end gap-2">
        <FieldInput label={multiplier === 1 ? 'Volume' : 'Volume per serving'} value={draft.volume} onChangeText={(volume) => onChange({ volume })} numeric unit={unitLabel} className="flex-1" />
        <View className="pb-2">
          <PillToggle values={UNITS} labels={UNIT_LABELS} value={draft.unit} onChange={switchUnit} />
        </View>
      </View>
      {totalOz !== undefined && multiplier !== 1 ? (
        <Text className="text-xs text-muted">
          × {trimNumber(multiplier, 2)} = {trimNumber(totalOz, 1)} fl oz ({Math.round(totalOz * 29.5735)} mL)
        </Text>
      ) : null}
      {picking ? (
        <View className="gap-2">
          <Text className="text-xs text-muted">Drink type</Text>
          <View className="flex-row flex-wrap gap-2">
            {DRINK_KINDS.map((k) => (
              <Chip key={k.id} label={k.label} selected={draft.kind === k.id} onPress={() => pickKind(k.id)} />
            ))}
          </View>
        </View>
      ) : null}
      <View className="flex-row flex-wrap items-center gap-2">
        <Chip label={draft.waterBased ? 'Counts as water-based' : 'Total fluid only'} tone="mint" selected={draft.waterBased} onPress={() => onChange({ waterBased: !draft.waterBased })} />
        {compact ? <Chip label={picking ? 'Done' : `Type: ${kindDef(draft.kind).label}`} tone="indigo" selected={picking} onPress={() => setPicking(!picking)} /> : null}
      </View>
      {draft.kind === 'alcohol' || draft.kind === 'mixer' || draft.abv !== '' ? (
        <FieldInput label="ABV (optional)" value={draft.abv} onChangeText={(abv) => onChange({ abv })} numeric unit="%" hint="Alcohol grams are estimated from volume and ABV when the label gives none." />
      ) : null}
    </View>
  );
}
