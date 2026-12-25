import { useEffect, useRef, useState } from 'react';
import { Keyboard, Text, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { LayoutLimitNote } from '@/features/labs/components/layout-limit-note';
import { LabRecordBanner } from '@/features/labs/components/lab-record-banner';
import { ImportRowCard } from '@/features/labs/components/import-row-card';
import { useLabImport } from '@/features/labs/hooks/use-lab-import';
import { useLabsUIStore } from '@/features/labs/store/labs-ui-store';
import type { SkipReason } from '@/features/labs/types/lab-import';
import { Palette } from '@/constants/theme';

const REASON: Record<SkipReason, string> = {
  heading: 'Section heading',
  legend: 'Reference table',
  grid: 'Numbers without a test name',
  label: 'Label with nothing to attach',
  echo: 'Repeated range number',
  unreadable: 'Could not read',
  boilerplate: 'Report text, not a result',
  date: 'Date',
};

/** Import a lab report from pasted text, a text file or a text-based PDF. Nothing is saved until "Save N results". */
export function ReviewImportSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useLabImport(onClose);
  const pendingText = useLabsUIStore((st) => st.pendingImportText);
  const setPendingText = useLabsUIStore((st) => st.setPendingImportText);
  const [showSkipped, setShowSkipped] = useState(false);
  const loadText = s.loadText;
  const loadTextRef = useRef(loadText);
  useEffect(() => {
    loadTextRef.current = loadText;
  });
  useEffect(() => {
    if (!open || pendingText === null) return;
    loadTextRef.current(pendingText);
    setPendingText(null);
  }, [open, pendingText, setPendingText]);
  const review = s.step === 'review';
  const saveLabel = `Save ${s.readyCount} ${s.readyCount === 1 ? 'result' : 'results'}`;
  const footer = review ? (
    <View className="gap-2">
      <MintButton label={saveLabel} sublabel={s.panelCount > 1 ? `Across ${s.panelCount} panels, same date` : undefined} icon="check" onPress={s.save} disabled={s.readyCount === 0} />
      <Pressable accessibilityRole="button" onPress={s.back} className="items-center py-1">
        <Text className="text-sm font-semibold text-lavender">Back to text</Text>
      </Pressable>
    </View>
  ) : (
    <MintButton
      label="Read results"
      icon="text-search"
      onPress={() => {
        // Close the keyboard first so focus doesn't jump from the report text to the lab name field on the review step.
        Keyboard.dismiss();
        s.read();
      }}
      disabled={s.text.trim() === ''}
    />
  );

  return (
    <Sheet
      open={open}
      onClose={s.close}
      title={review ? 'Review import' : 'Import lab report'}
      subtitle={review ? 'Tick what to save and compare each row with your report.' : 'Paste the results text, or open a text-based PDF or text file.'}
      footer={footer}
      scrollToField={false}>
      <View className="gap-3">
        <LabRecordBanner />
        {review ? (
          <>
            {s.multiColumn ? (
              <View className="gap-1 rounded-xl border border-amber bg-inset px-3 py-2.5">
                <Text className="text-xs font-semibold text-amber">Check for columns read together</Text>
                <Text className="text-xs text-muted">
                  Some lines hold more than one result, which can happen when a report's columns are copied as plain text. Compare every row below with your report, and add any result that was missed.
                </Text>
              </View>
            ) : null}
            <DateField label="Collected date & time" value={s.date} onChange={s.setDate} maximumDate={new Date()} />
            {s.dateNote ? <Text className="text-xs text-amber">{s.dateNote}</Text> : null}
            <FieldInput label="Collected date & time as printed (optional)" value={s.collectedAt} onChangeText={s.setCollectedAt} placeholder="e.g. 11/14/2026 7:42 AM" />
            <FieldInput label="Testing facility / laboratory (optional)" value={s.labName} onChangeText={s.setLabName} placeholder="e.g. Quest Diagnostics" />
            <FieldInput label="Ordering clinician / provider (optional)" value={s.orderingClinician} onChangeText={s.setOrderingClinician} placeholder="e.g. A. Rivera, MD" />
            <Text className="text-xs text-muted">
              {s.rows.length} found · {s.readyCount} ready. Values are saved exactly as you see them here; nothing is interpreted.
            </Text>
            <LayoutLimitNote />
            {s.rows.map((row) => (
              <ImportRowCard
                key={row.id}
                row={row}
                check={s.checks.get(row.id)}
                markers={s.markers}
                mapping={s.mapping === row.id}
                search={s.search}
                onSearch={s.setSearch}
                onToggle={() => s.toggleRow(row.id)}
                onOpenMap={() => s.setMapping(s.mapping === row.id ? null : row.id)}
                onMap={(key) => s.mapRow(row.id, key)}
                onChange={(patch) => s.updateRow(row.id, patch)}
              />
            ))}
            <MintButton label="Add a missed row" icon="plus" variant="ghost" onPress={s.addRow} />
            {s.skipped.length > 0 ? (
              <View className="gap-2">
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: showSkipped }}
                  onPress={() => setShowSkipped(!showSkipped)}
                  className="flex-row items-center justify-between rounded-xl border border-border bg-inset px-3 py-2.5">
                  <Text className="text-sm font-semibold text-foreground">Lines skipped ({s.skipped.length})</Text>
                  <Icon name={showSkipped ? 'chevron-up' : 'chevron-down'} size={18} color={Palette.lavender} />
                </Pressable>
                {showSkipped ? (
                  <View className="gap-1.5 rounded-xl bg-inset p-3">
                    <Text className="text-xs text-muted">These lines were left out. If one is a result you need, tap Add a missed row and enter it by hand.</Text>
                    {s.skipped.map((k, i) => (
                      <View key={`${i}-${k.line}`} className="gap-0.5">
                        <Text className="text-xs text-foreground" numberOfLines={2}>
                          {k.line}
                        </Text>
                        <Text className="text-xs text-muted">{REASON[k.reason]}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}
          </>
        ) : (
          <>
            <View className="flex-row gap-2">
              <MintButton className="flex-1" label="Paste" icon="content-paste" variant="ghost" onPress={s.pasteClipboard} />
              <MintButton
                className="flex-1"
                label={s.busy ? 'Opening…' : 'Open file'}
                icon="file-document-outline"
                variant="ghost"
                onPress={() => {
                  Keyboard.dismiss();
                  s.pickFile();
                }}
                disabled={s.busy}
              />
            </View>
            {s.note ? <Text className="text-xs text-amber">{s.note}</Text> : null}
            <FieldInput label="Report text" value={s.text} onChangeText={s.setText} multiline placeholder={'Glucose 95 mg/dL 65-99\nLDL Cholesterol 130 H mg/dL 0-99'} />
            <Text className="text-xs text-muted">
              Text-based PDFs only. A scanned or photographed report has no text layer and can't be read here; copy the text from your patient portal instead. The file never leaves this phone.
            </Text>
            <LayoutLimitNote />
          </>
        )}
      </View>
    </Sheet>
  );
}
