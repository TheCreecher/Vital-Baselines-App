import type { OcrLine } from '../../../../../modules/label-ocr';
import type { Box, ScanRow, ScanWarning } from '@/features/nutrition/types/scan';
import type { ParseResult } from '@/features/nutrition/types/parse';

const center = (l: OcrLine) => l.y + l.height / 2;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

export function unionBox(lines: Box[]): Box {
  const x = Math.min(...lines.map((l) => l.x));
  const y = Math.min(...lines.map((l) => l.y));
  const right = Math.max(...lines.map((l) => l.x + l.width));
  const bottom = Math.max(...lines.map((l) => l.y + l.height));
  return { x, y, width: right - x, height: bottom - y };
}

/** Joins OCR pieces that sit on the same printed line, top to bottom, each read left to right. */
export function groupRows(lines: OcrLine[]): ScanRow[] {
  const sorted = lines.filter((l) => l.text.trim() !== '').sort((a, b) => center(a) - center(b));
  const groups: OcrLine[][] = [];
  for (const l of sorted) {
    const last = groups[groups.length - 1];
    const lastCenter = last ? mean(last.map(center)) : 0;
    const lastHeight = last ? mean(last.map((x) => x.height)) : 0;
    const fits = last !== undefined && Math.abs(lastCenter - center(l)) < Math.min(lastHeight, l.height) * 0.5;
    if (!last || !fits) {
      groups.push([l]);
      continue;
    }
    last.push(l);
  }
  return groups.map((g, i) => {
    const byX = [...g].sort((a, b) => a.x - b.x);
    return {
      id: `r${i}`,
      text: byX.map((l) => l.text.trim()).join(' '),
      box: unionBox(byX),
      lines: byX,
      confidence: Math.min(...byX.map((l) => l.confidence)),
    };
  });
}

/** A piece that starts with a word and carries an amount: "Sodium 160mg". */
const LABELLED = /^[A-Za-z][A-Za-z .,'-]*\s*\d/;
const CORE: { key: string; name: string }[] = [
  { key: 'calories', name: 'calories' },
  { key: 'fat', name: 'total fat' },
  { key: 'carbs', name: 'total carbs' },
  { key: 'protein', name: 'protein' },
];

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length === 0 ? 0 : s[Math.floor(s.length / 2)];
};

const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/** Notes about the photo itself, shown above the review. Each says what to check, never what it means. */
export function scanWarnings(rows: ScanRow[], parsed: ParseResult): ScanWarning[] {
  const out: ScanWarning[] = [];
  const lines = rows.flatMap((r) => r.lines);
  if (lines.length === 0) {
    return [
      {
        id: 'empty',
        title: 'No text was read',
        body: 'Try again with the label flat, well lit and filling the frame, or type the numbers in yourself.',
      },
    ];
  }

  const sideBySide = rows.filter((r) => r.lines.filter((l) => LABELLED.test(l.text.trim())).length >= 2).length;
  if (sideBySide >= 3) {
    out.push({
      id: 'columns',
      title: 'Looks like more than one column',
      body: `${sideBySide} lines have two labels side by side, so their values may be joined. Check the Fields tab, or crop to one column per photo.`,
    });
  }

  const wide = lines.filter((l) => l.width > 0.15).map((l) => l.angle);
  const tilt = median(wide.map(Math.abs));
  const spread = wide.length > 1 ? Math.max(...wide) - Math.min(...wide) : 0;
  if (tilt > 4 || spread > 6) {
    out.push({
      id: 'slant',
      title: 'The lines look curved or slanted',
      body: 'Rows on a slant can pick up the value from the line above or below. Check each number, or flatten the package and retake it straight on.',
    });
  }

  const faint = lines.filter((l) => l.confidence < 0.4).length;
  if (faint >= 2) {
    out.push({
      id: 'faint',
      title: `${faint} pieces of text were hard to read`,
      body: 'Faint print or glare can drop or change digits. Tap rows on the Text tab to see where they are on the photo.',
    });
  }

  const found = new Set(parsed.rows.map((r) => r.key));
  const missing = CORE.filter((c) => !found.has(c.key)).map((c) => c.name);
  if (missing.length > 0) {
    out.push({
      id: 'missing',
      title: `No value read for ${list(missing)}`,
      body: 'The row may be faint, cut off or outside the crop. Fix it on the Text tab, or add it by hand on the next screen.',
    });
  }
  return out;
}

/** The row a parsed field was read from, by its source line. */
export function rowForLine(rows: ScanRow[], line: string): ScanRow | undefined {
  const want = line.trim();
  return rows.find((r) => r.text.trim() === want) ?? rows.find((r) => want !== '' && (r.text.includes(want) || want.includes(r.text.trim())));
}
