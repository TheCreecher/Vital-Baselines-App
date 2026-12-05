import { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { useLabsStore } from '@/features/labs/store/labs-store';
import type { Med, MedKind } from '@/features/labs/types/labs';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { confirmDelete } from '@/lib/confirm';

const KINDS: MedKind[] = ['medication', 'supplement', 'treatment'];
const KIND_LABEL: Record<MedKind, string> = { medication: 'Medication', supplement: 'Supplement', treatment: 'Treatment' };

/** Add or edit a medication, supplement or treatment. Start dates become markers on Trends. */
export function MedSheet({ target, onClose }: { target: Med | 'new' | null; onClose: () => void }) {
  const profile = useActiveProfile();
  const upsert = useLabsStore((s) => s.upsertMed);
  const remove = useLabsStore((s) => s.deleteMed);
  const med = target === 'new' || target === null ? undefined : target;
  const [kind, setKind] = useState<MedKind>('medication');
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [dose, setDose] = useState('');
  const [frequency, setFrequency] = useState('Once daily');
  const [timing, setTiming] = useState('Morning');
  const [start, setStart] = useState(new Date());
  const [stopped, setStopped] = useState(false);
  const [stop, setStop] = useState(new Date());

  useEffect(() => {
    if (target === null) return;
    setKind(med?.kind ?? 'medication');
    setName(med?.name ?? '');
    setPurpose(med?.purpose ?? '');
    setDose(med?.dose ?? '');
    setFrequency(med?.frequency ?? 'Once daily');
    setTiming(med?.timing ?? 'Morning');
    setStart(med ? new Date(med.startDate) : new Date());
    setStopped(Boolean(med?.stopDate));
    setStop(med?.stopDate ? new Date(med.stopDate) : new Date());
  }, [target, med]);

  const save = () => {
    upsert({
      id: med?.id,
      profileID: profile.id,
      kind,
      name: name.trim(),
      purpose: purpose.trim() || KIND_LABEL[kind],
      dose: dose.trim(),
      frequency: frequency.trim(),
      timing: timing.trim(),
      startDate: start.toISOString(),
      stopDate: stopped ? stop.toISOString() : undefined,
    });
    onClose();
  };

  return (
    <Sheet
      open={target !== null}
      onClose={onClose}
      title={med ? med.name : 'Add medication or supplement'}
      footer={
        <View className="gap-2">
          <MintButton label={med ? 'Save changes' : 'Add'} icon="check" onPress={save} disabled={name.trim() === ''} />
          {med ? (
            <MintButton
              label="Delete"
              variant="ghost"
              onPress={() =>
                confirmDelete({
                  title: `Delete ${med.name}?`,
                  message: 'It will also disappear from your Trends markers.',
                  onConfirm: () => {
                    remove(med.id);
                    onClose();
                  },
                })
              }
            />
          ) : null}
        </View>
      }>
      <View className="gap-3">
        <View className="flex-row gap-1.5">
          {KINDS.map((k) => (
            <Chip key={k} label={KIND_LABEL[k]} selected={kind === k} onPress={() => setKind(k)} />
          ))}
        </View>
        <FieldInput label="Name" value={name} onChangeText={setName} placeholder="Lisinopril" />
        <FieldInput label="What it's for" value={purpose} onChangeText={setPurpose} placeholder="For blood pressure" />
        <View className="flex-row gap-2">
          <FieldInput className="flex-1" label="Dose" value={dose} onChangeText={setDose} placeholder="10 mg" />
          <FieldInput className="flex-1" label="How often" value={frequency} onChangeText={setFrequency} />
        </View>
        <FieldInput label="When" value={timing} onChangeText={setTiming} placeholder="Morning" />
        <DateField label="Started" value={start} onChange={setStart} maximumDate={new Date()} />
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-foreground">Stopped taking it</Text>
          <Switch value={stopped} onValueChange={setStopped} trackColor={{ true: Palette.indigo, false: Palette.inset }} thumbColor={Palette.white} />
        </View>
        {stopped ? <DateField label="Stopped" value={stop} onChange={setStop} /> : null}
      </View>
    </Sheet>
  );
}
