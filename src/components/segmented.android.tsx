import { Host, SegmentedButton, SingleChoiceSegmentedButtonRow, Text } from '@expo/ui/jetpack-compose';
import { useThemeColor } from 'heroui-native';
import { useUniwind } from 'uniwind';

import { Palettes } from '@/constants/theme';

type SegmentedProps<T extends string> = {
  values: readonly T[];
  value: T;
  onChange: (value: T) => void;
  labels?: readonly string[];
};

/** Android: Material segmented buttons with the spec's on-accent label color on the selected segment. */
export function Segmented<T extends string>({ values, value, onChange, labels }: SegmentedProps<T>) {
  const accent = useThemeColor('accent');
  const { theme } = useUniwind();
  const scheme = theme === 'light' ? 'light' : 'dark';
  const p = Palettes[scheme];
  const colors = {
    activeContainerColor: accent,
    activeContentColor: p.onAccent,
    activeBorderColor: accent,
    inactiveContainerColor: p.panel,
    inactiveContentColor: p.text,
    inactiveBorderColor: p.border,
  };
  return (
    <Host matchContents={{ vertical: true }} colorScheme={scheme}>
      <SingleChoiceSegmentedButtonRow>
        {values.map((v, i) => {
          const selected = v === value;
          return (
            <SegmentedButton key={v} selected={selected} onClick={() => onChange(v)} colors={colors}>
              <SegmentedButton.Label>
                <Text color={selected ? p.onAccent : p.text}>{labels?.[i] ?? v}</Text>
              </SegmentedButton.Label>
            </SegmentedButton>
          );
        })}
      </SingleChoiceSegmentedButtonRow>
    </Host>
  );
}
