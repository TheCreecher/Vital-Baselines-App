export type ImportFormat = 'text' | 'markdown' | 'csv' | 'json';

export interface ImportResult {
  format: ImportFormat;
  /** Text ready for the food or drink reader. JSON rows arrive here as one block per row. */
  text: string;
  /** Rows a JSON file held; 0 for plain text. */
  rows: number;
  /** A line for the person about what was read, or why nothing was. */
  note: string;
  ok: boolean;
}

/** One food or drink pulled out of a JSON file, before it becomes text. */
export interface ImportRow {
  name: string;
  lines: string[];
}
