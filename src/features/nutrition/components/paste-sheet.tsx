import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { pressHaptic } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { discardPhotos } from '@/features/nutrition/utils/scan/photo-files';

type PasteSheetProps = {
  open: boolean;
  onClose: () => void;
  onRead: (text: string) => void;
  /** Text from an earlier read, restored when coming back from the review. */
  initial?: string;
  /** Drinks Tracker wording; the reading itself is the same. */
  variant?: 'food' | 'drinks';
};

const MAX_FILE_CHARS = 60000;

export function PasteSheet(props: PasteSheetProps) {
  if (!props.open) return null;
  return <PasteSheetBody {...props} />;
}

function PasteSheetBody({ onClose, onRead, initial = '', variant = 'food' }: PasteSheetProps) {
  const [text, setText] = useState(initial);
  const [empty, setEmpty] = useState(false);
  const [fileNote, setFileNote] = useState('');
  const drinks = variant === 'drinks';

  const openFile = async () => {
    pressHaptic();
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: ['text/plain', 'text/csv', 'text/markdown', 'text/*', '*/*'], copyToCacheDirectory: true });
      if (picked.canceled || picked.assets.length === 0) return;
      const asset = picked.assets[0];
      const file = new File(asset.uri);
      const body = await file.text();
      // The copy in the cache is only a stepping stone; the text is all that is kept.
      discardPhotos([asset.uri]);
      if (body.trim() === '' || body.includes('\u0000')) {
        setFileNote(`${asset.name} has no readable text. Plain text, CSV and Markdown files work.`);
        return;
      }
      setText(body.slice(0, MAX_FILE_CHARS));
      setFileNote(body.length > MAX_FILE_CHARS ? `Read the first part of ${asset.name}. Check it below.` : `Read ${asset.name}. Check the text below.`);
    } catch {
      setFileNote("That file couldn't be opened. Plain text, CSV and Markdown files work, or copy the text and paste it.");
    }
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
      footer={<MintButton label={drinks ? 'Read drinks' : 'Read nutrients'} icon="text-search" onPress={() => onRead(text)} disabled={text.trim() === ''} />}>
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
        placeholder={
          drinks
            ? 'One drink per line, e.g.\nWater: 16 fl oz\nCola: 12 fl oz, 140 kcal, 39 g sugar\nor a drink label'
            : 'Nutrition Facts panel, Supplement Facts, an AI summary, a table from a website…'
        }
      />
      <View className="gap-1 rounded-xl bg-inset px-3 py-2.5">
        <Text className="text-xs font-semibold text-foreground">Works with</Text>
        <Text className="text-xs text-muted">
          {drinks
            ? 'One drink per line, a name followed by its values, copied tables, a drink label, and plain text, CSV or Markdown files. Lines that start with "Total" are left out so nothing counts twice.'
            : 'US Nutrition and Supplement Facts, EU per 100 g / per portion tables, Canadian bilingual labels, bulleted summaries, copied tables and text from a photo app.'}
        </Text>
      </View>
    </Sheet>
  );
}
