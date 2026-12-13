import { useState } from 'react';
import { Text } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { DEFAULT_TARGETS, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { waterTargetOz } from '@/features/nutrition/utils/drink-day';
import { DEFAULT_WATER_TARGET_OZ } from '@/features/nutrition/utils/drinks';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { parseNumber, trimNumber, unitSpec } from '@/lib/units';

export function DrinkTargetSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <DrinkTargetBody onClose={onClose} />;
}

function DrinkTargetBody({ onClose }: { onClose: () => void }) {
  const profile = useActiveProfile();
  const targets = useNutritionStore((s) => s.targets[profile.id]) ?? DEFAULT_TARGETS;
  const setTargets = useNutritionStore((s) => s.setTargets);
  const spec = unitSpec('fluid', undefined, profile.units);
  const [value, setValue] = useState(trimNumber(spec.toDisplay(waterTargetOz(targets)), spec.digits));
  const typed = parseNumber(value);
  const oz = typed === undefined ? undefined : spec.fromDisplay(typed);
  const valid = oz !== undefined && oz > 0 && oz < 1000;

  const save = () => {
    if (!valid) return;
    setTargets(profile.id, { ...targets, drinks: { waterOz: Math.round(oz * 100) / 100 } });
    Presets.System.notificationSuccess();
    onClose();
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title="Water-based target"
      subtitle="A daily amount of water and water-based drinks to chart progress against. Total fluid from every drink is recorded either way."
      footer={<MintButton label="Save target" icon="check" onPress={save} disabled={!valid} />}>
      <FieldInput label="Daily target" value={value} onChangeText={setValue} unit={spec.label} numeric autoFocus />
      <Text className="text-xs text-muted">
        Starts at {trimNumber(spec.toDisplay(DEFAULT_WATER_TARGET_OZ), spec.digits)} {spec.label}. Set the amount you and your clinician have chosen; this app does not recommend one.
      </Text>
    </Sheet>
  );
}
