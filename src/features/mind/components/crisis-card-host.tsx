import { Text, View } from 'react-native';

import { useCrisisWatcher } from '@/features/mind/hooks/use-crisis-watcher';
import { CrisisCard } from '@/features/mind/components/crisis-card';

interface CrisisCardHostProps {
  profileID: string;
}

/**
 * The 988 support card, mounted on the Log tab on its own — never gated by archetype
 * selection (Neurotypical-Default vs. Neurodivergent-Tailored) or optional module
 * toggles. The journal renders only under the mental module, but a phrase match in
 * any saved text (journal, Daily/Mind form notes, symptom notes, custom text fields)
 * raises the card regardless of what the person picked in setup.
 */
export function CrisisCardHost({ profileID }: CrisisCardHostProps) {
  const crisis = useCrisisWatcher();
  if (!crisis.active) return null;
  return (
    <View className="gap-2.5">
      <CrisisCard onDismiss={crisis.dismiss} />
      <Text className="px-1 text-xs text-muted">Saved text is checked on this phone only. Nothing about it leaves the app.</Text>
    </View>
  );
}
