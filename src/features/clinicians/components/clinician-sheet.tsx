import { useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Chip } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { PillToggle } from '@/components/pill-toggle';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { SPECIALIZATIONS, useCliniciansStore } from '@/features/clinicians/store/clinicians-store';
import type { Clinician, VisitMode } from '@/features/clinicians/types/clinicians';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { confirmDelete } from '@/lib/confirm';

type Target = Clinician | 'new' | null;

/** Add or edit one clinician in the Clinician Book. */
export function ClinicianSheet({ target, onClose }: { target: Target; onClose: () => void }) {
  if (target === null) return null;
  return <ClinicianForm key={target === 'new' ? 'new' : target.id} target={target} onClose={onClose} />;
}

function ClinicianForm({ target, onClose }: { target: Clinician | 'new'; onClose: () => void }) {
  const profile = useActiveProfile();
  const add = useCliniciansStore((s) => s.addClinician);
  const update = useCliniciansStore((s) => s.updateClinician);
  const remove = useCliniciansStore((s) => s.deleteClinician);
  const cur = target === 'new' ? undefined : target;
  const [name, setName] = useState(cur?.name ?? '');
  const [spec, setSpec] = useState(cur?.specialization ?? '');
  const [mode, setMode] = useState<VisitMode>(cur?.mode ?? 'in_person');
  const [location, setLocation] = useState(cur?.location ?? '');
  const [hasStart, setHasStart] = useState(cur?.startedAt !== undefined);
  const [started, setStarted] = useState(cur?.startedAt ? new Date(cur.startedAt) : new Date());
  const [note, setNote] = useState(cur?.note ?? '');
  const q = spec.trim().toLowerCase();
  const suggestions = SPECIALIZATIONS.filter((s) => q === '' || (s.toLowerCase().includes(q) && s.toLowerCase() !== q));

  const save = () => {
    const draft = {
      profileID: profile.id,
      name: name.trim(),
      mode,
      specialization: spec.trim() || undefined,
      location: location.trim() || undefined,
      startedAt: hasStart ? started.toISOString() : undefined,
      note: note.trim() || undefined,
    };
    if (cur) update(cur.id, draft);
    if (!cur) add(draft);
    Presets.System.notificationSuccess();
    onClose();
  };

  return (
    <Sheet open onClose={onClose} title={cur ? 'Edit clinician' : 'Add clinician'} subtitle="Stored only on this device." footer={<MintButton label="Save clinician" icon="check" onPress={save} disabled={name.trim() === ''} />}>
      <View className="gap-3">
        <FieldInput label="Name" value={name} onChangeText={setName} placeholder="Dr. Jane Lee" autoFocus={!cur} />
        <FieldInput label="Specialization" value={spec} onChangeText={setSpec} placeholder="Type or pick below" />
        {suggestions.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerClassName="gap-2">
            {suggestions.map((s) => (
              <Chip key={s} label={s} selected={spec === s} onPress={() => setSpec(s)} />
            ))}
          </ScrollView>
        ) : null}
        <View className="gap-1.5">
          <Text className="text-xs font-medium text-muted">Visits</Text>
          <PillToggle values={['in_person', 'virtual', 'both'] as const} labels={['In person', 'Virtual', 'Both']} value={mode} onChange={setMode} fill size="md" />
        </View>
        <FieldInput label="Location (optional)" value={location} onChangeText={setLocation} placeholder="CentraCare Plaza, St. Cloud" />
        <View className="flex-row items-center gap-3">
          <Text className="flex-1 text-sm text-foreground">I know when I started seeing them</Text>
          <Switch value={hasStart} onValueChange={setHasStart} trackColor={{ true: Palette.mint }} />
        </View>
        {hasStart ? <DateField label="Started" value={started} onChange={setStarted} maximumDate={new Date()} /> : null}
        <FieldInput label="Note (optional)" value={note} onChangeText={setNote} multiline placeholder="Phone, portal, what they manage" />
        {cur ? (
          <MintButton
            label="Delete clinician"
            icon="trash-can-outline"
            variant="ghost"
            onPress={() =>
              confirmDelete({
                title: `Delete ${cur.name}?`,
                message: 'Reminders linked to this clinician are kept and simply unlinked.',
                onConfirm: () => {
                  remove(cur.id);
                  onClose();
                },
              })
            }
          />
        ) : null}
      </View>
    </Sheet>
  );
}
