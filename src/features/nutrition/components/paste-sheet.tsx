import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { pressHaptic } from '@/components/pressable';
import { Sheet } from '@/components/sheet';

type PasteSheetProps = {
  open: boolean;
  onClose: () => void;
  onRead: (text: string) => void;
  /** Text from an earlier read, restored when coming back from the review. */
  initial?: string;
};

export function PasteSheet(props: PasteSheetProps) {
  if (!props.open) return null;
  return <PasteSheetBody {...props} />;
}

function PasteSheetBody({ onClose, onRead, initial = '' }: PasteSheetProps) {
  const [text, setText] = useState(initial);
  const [empty, setEmpty] = useState(false);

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
      title="Paste text"
      subtitle="Read on this phone only. You check every number before anything is saved."
      footer={<MintButton label="Read nutrients" icon="text-search" onPress={() => onRead(text)} disabled={text.trim() === ''} />}>
      <MintButton label="Paste from clipboard" icon="clipboard-arrow-down-outline" variant="ghost" onPress={paste} />
      {empty ? <Text className="text-xs text-amber">The clipboard is empty. Copy the text first, or type it below.</Text> : null}
      <FieldInput label="Text" value={text} onChangeText={setText} multiline placeholder="Nutrition Facts panel, Supplement Facts, an AI summary, a table from a website…" />
      <View className="gap-1 rounded-xl bg-inset px-3 py-2.5">
        <Text className="text-xs font-semibold text-foreground">Works with</Text>
        <Text className="text-xs text-muted">
          US Nutrition and Supplement Facts, EU per 100 g / per portion tables, Canadian bilingual labels, bulleted summaries, copied tables and text from a photo app.
        </Text>
      </View>
    </Sheet>
  );
}
