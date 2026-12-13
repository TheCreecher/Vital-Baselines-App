import { useState } from 'react';
import { Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { CORE_PRIMARY } from '@/features/nutrition/utils/metric-catalog';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import { defaultKeys } from '@/features/selection/utils/pick-catalog';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { PillToggle } from '@/components/pill-toggle';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { useActiveProfile, useProfileStore } from '@/features/profile/store/profile-store';
import { DeleteProfilePanel } from '@/features/profile/components/delete-profile-panel';
import type { Sex } from '@/features/profile/types/profile';
import { wipeProfile } from '@/features/profile/utils/wipe-profile';
import { DEFAULT_DELETE_PHRASE, useSettingsStore, useUIStore } from '@/features/settings/store/settings-store';
import { confirmDelete } from '@/lib/confirm';
import { cn } from '@/lib/cn';

const SEX_LABEL: Record<Sex, string> = { male: 'Male', female: 'Female', custom: 'Custom' };

export function ProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profiles = useProfileStore((s) => s.profiles);
  const setActive = useProfileStore((s) => s.setActive);
  const addProfile = useProfileStore((s) => s.addProfile);
  const updateProfile = useProfileStore((s) => s.updateProfile);
  const setUnit = useProfileStore((s) => s.setUnit);
  const active = useActiveProfile();
  const [name, setName] = useState('');
  const [sex, setSex] = useState<Sex>('male');

  const phrase = useSettingsStore((s) => s.deletePhrase);
  const setDeletePhrase = useSettingsStore((s) => s.setDeletePhrase);
  const [phraseDraft, setPhraseDraft] = useState(phrase);
  const [pendingID, setPendingID] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const openDailyForm = useUIStore((u) => u.openDailyForm);
  const pending = profiles.find((p) => p.id === pendingID);

  const startDelete = (id: string) => {
    setPendingID(id);
    setTyped('');
  };
  const cancelDelete = () => {
    setPendingID(null);
    setTyped('');
  };
  const savePhrase = () => {
    pressHaptic();
    setDeletePhrase(phraseDraft);
    setPhraseDraft(phraseDraft.trim());
  };

  const add = () => {
    if (!name.trim()) return;
    const id = addProfile(name.trim(), sex);
    // Same starting picks as setup: the chosen purposes' core metrics, with the 6 core nutrition metrics plus Calories as Primary.
    useSelectionStore.getState().setKeys(id, [...defaultKeys(useSettingsStore.getState().purposes), ...CORE_PRIMARY]);
    setName('');
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Profiles & units"
      subtitle="Each profile keeps its own log, labs and units."
      // Buttons sit under the phrase fields (Delete and Cancel, or Save phrase); keep them above the keyboard.
      keyboardRoom={pending ? 150 : 72}>
      <View className="gap-2">
        {profiles.map((p) => {
          const on = p.id === active.id;
          return (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setActive(p.id)}
              onLongPress={() => (profiles.length > 1 ? startDelete(p.id) : undefined)}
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
        <Text className="text-xs text-muted">{profiles.length > 1 ? 'Long-press a profile to delete it.' : 'The only profile cannot be deleted. Add another first.'}</Text>
        {pending ? (
          <DeleteProfilePanel
            name={pending.name}
            phrase={phrase}
            typed={typed}
            onType={setTyped}
            onCancel={cancelDelete}
            onDelete={() =>
              confirmDelete({
                title: `Permanently delete ${pending.name}?`,
                message: `This permanently removes ${pending.name} and all of its data from every part of the app on this device: log entries, nutrition, labs, vision, medications, conditions, journal, dose marks, wearable days, chart notes and metric choices. It cannot be undone. Backups you already exported are not touched.`,
                confirmLabel: 'Delete everything',
                onConfirm: () => {
                  wipeProfile(pending.id);
                  cancelDelete();
                },
              })
            }
          />
        ) : null}
      </View>

      <View className="gap-2">
        <Text className="text-sm font-semibold text-foreground">Delete confirmation phrase</Text>
        <FieldInput value={phraseDraft} onChangeText={setPhraseDraft} placeholder={DEFAULT_DELETE_PHRASE} hint="Typed before a profile can be deleted. Letter case and outer spaces are ignored." />
        <MintButton label="Save phrase" icon="content-save-outline" onPress={savePhrase} disabled={phraseDraft.trim() === '' || phraseDraft.trim() === phrase} variant="ghost" />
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
        <Text className="text-sm font-semibold text-foreground">Daily form for {active.name}</Text>
        <Text className="text-xs text-muted">Choose the fields in the Daily Quick Log.</Text>
        <MintButton
          label="Edit daily form"
          icon="tune-variant"
          variant="ghost"
          onPress={() => {
            onClose();
            openDailyForm();
          }}
        />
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
