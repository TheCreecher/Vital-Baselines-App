import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { DailyFormPicker } from '@/features/log/components/daily-form-picker';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useUIStore } from '@/features/settings/store/settings-store';

/** Profile, Settings and the Daily Quick Log open this to choose the Daily form's fields. */
export function DailyFormSheet() {
  const open = useUIStore((s) => s.dailyFormOpen);
  const close = useUIStore((s) => s.closeDailyForm);
  const profile = useActiveProfile();
  if (!open) return null;
  return (
    <Sheet open onClose={close} title="Your daily form" subtitle={`For ${profile.name}. Pick the fields you want in the Daily Quick Log.`} footer={<MintButton label="Done" icon="check" onPress={close} />}>
      <DailyFormPicker profileID={profile.id} />
    </Sheet>
  );
}
