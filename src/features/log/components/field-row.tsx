import { useState } from 'react';
import { Text, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import type { FieldDef, FieldValue, LogEntry } from '@/features/log/types/log';
import type { Units } from '@/features/profile/types/profile';
import { cn } from '@/lib/cn';
import { fmtDate, fmtShort } from '@/lib/dates';
import { parseNumber, trimNumber, unitSpec } from '@/lib/units';

type FieldRowProps = {
  field: FieldDef;
  value: FieldValue | undefined;
  previous: LogEntry | undefined;
  units: Units;
  onChange: (v: FieldValue | undefined) => void;
  label?: string;
};

/** One loggable field: label, the previous value with its date (tap to copy), and the input. */
export function FieldRow({ field, value, previous, units, onChange, label }: FieldRowProps) {
  const spec = unitSpec(field.unitKind, field.unit, units, field.digits ?? 1);
  const prevRaw = previous?.values[field.key];
  const prevText = prevRaw === undefined ? undefined : `${displayOf(prevRaw, field, spec.toDisplay, spec.digits)}${spec.label && field.type === 'number' ? ` ${spec.label}` : ''}`;

  return (
    <View className="gap-1.5">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="flex-1 text-sm text-foreground">
          {label ?? field.label}
        </Text>
        {prevText && previous ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Copy previous ${field.label}: ${prevText}`}
            onPress={() => onChange(prevRaw)}
            className="flex-row items-center gap-1 rounded-full bg-inset px-2 py-1">
            <Icon name="content-copy" size={12} color={Palette.lavender} />
            <Text className="text-xs text-lavender">
              {prevText} · {fmtShort(previous.measuredAt)}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <FieldControl field={field} value={value} onChange={onChange} toDisplay={spec.toDisplay} fromDisplay={spec.fromDisplay} digits={spec.digits} unit={spec.label} />
      {outOfBounds(field, value) ? <Text className="text-xs text-amber">Outside the bounds you set ({boundsText(field)}). Double-check the number.</Text> : null}
    </View>
  );
}

function outOfBounds(field: FieldDef, value: FieldValue | undefined): boolean {
  if (typeof value !== 'number' || field.type !== 'number') return false;
  if (field.min !== undefined && value < field.min) return true;
  return field.max !== undefined && value > field.max;
}

function boundsText(field: FieldDef): string {
  return [field.min !== undefined ? `min ${field.min}` : null, field.max !== undefined ? `max ${field.max}` : null].filter(Boolean).join(', ');
}

export function displayOf(v: FieldValue, field: FieldDef, toDisplay: (n: number) => number, digits: number): string {
  if (typeof v === 'string') return field.type === 'date' ? fmtDate(v) : v;
  if (field.type === 'rating') return `${v}/${field.max ?? 5}`;
  if (field.type === 'toggle') return v ? 'Yes' : 'No';
  return trimNumber(toDisplay(v), digits);
}

type ControlProps = {
  field: FieldDef;
  value: FieldValue | undefined;
  onChange: (v: FieldValue | undefined) => void;
  toDisplay: (n: number) => number;
  fromDisplay: (n: number) => number;
  digits: number;
  unit: string;
};

function FieldControl({ field, value, onChange, toDisplay, fromDisplay, digits, unit }: ControlProps) {
  if (field.type === 'rating') return <RatingDots value={typeof value === 'number' ? value : undefined} onChange={onChange} label={field.label} min={field.min ?? 1} max={field.max ?? 5} />;
  if (field.type === 'toggle') {
    return (
      <View className="flex-row gap-2">
        {(['Yes', 'No'] as const).map((o) => {
          const n = o === 'Yes' ? 1 : 0;
          const on = value === n;
          return (
            <Pressable
              key={o}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(on ? undefined : n)}
              className={cn('flex-1 items-center rounded-full py-2.5', on ? 'bg-segment' : 'bg-inset')}>
              <Text className={cn('text-sm font-medium', on ? 'text-segment-foreground' : 'text-muted')}>{o}</Text>
            </Pressable>
          );
        })}
      </View>
    );
  }
  if (field.type === 'select') {
    return (
      <View className="flex-row flex-wrap gap-2">
        {(field.options ?? []).map((o) => {
          const on = value === o;
          return (
            <Pressable
              key={o}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(on ? undefined : o)}
              className={cn('rounded-full px-3.5 py-2', on ? 'bg-segment' : 'bg-inset')}>
              <Text className={cn('text-sm', on ? 'text-segment-foreground' : 'text-muted')}>{o}</Text>
            </Pressable>
          );
        })}
      </View>
    );
  }
  if (field.type === 'date') {
    return (
      <View className="flex-row items-center gap-2">
        <DateField className="flex-1" value={typeof value === 'string' ? new Date(value) : new Date()} maximumDate={new Date()} onChange={(d) => onChange(d.toISOString())} />
        {typeof value === 'string' ? null : <Text className="text-xs text-dim">Not set · defaults to entry date</Text>}
      </View>
    );
  }
  if (field.type === 'text') {
    return (
      <FieldInput
        value={typeof value === 'string' ? value : value === undefined ? '' : String(value)}
        onChangeText={(t) => onChange(t === '' ? undefined : t)}
        placeholder={field.placeholder}
        numeric={field.signed}
        signed={field.signed}
      />
    );
  }
  return <NumberControl value={typeof value === 'number' ? value : undefined} onChange={onChange} toDisplay={toDisplay} fromDisplay={fromDisplay} digits={digits} unit={unit} />;
}

type NumberControlProps = Omit<ControlProps, 'field' | 'value'> & { value: number | undefined };

function NumberControl({ value, onChange, toDisplay, fromDisplay, digits, unit }: NumberControlProps) {
  const display = value === undefined ? '' : trimNumber(toDisplay(value), digits);
  const [text, setText] = useState(display);
  const [synced, setSynced] = useState(display);
  if (display !== synced) {
    setSynced(display);
    const typed = parseNumber(text);
    if (typed === undefined || trimNumber(typed, digits) !== display) setText(display);
  }
  return (
    <FieldInput
      value={text}
      numeric
      unit={unit}
      onChangeText={(t) => {
        setText(t);
        const n = parseNumber(t);
        onChange(n === undefined ? undefined : fromDisplay(n));
      }}
    />
  );
}

export function RatingDots({
  value,
  onChange,
  label,
  min = 1,
  max = 5,
}: {
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  label: string;
  min?: number;
  max?: number;
}) {
  const nums = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <View className="flex-row gap-2">
      {nums.map((n) => {
        const on = value !== undefined && n <= value;
        return (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={`${label} ${n} of ${max}`}
            accessibilityState={{ selected: value === n }}
            onPress={() => onChange(value === n ? undefined : n)}
            className={cn('flex-1 items-center rounded-full py-2.5', on ? 'bg-violet' : 'bg-inset')}>
            <Text className={cn('text-sm font-medium', on ? 'text-white' : 'text-muted')}>{n}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
