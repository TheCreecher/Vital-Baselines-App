import { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { dayKey } from '@/lib/dates';
import { DayBadge } from '@/features/day/components/day-badge';
import { selectedDayDefault } from '@/features/day/hooks/use-selected-day';

import { Chip } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { useLabsStore } from '@/features/labs/store/labs-store';
import type { Med, MedCategory, MedKind } from '@/features/labs/types/labs';
import { useSettingsStore } from '@/features/settings/store/settings-store';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { SLOT_PRESETS, parseSlots } from '@/features/doses/utils/cycle';
import { confirmDelete } from '@/lib/confirm';

const KINDS: MedKind[] = ['medication', 'supplement', 'treatment', 'therapy'];
const KIND_LABEL: Record<MedKind, string> = { medication: 'Medication', supplement: 'Supplement', treatment: 'Treatment', therapy: 'Therapy' };

type SchedulePick = 'none' | '1x' | '2x' | '3x' | 'custom';

function pickFor(slots: string[] | undefined): SchedulePick {
  if (!slots || slots.length === 0) return 'none';
  const preset = SLOT_PRESETS.find((p) => p.slots.join('|') === slots.join('|'));
  return preset ? (preset.id as SchedulePick) : 'custom';
}

function slotsFor(pick: SchedulePick, custom: string): string[] {
  if (pick === 'none') return [];
  if (pick === 'custom') return parseSlots(custom);
  return SLOT_PRESETS.find((p) => p.id === pick)?.slots ?? [];
}

/** Add or edit a medication, supplement, treatment or therapy. Start dates become markers in Charts. */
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
  const [category, setCategory] = useState<MedCategory>('general');
  const [prescriber, setPrescriber] = useState('');
  const [adherence, setAdherence] = useState('');
  const [schedulePick, setSchedulePick] = useState<SchedulePick>('none');
  const [customSlots, setCustomSlots] = useState('');
  const [allowCombined, setAllowCombined] = useState(false);
  const mentalOn = useSettingsStore((s) => s.purposes.includes('mental'));
  const therapy = kind === 'therapy';

  useEffect(() => {
    if (target === null) return;
    setKind(med?.kind ?? 'medication');
    setName(med?.name ?? '');
    setPurpose(med?.purpose ?? '');
    setDose(med?.dose ?? '');
    setFrequency(med?.frequency ?? 'Once daily');
    setTiming(med?.timing ?? 'Morning');
    setStart(med ? new Date(med.startDate) : selectedDayDefault());
    setStopped(Boolean(med?.stopDate));
    setStop(med?.stopDate ? new Date(med.stopDate) : new Date());
    setCategory(med?.category ?? 'general');
    setPrescriber(med?.prescriber ?? '');
    setAdherence(med?.adherence ?? '');
    setSchedulePick(pickFor(med?.schedule?.slots));
    setCustomSlots(med?.schedule?.slots.join(', ') ?? '');
    setAllowCombined(Boolean(med?.allowCombined));
  }, [target, med]);

  const pickKind = (k: MedKind) => {
    setKind(k);
    if (med || !mentalOn) return;
    if (k === 'therapy') {
      setCategory('mental');
      setFrequency('Weekly');
      setTiming('');
    }
  };

  const slots = therapy ? [] : slotsFor(schedulePick, customSlots);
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
      category,
      prescriber: prescriber.trim() || undefined,
      adherence: adherence.trim() || undefined,
      schedule: slots.length > 0 ? { slots } : undefined,
      allowCombined: slots.length > 0 && allowCombined ? true : undefined,
    });
    onClose();
  };

  return (
    <Sheet
      open={target !== null}
      onClose={onClose}
      title={med ? med.name : 'Add medication, supplement or therapy'}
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
                  message: 'Its dose marks are removed too, and it disappears from your chart markers.',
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
        <View className="flex-row flex-wrap gap-1.5">
          {KINDS.map((k) => (
            <Chip key={k} label={KIND_LABEL[k]} selected={kind === k} onPress={() => pickKind(k)} />
          ))}
        </View>
        <FieldInput label="Name" value={name} onChangeText={setName} placeholder={therapy ? 'CBT' : 'Lisinopril'} />
        <FieldInput label="What it's for" value={purpose} onChangeText={setPurpose} placeholder={therapy ? 'Talk therapy' : 'For blood pressure'} />
        <View className="flex-row gap-2">
          <FieldInput className="flex-1" label={therapy ? 'Session' : 'Dose'} value={dose} onChangeText={setDose} placeholder={therapy ? '50 min' : '10 mg'} />
          <FieldInput className="flex-1" label="How often" value={frequency} onChangeText={setFrequency} placeholder={therapy ? 'Weekly' : 'Once daily'} />
        </View>
        <FieldInput label="When" value={timing} onChangeText={setTiming} placeholder={therapy ? 'Tuesday evening' : 'Morning'} />
        <FieldInput label={therapy ? 'Therapist' : 'Prescriber'} value={prescriber} onChangeText={setPrescriber} placeholder={therapy ? 'Therapist or clinic' : 'Prescribing clinician'} />
        <FieldInput label="Adherence notes" value={adherence} onChangeText={setAdherence} placeholder={therapy ? 'Missed one session in March' : 'Missed 2 doses this week'} multiline />
        {mentalOn || category === 'mental' ? (
          <View className="flex-row items-center gap-3">
            <View className="flex-1">
              <Text className="text-sm text-foreground">Mental health</Text>
              <Text className="text-xs text-lavender">Lists it under Mental health on Medical and in the Psychiatry / Therapy report.</Text>
            </View>
            <Switch
              accessibilityLabel="Mental health"
              value={category === 'mental'}
              onValueChange={(v) => setCategory(v ? 'mental' : 'general')}
              trackColor={{ true: Palette.sky, false: Palette.inset }}
              thumbColor={Palette.white}
              ios_backgroundColor={Palette.inset}
            />
          </View>
        ) : null}
        {therapy ? null : (
          <View className="gap-2">
            <View className="gap-0.5">
              <Text className="text-sm text-foreground">Dose schedule</Text>
              <Text className="text-xs text-lavender">Adds a dot per dose on the Dashboard and in Log so you can mark each one.</Text>
            </View>
            <View className="flex-row flex-wrap gap-1.5">
              <Chip label="None" selected={schedulePick === 'none'} onPress={() => setSchedulePick('none')} />
              {SLOT_PRESETS.map((p) => (
                <Chip key={p.id} label={p.label} selected={schedulePick === p.id} onPress={() => setSchedulePick(p.id as SchedulePick)} />
              ))}
              <Chip
                label="Custom"
                selected={schedulePick === 'custom'}
                onPress={() => {
                  if (customSlots.trim() === '') setCustomSlots(slotsFor(schedulePick, '').join(', '));
                  setSchedulePick('custom');
                }}
              />
            </View>
            {schedulePick === 'custom' ? (
              <FieldInput label="Slot names, separated by commas" value={customSlots} onChangeText={setCustomSlots} placeholder="Breakfast, Lunch, Bedtime" />
            ) : null}
            {slots.length > 0 ? <Text className="text-xs text-muted">Daily slots: {slots.join(' · ')}</Text> : null}
            {slots.length > 0 ? (
              <View className="flex-row items-center gap-3">
                <View className="flex-1">
                  <Text className="text-sm text-foreground">Allow combined dose</Text>
                  <Text className="text-xs text-lavender">Adds a Combined mark for a dose taken together with another slot&apos;s.</Text>
                </View>
                <Switch
                  accessibilityLabel="Allow combined dose"
                  value={allowCombined}
                  onValueChange={setAllowCombined}
                  trackColor={{ true: Palette.sky, false: Palette.inset }}
                  thumbColor={Palette.white}
                  ios_backgroundColor={Palette.inset}
                />
              </View>
            ) : null}
          </View>
        )}
        <DateField label="Started" value={start} onChange={setStart} maximumDate={new Date()} />
        <DayBadge dayKey={dayKey(start)} today={dayKey(new Date())} />
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-foreground">{therapy ? 'Stopped going' : 'Stopped taking it'}</Text>
          <Switch value={stopped} onValueChange={setStopped} trackColor={{ true: Palette.sky, false: Palette.inset }} thumbColor={Palette.white} />
        </View>
        {stopped ? <DateField label="Stopped" value={stop} onChange={setStop} /> : null}
      </View>
    </Sheet>
  );
}
