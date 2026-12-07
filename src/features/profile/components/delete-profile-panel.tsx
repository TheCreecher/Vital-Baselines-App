import { Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { phraseMatches } from '@/features/profile/utils/wipe-profile';
import { cn } from '@/lib/cn';

interface DeleteProfilePanelProps {
  name: string;
  phrase: string;
  typed: string;
  onType: (text: string) => void;
  onCancel: () => void;
  onDelete: () => void;
}

export function DeleteProfilePanel({ name, phrase, typed, onType, onCancel, onDelete }: DeleteProfilePanelProps) {
  const ok = phraseMatches(typed, phrase);
  return (
    <View className="gap-3 rounded-xl border-2 border-rose bg-inset p-4">
      <View className="flex-row items-center gap-2">
        <Icon name="alert-octagon-outline" size={20} color={Palette.rose} />
        <Text className="flex-1 text-base font-semibold text-foreground">Delete {name} permanently</Text>
      </View>
      <Text className="text-sm text-foreground">
        This removes {name} and all of its data in every part of the app on this device: log, nutrition, labs, vision, medications, journal, doses, wearables and chart notes. It cannot be undone.
      </Text>
      <Text className="text-sm text-foreground">
        Type <Text className="font-bold text-rose">{phrase}</Text> to continue.
      </Text>
      <FieldInput value={typed} onChangeText={onType} placeholder={phrase} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Delete ${name}`}
        accessibilityState={{ disabled: !ok }}
        isDisabled={!ok}
        onPress={onDelete}
        className={cn('flex-row items-center justify-center gap-2 rounded-full border-2 px-4 py-3.5', ok ? 'border-rose bg-rose' : 'border-border bg-background')}>
        <Icon name="trash-can-outline" size={20} color={ok ? Palette.onAccent : Palette.muted} />
        <Text className={cn('text-base font-semibold', ok ? 'text-on-accent' : 'text-muted')}>{ok ? `Delete ${name}` : 'Type the phrase to enable'}</Text>
      </Pressable>
      <MintButton label="Cancel" onPress={onCancel} variant="ghost" />
    </View>
  );
}
