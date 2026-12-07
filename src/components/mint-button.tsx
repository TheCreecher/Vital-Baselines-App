import { Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { cn } from '@/lib/cn';

type MintButtonProps = {
  label: string;
  sublabel?: string;
  icon?: IconName;
  onPress: () => void;
  variant?: 'mint' | 'ghost' | 'indigo';
  disabled?: boolean;
  className?: string;
};

/**
 * Large rounded action button. mint = primary accent fill, indigo = secondary accent fill,
 * ghost = elevated surface with a 2px accent border. Disabled drops the fill for a dashed
 * neutral outline so it never reads as tappable, rather than only fading.
 */
export function MintButton({ label, sublabel, icon, onPress, variant = 'mint', disabled, className }: MintButtonProps) {
  const filled = variant !== 'ghost' && !disabled;
  const fg = disabled ? Palette.muted : filled ? Palette.onAccent : Palette.text;
  const accentIcon = variant === 'ghost' && !disabled ? Palette.indigo : fg;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      isDisabled={disabled}
      onPress={onPress}
      className={cn(
        'flex-row items-center justify-center gap-3 rounded-full px-4',
        sublabel ? 'py-3' : 'py-3.5',
        'border-2',
        disabled ? 'border-dashed border-dim bg-background' : variant === 'mint' ? 'border-accent bg-accent' : variant === 'indigo' ? 'border-indigo bg-indigo' : 'border-indigo bg-surface',
        className,
      )}>
      {icon ? <Icon name={icon} size={22} color={accentIcon} /> : null}
      <View className="shrink gap-0.5">
        <Text className={cn('text-base font-semibold', disabled ? 'text-muted' : filled ? 'text-on-accent' : 'text-foreground')}>{label}</Text>
        {sublabel ? <Text className={cn('text-xs font-medium', disabled ? 'text-muted' : filled ? 'text-on-accent' : 'text-foreground')}>{sublabel}</Text> : null}
      </View>
    </Pressable>
  );
}
