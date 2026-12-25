import { Text, View } from 'react-native';

import { Icon } from '@/components/icon-badge';
import { Palette } from '@/constants/theme';

/** Permanent note on Medical, Import and Scan: the app records what a report printed and compares numbers, nothing more. */
export function LabRecordBanner() {
  return (
    <View className="flex-row items-start gap-2 rounded-xl border border-border bg-inset px-3 py-2.5">
      <Icon name="information-outline" size={16} color={Palette.lavender} />
      <Text className="flex-1 text-xs text-muted">
        A personal record only. Results, flags and reference ranges are copied as printed on your report. Any comparison with a range is calculated by this app. It does not diagnose or give medical advice.
      </Text>
    </View>
  );
}
