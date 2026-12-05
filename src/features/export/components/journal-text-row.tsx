import { Switch, Text, View } from 'react-native';

import { Palette } from '@/constants/theme';

interface Props {
  value: boolean;
  onChange: (on: boolean) => void;
}

/** Sub-switch under Mental health: written entries are summarised as a count unless this is on. */
export function JournalTextRow({ value, onChange }: Props) {
  return (
    <View className="flex-row items-center gap-3 py-2 pl-9">
      <View className="flex-1">
        <Text className="text-sm text-foreground">Include journal text</Text>
        <Text className="text-xs text-lavender">{value ? 'Your written entries are printed in full in the report.' : 'The report lists only how many written entries you made.'}</Text>
      </View>
      <Switch
        accessibilityLabel="Include journal text"
        value={value}
        onValueChange={onChange}
        trackColor={{ true: Palette.indigo, false: Palette.inset }}
        thumbColor={Palette.white}
        ios_backgroundColor={Palette.inset}
      />
    </View>
  );
}
