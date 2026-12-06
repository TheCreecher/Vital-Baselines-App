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

/** Large rounded action button. mint = primary, ghost = bordered navy, indigo = filled accent. */
export function MintButton({ label, sublabel, icon, onPress, variant = 'mint', disabled, className }: MintButtonProps) {
  const fg = variant === 'mint' ? Palette.onAccent : Palette.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      isDisabled={disabled}
      onPress={onPress}
      className={cn(
        'flex-row items-center justify-center gap-3 rounded-full px-4',
        sublabel ? 'py-3' : 'py-3.5',
        variant === 'mint' ? 'bg-accent' : variant === 'indigo' ? 'bg-indigo' : 'bg-inset border border-border',
        disabled ? 'opacity-50' : null,
        className,
      )}>
      {icon ? <Icon name={icon} size={22} color={fg} /> : null}
      <View className="gap-0.5">
        <Text className={cn('text-base font-semibold', variant === 'mint' ? 'text-on-accent' : 'text-foreground')}>{label}</Text>
        {sublabel ? (
          <Text className={cn('text-xs', variant === 'mint' ? 'text-on-accent' : variant === 'indigo' ? 'font-medium text-foreground' : 'text-muted')}>{sublabel}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}
