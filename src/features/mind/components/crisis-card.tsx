import { Text, View } from 'react-native';

import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { pressHaptic } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { openCrisisLine } from '@/features/mind/utils/crisis-link';

interface CrisisCardProps {
  /** Called when the person taps "Not now" — records the dismissal in the store. */
  onDismiss: () => void;
}

/**
 * Local 988 support card, shown after a journal entry matches a crisis phrase.
 * Informational and supportive only: no assessment, no logging, no network.
 */
export function CrisisCard({ onDismiss }: CrisisCardProps) {
  return (
    <View className="gap-3 rounded-2xl border border-violet/50 bg-violet/10 p-4">
      <View className="flex-row gap-3">
        <Icon name="hand-heart-outline" size={20} color={Palette.violet} />
        <View className="flex-1 gap-0.5">
          <Text className="text-sm font-semibold text-foreground">If you're in crisis, help is available</Text>
          <Text className="text-sm text-muted">
            Call or text 988, the U.S. Suicide & Crisis Lifeline. It is free and confidential. Help is available, and you are still wanted and needed.
          </Text>
        </View>
      </View>
      <View className="flex-row gap-2">
        <MintButton
          label="Call 988"
          icon="phone"
          variant="ghost"
          className="flex-1"
          onPress={() => {
            pressHaptic();
            openCrisisLine('call');
          }}
        />
        <MintButton
          label="Text 988"
          icon="message-text-outline"
          variant="ghost"
          className="flex-1"
          onPress={() => {
            pressHaptic();
            openCrisisLine('text');
          }}
        />
      </View>
      <MintButton label="Not now" variant="ghost" onPress={onDismiss} />
    </View>
  );
}
