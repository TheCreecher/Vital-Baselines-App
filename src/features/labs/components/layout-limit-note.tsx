import { Text, View } from 'react-native';

import { Icon } from '@/components/icon-badge';
import { Palette } from '@/constants/theme';

/** Known limitation of reading multi-column portal PDFs, stated plainly. */
export function LayoutLimitNote() {
  return (
    <View accessibilityRole="text" className="flex-row items-start gap-2 rounded-xl bg-inset p-3">
      <Icon name="information-outline" size={16} color={Palette.lavender} />
      <Text className="flex-1 text-xs text-muted">
        Multi-column portal PDFs, such as two-column MyChart layouts, are read on a best-effort basis and can still miss or misalign a row. Any missed or shifted value can be added or edited directly in the panel. Layout reading will keep improving in future updates.
      </Text>
    </View>
  );
}
