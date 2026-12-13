import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

import { pressHaptic } from '@/components/pressable';
import type { ImportFormat } from '@/features/import-kit/types/import';
import { formatOf, MAX_IMPORT_CHARS } from '@/features/import-kit/utils/read-import';
import { discardPhotos } from '@/features/nutrition/utils/scan/photo-files';

const TYPES = ['text/plain', 'text/csv', 'text/markdown', 'application/json', 'text/*', '*/*'];

export interface RawImport {
  name: string;
  body: string;
  format: ImportFormat;
  /** Set when the file could not be used. */
  error?: string;
}

/** Opens a .txt, .md, .csv or .json file and returns its text unchanged, read on this phone. Null when the picker was closed. */
export function useImportRaw() {
  return async (): Promise<RawImport | null> => {
    pressHaptic();
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: TYPES, copyToCacheDirectory: true });
      if (picked.canceled || picked.assets.length === 0) return null;
      const asset = picked.assets[0];
      const text = await new File(asset.uri).text();
      discardPhotos([asset.uri]);
      if (text.includes('\u0000') || text.trim() === '') return { name: asset.name, body: '', format: 'text', error: `${asset.name} has no readable text. Plain text, Markdown, CSV and JSON files work.` };
      return { name: asset.name, body: text.slice(0, MAX_IMPORT_CHARS), format: formatOf(asset.name, text) };
    } catch {
      return { name: '', body: '', format: 'text', error: "That file couldn't be opened. Plain text, Markdown, CSV and JSON files work, or copy the text and paste it." };
    }
  };
}
