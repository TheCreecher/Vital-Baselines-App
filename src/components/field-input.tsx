import { Text, TextInput, View } from 'react-native';

import { Palette } from '@/constants/theme';
import { cn } from '@/lib/cn';

type FieldInputProps = {
  label?: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  unit?: string;
  numeric?: boolean;
  signed?: boolean;
  multiline?: boolean;
  hint?: string;
  className?: string;
  autoFocus?: boolean;
};

/** "0100" → "100", "-05" → "-5"; "0", "0.5" and "-0.5" stay as typed. */
const dropLeadingZeros = (t: string) => t.replace(/^(-?)0+(?=\d)/, '$1');

/** Labeled text/number input on an inset field background. A numeric field showing 0 clears when typed into. */
export function FieldInput({ label, value, onChangeText, placeholder, unit, numeric, signed, multiline, hint, className, autoFocus }: FieldInputProps) {
  return (
    <View className={cn('gap-1', className)}>
      {label ? <Text className="text-xs text-muted">{label}</Text> : null}
      <View className="flex-row items-center gap-2 rounded-xl border border-field-border bg-field px-3">
        <TextInput
          value={value}
          onChangeText={numeric ? (t) => onChangeText(dropLeadingZeros(t)) : onChangeText}
          selectTextOnFocus={numeric && value === '0'}
          placeholder={placeholder ?? '—'}
          placeholderTextColor={Palette.dim}
          keyboardType={numeric ? (signed ? 'numbers-and-punctuation' : 'decimal-pad') : 'default'}
          multiline={multiline}
          autoFocus={autoFocus}
          className={cn('flex-1 text-sm text-foreground py-2.5', multiline ? 'min-h-16' : 'leading-none')}
        />
        {unit ? <Text className="text-xs text-muted">{unit}</Text> : null}
      </View>
      {hint ? <Text className="text-xs text-muted">{hint}</Text> : null}
    </View>
  );
}
