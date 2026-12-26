import { View } from 'react-native';

import { CrisisCard } from '@/features/mind/components/crisis-card';
import { JournalCard } from '@/features/mind/components/journal-card';
import { useCrisisWatcher } from '@/features/mind/hooks/use-crisis-watcher';

interface JournalWithCrisisProps {
  profileID: string;
}

/**
 * Journal card plus the local 988 support card. The card raises when a saved
 * journal entry matches a crisis phrase, once per entry, honoring the cooldown.
 */
export function JournalWithCrisis({ profileID }: JournalWithCrisisProps) {
  const crisis = useCrisisWatcher();
  return (
    <View className="gap-2.5">
      {crisis.active ? <CrisisCard onDismiss={crisis.dismiss} /> : null}
      <JournalCard profileID={profileID} />
    </View>
  );
}
