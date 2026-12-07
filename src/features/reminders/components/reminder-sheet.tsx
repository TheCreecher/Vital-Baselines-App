import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Chip } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { useCliniciansStore } from '@/features/clinicians/store/clinicians-store';
import { useLabsStore } from '@/features/labs/store/labs-store';
import type { PanelID } from '@/features/labs/types/labs';
import { PANELS } from '@/features/labs/utils/lab-catalog';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useRemindersStore } from '@/features/reminders/store/reminders-store';
import type { Reminder, ReminderKind } from '@/features/reminders/types/reminders';
import { KIND_LABEL } from '@/features/reminders/utils/due';
import { addDays } from '@/lib/dates';
import { confirmDelete } from '@/lib/confirm';

const KINDS: ReminderKind[] = ['appointment', 'refill', 'lab_retake', 'prep', 'referral'];
const REPEATS = [
  { days: 0, label: 'Once' },
  { days: 30, label: 'Every 30 d' },
  { days: 90, label: 'Every 90 d' },
  { days: 180, label: 'Every 6 mo' },
  { days: 365, label: 'Yearly' },
];

type Target = Reminder | ReminderKind | null;

/** Add or edit one in-app reminder. Pass a kind to start a new one of that kind. */
export function ReminderSheet({ target, onClose }: { target: Target; onClose: () => void }) {
  if (target === null) return null;
  return <ReminderForm key={typeof target === 'string' ? `new-${target}` : target.id} target={target} onClose={onClose} />;
}

function Picker<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T | undefined; onChange: (v: T | undefined) => void }) {
  if (options.length === 0) return null;
  return (
    <View className="gap-1.5">
      <Text className="text-xs font-medium text-muted">{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerClassName="gap-2">
        <Chip label="None" selected={value === undefined} onPress={() => onChange(undefined)} />
        {options.map((o) => (
          <Chip key={o.id} label={o.label} selected={value === o.id} onPress={() => onChange(o.id)} />
        ))}
      </ScrollView>
    </View>
  );
}

function ReminderForm({ target, onClose }: { target: Reminder | ReminderKind; onClose: () => void }) {
  const profile = useActiveProfile();
  const clinicians = useCliniciansStore((s) => s.clinicians).filter((c) => c.profileID === profile.id);
  const meds = useLabsStore((s) => s.meds).filter((m) => m.profileID === profile.id);
  const add = useRemindersStore((s) => s.addReminder);
  const update = useRemindersStore((s) => s.updateReminder);
  const remove = useRemindersStore((s) => s.deleteReminder);
  const cur = typeof target === 'string' ? undefined : target;
  const [kind, setKind] = useState<ReminderKind>(cur?.kind ?? (typeof target === 'string' ? target : 'appointment'));
  const [title, setTitle] = useState(cur?.title ?? '');
  const [due, setDue] = useState(cur ? new Date(cur.dueAt) : addDays(new Date(), 7));
  const [repeat, setRepeat] = useState(cur?.repeatDays ?? 0);
  const [clinicianID, setClinicianID] = useState(cur?.clinicianID);
  const [medID, setMedID] = useState(cur?.medID);
  const [panelID, setPanelID] = useState<PanelID | undefined>(cur?.panelID);
  const [note, setNote] = useState(cur?.note ?? '');
  const fallback = kind === 'refill' && medID ? `Refill ${meds.find((m) => m.id === medID)?.name ?? ''}` : kind === 'lab_retake' && panelID ? `Retake ${PANELS.find((p) => p.id === panelID)?.short ?? ''}` : '';
  const finalTitle = title.trim() || fallback.trim();

  const save = () => {
    const draft = {
      profileID: profile.id,
      kind,
      title: finalTitle,
      dueAt: due.toISOString(),
      repeatDays: repeat > 0 ? repeat : undefined,
      clinicianID,
      medID: kind === 'refill' ? medID : undefined,
      panelID: kind === 'lab_retake' ? panelID : undefined,
      note: note.trim() || undefined,
    };
    if (cur) update(cur.id, draft);
    if (!cur) add(draft);
    if (draft.panelID) useLabsStore.getState().setRetake(profile.id, draft.panelID, draft.dueAt);
    Presets.System.notificationSuccess();
    onClose();
  };

  return (
    <Sheet open onClose={onClose} title={cur ? 'Edit reminder' : 'New reminder'} subtitle="Shown inside this app only. No alerts are sent when the app is closed." footer={<MintButton label="Save reminder" icon="check" onPress={save} disabled={finalTitle === ''} />}>
      <View className="gap-3">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
          {KINDS.map((k) => (
            <Chip key={k} label={KIND_LABEL[k]} selected={kind === k} onPress={() => setKind(k)} />
          ))}
        </ScrollView>
        <FieldInput label="Title" value={title} onChangeText={setTitle} placeholder={fallback || (kind === 'appointment' ? 'Annual physical' : kind === 'prep' ? 'Write down questions for my visit' : 'What is it for')} />
        <DateField label="Due" value={due} onChange={setDue} mode="datetime" />
        <View className="gap-1.5">
          <Text className="text-xs font-medium text-muted">Repeat</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {REPEATS.map((r) => (
              <Chip key={r.days} label={r.label} selected={repeat === r.days} onPress={() => setRepeat(r.days)} />
            ))}
          </ScrollView>
        </View>
        <Picker label="Clinician" options={clinicians.map((c) => ({ id: c.id, label: c.name }))} value={clinicianID} onChange={setClinicianID} />
        {kind === 'refill' ? <Picker label="Medication" options={meds.map((m) => ({ id: m.id, label: m.name }))} value={medID} onChange={setMedID} /> : null}
        {kind === 'lab_retake' ? <Picker label="Lab panel" options={PANELS.map((p) => ({ id: p.id, label: p.short }))} value={panelID} onChange={setPanelID} /> : null}
        <FieldInput label="Note (optional)" value={note} onChangeText={setNote} multiline placeholder="Bring last results, fasting required" />
        {cur ? (
          <MintButton
            label="Delete reminder"
            icon="trash-can-outline"
            variant="ghost"
            onPress={() =>
              confirmDelete({
                title: 'Delete this reminder?',
                message: `“${cur.title}” will be removed.`,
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
