import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { DateField } from '@/components/date-field';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { useLabsStore } from '@/features/labs/store/labs-store';
import type { PanelID } from '@/features/labs/types/labs';
import { panelByID } from '@/features/labs/utils/lab-catalog';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useRemindersStore } from '@/features/reminders/store/reminders-store';
import { addDays } from '@/lib/dates';

/** Target date to repeat a panel, with an optional matching Lab retake reminder. */
export function RetakeSheet({ panelID, onClose }: { panelID: PanelID | null; onClose: () => void }) {
  if (!panelID) return null;
  return <RetakeForm key={panelID} panelID={panelID} onClose={onClose} />;
}

function RetakeForm({ panelID, onClose }: { panelID: PanelID; onClose: () => void }) {
  const profile = useActiveProfile();
  const current = useLabsStore((s) => s.retakes[profile.id]?.[panelID]);
  const setRetake = useLabsStore((s) => s.setRetake);
  const reminders = useRemindersStore((s) => s.reminders);
  const addReminder = useRemindersStore((s) => s.addReminder);
  const updateReminder = useRemindersStore((s) => s.updateReminder);
  const existing = reminders.find((r) => r.profileID === profile.id && r.kind === 'lab_retake' && r.panelID === panelID && !r.doneAt);
  const [date, setDate] = useState(current ? new Date(current) : addDays(new Date(), 90));
  const [remind, setRemind] = useState(true);
  const panel = panelByID(panelID);

  const save = () => {
    const iso = date.toISOString();
    setRetake(profile.id, panelID, iso);
    if (remind && existing) updateReminder(existing.id, { dueAt: iso });
    if (remind && !existing) addReminder({ profileID: profile.id, kind: 'lab_retake', title: `Retake ${panel.short}`, dueAt: iso, panelID });
    Presets.System.notificationSuccess();
    onClose();
  };
  const clear = () => {
    setRetake(profile.id, panelID, null);
    onClose();
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={`${panel.short} retake`}
      subtitle="When you plan to repeat this panel"
      footer={
        <View className="gap-2">
          <MintButton label="Save retake date" icon="check" onPress={save} />
          {current ? <MintButton label="Clear retake date" variant="ghost" onPress={clear} /> : null}
        </View>
      }>
      <DateField label="Retake by" value={date} onChange={setDate} />
      <View className="flex-row items-center gap-3">
        <View className="flex-1 gap-0.5">
          <Text className="text-sm text-foreground">{existing ? 'Move my Lab retake reminder' : 'Add a Lab retake reminder'}</Text>
          <Text className="text-xs text-muted">Shows in Reminders on the Medical tab.</Text>
        </View>
        <Switch value={remind} onValueChange={setRemind} trackColor={{ true: Palette.indigo }} />
      </View>
    </Sheet>
  );
}
