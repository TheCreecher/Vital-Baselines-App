import { useState } from 'react';
import { Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { PillToggle } from '@/components/pill-toggle';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { useActiveProfile, useProfileStore } from '@/features/profile/store/profile-store';
import type { Sex } from '@/features/profile/types/profile';
import { confirmDelete } from '@/lib/confirm';
import { cn } from '@/lib/cn';

const SEX_LABEL: Record<Sex, string> = { male: 'Male', female: 'Female', custom: 'Custom' };

export function ProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profiles = useProfileStore((s) => s.profiles);
  const setActive = useProfileStore((s) => s.setActive);
  const addProfile = useProfileStore((s) => s.addProfile);
  const updateProfile = useProfileStore((s) => s.updateProfile);
  const deleteProfile = useProfileStore((s) => s.deleteProfile);
  const setUnit = useProfileStore((s) => s.setUnit);
  const active = useActiveProfile();
  const [name, setName] = useState('');
  const [sex, setSex] = useState<Sex>('male');

  const add = () => {
    if (!name.trim()) return;
    addProfile(name.trim(), sex);
    setName('');
  };

  return (
    <Sheet open={open} onClose={onClose} title="Profiles & units" subtitle="Each profile keeps its own log, labs and units.">
      <View className="gap-2">
        {profiles.map((p) => {
          const on = p.id === active.id;
          return (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setActive(p.id)}
              onLongPress={() =>
                profiles.length > 1
                  ? confirmDelete({
                      title: `Delete ${p.name}?`,
                      message: 'The profile is removed from this device. Its log entries stay in backups you already exported.',
                      onConfirm: () => deleteProfile(p.id),
                    })
                  : undefined
              }
              className={cn('flex-row items-center gap-3 rounded-xl border px-3 py-2.5', on ? 'border-indigo bg-inset' : 'border-border bg-background')}>
              <Icon name={on ? 'account-check' : 'account-outline'} size={18} color={on ? Palette.mint : Palette.muted} />
              <View className="flex-1">
                <Text className="text-sm font-medium text-foreground">{p.name}</Text>
                <Text className="text-xs text-muted">{SEX_LABEL[p.sex]} profile</Text>
              </View>
              {on ? <Text className="text-xs text-mint">Active</Text> : null}
            </Pressable>
          );
        })}
        <Text className="text-xs text-muted">Long-press a profile to delete it.</Text>
      </View>

      <View className="gap-2">
        <Text className="text-sm font-semibold text-foreground">Active profile type</Text>
        <PillToggle
          values={['male', 'female', 'custom'] as const}
          labels={['Male', 'Female', 'Custom']}
          value={active.sex}
          onChange={(v) => updateProfile(active.id, { sex: v })}
          size="md"
          fill
        />
      </View>

      <View className="gap-3">
        <Text className="text-sm font-semibold text-foreground">Units for {active.name}</Text>
        <UnitRow label="Weight">
          <PillToggle values={['lb', 'kg'] as const} value={active.units.weight} onChange={(v) => setUnit('weight', v)} />
        </UnitRow>
        <UnitRow label="Length">
          <PillToggle values={['in', 'cm'] as const} value={active.units.length} onChange={(v) => setUnit('length', v)} />
        </UnitRow>
        <UnitRow label="Fluids">
          <PillToggle values={['oz', 'ml', 'l'] as const} labels={['oz', 'mL', 'L']} value={active.units.fluid} onChange={(v) => setUnit('fluid', v)} />
        </UnitRow>
        <UnitRow label="Glucose & lipids">
          <PillToggle values={['mgdl', 'mmol'] as const} labels={['mg/dL', 'mmol/L']} value={active.units.glucose} onChange={(v) => setUnit('glucose', v)} />
        </UnitRow>
      </View>

      <View className="gap-2">
        <Text className="text-sm font-semibold text-foreground">Add a profile</Text>
        <FieldInput value={name} onChangeText={setName} placeholder="Name" />
        <PillToggle values={['male', 'female', 'custom'] as const} labels={['Male', 'Female', 'Custom']} value={sex} onChange={setSex} size="md" fill />
        <MintButton label="Add profile" icon="account-plus" onPress={add} disabled={!name.trim()} variant="indigo" />
      </View>
    </Sheet>
  );
}

function UnitRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Text className="text-sm text-muted">{label}</Text>
      {children}
    </View>
  );
}
