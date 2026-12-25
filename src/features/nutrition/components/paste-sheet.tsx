import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { pressHaptic } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { useImportFile } from '@/features/import-kit/hooks/use-import-file';
import { looksLikeJSON, readImport } from '@/features/import-kit/utils/read-import';

/** Hint text inside the empty Text box: what kinds of text the reader accepts. */
const FOOD_HINT = 'Nutrition Facts panel, Supplement Facts, an AI summary, a table from a website…';
const DRINK_HINT = 'One drink per line:\nWater: 16 fl oz\nCola: 12 fl oz, 140 kcal, 39 g sugar\nor a drink label';

type PasteSheetProps = {
  open: boolean;
  onClose: () => void;
  onRead: (text: string) => void;
  /** Text from an earlier read, restored when coming back from the review. */
  initial?: string;
  /** Drinks Tracker wording; the reading itself is the same. */
  variant?: 'food' | 'drinks';
};

export function PasteSheet(props: PasteSheetProps) {
  if (!props.open) return null;
  return <PasteSheetBody {...props} />;
}

function PasteSheetBody({ onClose, onRead, initial = '', variant = 'food' }: PasteSheetProps) {
  const [text, setText] = useState(initial);
  const [empty, setEmpty] = useState(false);
  const [fileNote, setFileNote] = useState('');
  const drinks = variant === 'drinks';

  const pickFile = useImportFile();

  const openFile = async () => {
    const got = await pickFile();
    if (!got) return;
    setFileNote(got.note);
    if (got.ok) setText(got.text);
  };

  // Pasted JSON is turned into one block per row here, so the review shows each row on its own.
  const read = () => {
    Keyboard.dismiss();
    if (!looksLikeJSON(text)) return onRead(text);
    const got = readImport('', text);
    setFileNote(got.note);
    if (got.ok) onRead(got.text);
  };

  const paste = async () => {
    pressHaptic();
    const clip = await Clipboard.getStringAsync();
    if (clip.trim() === '') {
      setEmpty(true);
      return;
    }
    setEmpty(false);
    setText(clip);
  };

  return (
    <Sheet
      open
      onClose={onClose}
      scrollToField={false}
      title={drinks ? 'Paste drinks' : 'Paste text'}
      subtitle="Read on this phone only. You check every number before anything is saved."
      footer={<MintButton label={drinks ? 'Read drinks' : 'Read nutrients'} icon="text-search" onPress={read} disabled={text.trim() === ''} />}>
      <View className="flex-row gap-2">
        <MintButton label="Paste from clipboard" icon="clipboard-arrow-down-outline" variant="ghost" onPress={paste} className="flex-1" />
        <MintButton label="Open a file" icon="file-document-outline" variant="ghost" onPress={openFile} className="flex-1" />
      </View>
      {empty ? <Text className="text-xs text-amber">The clipboard is empty. Copy the text first, or type it below.</Text> : null}
      {fileNote !== '' ? <Text className="text-xs text-muted">{fileNote}</Text> : null}
      <FieldInput
        label="Text"
        value={text}
        onChangeText={setText}
        multiline
        placeholder={drinks ? DRINK_HINT : FOOD_HINT}
      />
      <View className="gap-1 rounded-xl bg-inset px-3 py-2.5">
        <Text className="text-xs font-semibold text-foreground">Works with</Text>
        <Text className="text-xs text-muted">
          {drinks
            ? 'One drink per line, a name followed by its values, copied tables, a drink label, JSON rows, and .txt, .md, .csv or .json files. Lines that start with "Total" are left out so nothing counts twice.'
            : 'US Nutrition and Supplement Facts, EU per 100 g / per portion tables, Canadian bilingual labels, bulleted summaries, copied tables, JSON rows, text from a photo app, and .txt, .md, .csv or .json files.'}
        </Text>
      </View>
    </Sheet>
  );
}
