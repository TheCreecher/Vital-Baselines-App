import { Text, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { ImportRowCard } from '@/features/labs/components/import-row-card';
import { useLabImport } from '@/features/labs/hooks/use-lab-import';

/** Import a lab report from pasted text, a text file or a text-based PDF. Nothing is saved until "Save N results". */
export function ReviewImportSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useLabImport(onClose);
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
    <MintButton label="Read results" icon="text-search" onPress={s.read} disabled={s.text.trim() === ''} />
  );

  return (
    <Sheet
      open={open}
      onClose={s.close}
      title={review ? 'Review import' : 'Import lab report'}
      subtitle={review ? 'Tick what to save and compare each row with your report.' : 'Paste the results text, or open a text-based PDF or text file.'}
      footer={footer}>
      {review ? (
        <View className="gap-3">
          <DateField label="Collection date" value={s.date} onChange={s.setDate} maximumDate={new Date()} />
          {s.dateNote ? <Text className="text-xs text-amber">{s.dateNote}</Text> : null}
          <Text className="text-xs text-muted">
            {s.rows.length} found · {s.readyCount} ready. Values are saved exactly as you see them here; nothing is interpreted.
          </Text>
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
        </View>
      ) : (
        <View className="gap-3">
          <View className="flex-row gap-2">
            <MintButton className="flex-1" label="Paste" icon="content-paste" variant="ghost" onPress={s.pasteClipboard} />
            <MintButton className="flex-1" label={s.busy ? 'Opening…' : 'Open file'} icon="file-document-outline" variant="ghost" onPress={s.pickFile} disabled={s.busy} />
          </View>
          {s.note ? <Text className="text-xs text-amber">{s.note}</Text> : null}
          <FieldInput label="Report text" value={s.text} onChangeText={s.setText} multiline placeholder={'Glucose 95 mg/dL 65-99\nLDL Cholesterol 130 H mg/dL 0-99'} />
          <Text className="text-xs text-muted">
            Text-based PDFs only. A scanned or photographed report has no text layer and can't be read here; copy the text from your patient portal instead. The file never leaves this phone.
          </Text>
        </View>
      )}
    </Sheet>
  );
}
