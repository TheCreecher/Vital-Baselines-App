import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

import { pressHaptic } from '@/components/pressable';
import type { ImportResult } from '@/features/import-kit/types/import';
import { readImport } from '@/features/import-kit/utils/read-import';
import { discardPhotos } from '@/features/nutrition/utils/scan/photo-files';

const TYPES = ['text/plain', 'text/csv', 'text/markdown', 'application/json', 'text/*', '*/*'];

/** Opens a .txt, .md, .csv or .json file from the phone and reads it here. Null when the picker was closed. */
export function useImportFile() {
  return async (): Promise<ImportResult | null> => {
    pressHaptic();
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: TYPES, copyToCacheDirectory: true });
      if (picked.canceled || picked.assets.length === 0) return null;
      const asset = picked.assets[0];
      const body = await new File(asset.uri).text();
      // The cached copy is only a stepping stone; the text is all that is kept.
      discardPhotos([asset.uri]);
      return readImport(asset.name, body);
    } catch {
      return { format: 'text', text: '', rows: 0, ok: false, note: "That file couldn't be opened. Plain text, Markdown, CSV and JSON files work, or copy the text and paste it." };
    }
  };
}
