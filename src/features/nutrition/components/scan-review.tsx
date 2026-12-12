import { ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useState } from 'react';

import { Card } from '@/components/card';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Segmented } from '@/components/segmented';
import { Palette } from '@/constants/theme';
import { ScanPhoto } from '@/features/nutrition/components/scan-photo';
import type { ParseResult } from '@/features/nutrition/types/parse';
import type { Photo, ScanRow, ScanWarning } from '@/features/nutrition/types/scan';
import { rowForLine } from '@/features/nutrition/utils/scan/group-lines';
import { cn } from '@/lib/cn';
import { trimNumber } from '@/lib/units';

type Tab = 'photo' | 'text' | 'fields';

type ScanReviewProps = {
  photo: Photo;
  rows: ScanRow[];
  parsed: ParseResult;
  warnings: ScanWarning[];
  highlight: string | null;
  onHighlight: (id: string | null) => void;
  onEditRow: (id: string, text: string) => void;
  onContinue: () => void;
  onRetake: () => void;
};

/**
 * Photo and what was read, together. Portrait phones stack the photo over the text; wide screens
 * (tablets, landscape) put them side by side. Tapping a row, a field or a box highlights it in both.
 */
export function ScanReview({ photo, rows, parsed, warnings, highlight, onHighlight, onEditRow, onContinue, onRetake }: ScanReviewProps) {
  const { width, height } = useWindowDimensions();
  const wide = width > height || width >= 700;
  const [tab, setTab] = useState<Tab>('fields');
  const values = parsed.rows.filter((r) => !r.derived);
  const column = parsed.defaultColumn;
  const photoOnly = tab === 'photo';

  const photoPane = (
    <View className={cn('overflow-hidden rounded-2xl', photoOnly ? 'flex-1' : wide ? 'flex-1' : 'h-2/5')}>
      <ScanPhoto photo={photo} rows={rows} highlight={highlight} onPickRow={onHighlight} />
    </View>
  );

  const textPane = (
    <ScrollView className="flex-1" contentContainerClassName="gap-2 pb-4" keyboardShouldPersistTaps="handled">
      <Text className="text-xs text-muted">Each line as it was read. Fix a wrong digit here; the fields update as you type.</Text>
      {rows.map((r) => (
        <TextInput
          key={r.id}
          value={r.text}
          onChangeText={(t) => onEditRow(r.id, t)}
          onFocus={() => onHighlight(r.id)}
          placeholderTextColor={Palette.dim}
          className={cn(
            'rounded-xl border bg-field px-3 py-2.5 text-sm leading-none text-foreground',
            highlight === r.id ? 'border-amber' : r.confidence < 0.4 ? 'border-rose/60' : 'border-field-border',
          )}
        />
      ))}
    </ScrollView>
  );

  const fieldsPane = (
    <ScrollView className="flex-1" contentContainerClassName="gap-3 pb-4">
      {values.length > 0 ? (
        <Card list>
          {values.map((f) => {
            const source = rowForLine(rows, f.line);
            const amount = f.values[column] ?? Object.values(f.values)[0];
            const shown = amount === undefined ? (f.dv !== undefined ? `${trimNumber(f.dv, 0)}% DV` : '—') : `${trimNumber(amount, 2)} ${f.unit}`;
            const on = source !== undefined && source.id === highlight;
            return (
              <Pressable
                key={f.id}
                accessibilityRole="button"
                accessibilityLabel={`${f.label} ${shown}. Show on photo.`}
                onPress={() => onHighlight(source?.id ?? null)}
                className="flex-row items-center gap-3 py-3">
                <View className="flex-1 gap-0.5">
                  <Text className={cn('text-sm font-semibold', on ? 'text-amber' : 'text-foreground')}>{f.label}</Text>
                  <Text className="text-xs text-dim" numberOfLines={1}>
                    From: {f.line}
                  </Text>
                </View>
                <Text className="text-sm font-semibold text-foreground">{shown}</Text>
              </Pressable>
            );
          })}
        </Card>
      ) : (
        <Text className="text-sm text-muted">No nutrient amounts were read yet. Check the Text tab, or retake the photo.</Text>
      )}
      <Text className="text-xs text-dim">Tap a field to see the line it came from on the photo. You can change every value on the next screen.</Text>
    </ScrollView>
  );

  const warningList =
    warnings.length > 0 ? (
      <View className="gap-2">
        {warnings.map((wn) => (
          <View key={wn.id} className="flex-row items-start gap-2 rounded-xl border border-amber/40 bg-amber/10 px-3 py-2.5">
            <Icon name="alert-outline" size={16} color={Palette.amber} />
            <View className="flex-1 gap-0.5">
              <Text className="text-sm font-semibold text-foreground">{wn.title}</Text>
              <Text className="text-xs text-muted">{wn.body}</Text>
            </View>
          </View>
        ))}
      </View>
    ) : null;

  const detail = tab === 'text' ? textPane : tab === 'fields' ? fieldsPane : null;
  const tabs: readonly Tab[] = ['photo', 'text', 'fields'];

  return (
    <View className="flex-1 gap-3 px-5 pb-safe-offset-4">
      <Segmented values={tabs} labels={['Photo', 'Text', `Fields · ${values.length}`]} value={tab} onChange={setTab} />
      {wide ? (
        <View className="flex-1 flex-row gap-3">
          {photoPane}
          {photoOnly ? null : (
            <View className="flex-1 gap-3">
              {warningList}
              {detail}
            </View>
          )}
        </View>
      ) : (
        <View className="flex-1 gap-3">
          {photoPane}
          {photoOnly ? null : warningList}
          {photoOnly ? null : detail}
        </View>
      )}
      <View className="flex-row gap-2">
        <MintButton label="Retake" icon="camera-retake-outline" variant="ghost" onPress={onRetake} />
        <MintButton label="Continue to review" icon="arrow-right" onPress={onContinue} disabled={rows.length === 0} className="flex-1" />
      </View>
    </View>
  );
}
