import { Text, View } from 'react-native';

import { Icon } from '@/components/icon-badge';
import { Palette } from '@/constants/theme';

type Props = {
  /** strong adds where ranges come from (Medical and Reports). */
  variant?: 'standard' | 'strong';
  /** Adds the in-app-only reminders line, for screens that show reminders. */
  reminders?: boolean;
};

const BASE = "Vital Baselines is a personal record. It doesn't diagnose, treat or give medical advice. Health decisions are yours to make with your clinician.";
const RANGES = 'Ranges come from your reports or your own entries.';
const REMINDERS = "Reminders appear only inside the app and won't alert you while it's closed.";

/** The one disclaimer every tab ends with. */
export function DisclaimerFooter({ variant = 'standard', reminders = false }: Props) {
  const lines = [BASE, variant === 'strong' ? RANGES : null, reminders ? REMINDERS : null].filter((l): l is string => l !== null);
  return (
    <View accessibilityRole="text" className="flex-row items-start gap-1.5 px-2 py-2">
      <Icon name="information-outline" size={13} color={Palette.dim} />
      <View className="flex-1 gap-1">
        {lines.map((l) => (
          <Text key={l} className="text-xs text-muted">
            {l}
          </Text>
        ))}
      </View>
    </View>
  );
}
