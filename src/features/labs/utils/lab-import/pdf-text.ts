import { inflate } from '@/features/labs/utils/lab-import/pdf-inflate';

/**
 * Best-effort text from a text-based PDF. No OCR: a scanned report has no text layer, so it comes back
 * as "none" and the person is asked to paste the text instead. Every failure is caught and reported.
 */

export type PdfQuality = 'good' | 'poor' | 'none';

export interface PdfText {
  text: string;
  quality: PdfQuality;
  reason?: string;
}

export const MAX_PDF_BYTES = 10 * 1024 * 1024;

const MAX_STREAMS = 4000;

function latin1(bytes: Uint8Array): string {
  let s = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    s += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + step)));
  }
  return s;
}

function toBytes(s: string): Uint8Array {
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xff;
  return b;
}

interface RawObject {
  dict: string;
  stream?: Uint8Array;
}

function streamData(raw: string, dict: string, start: number): { data: Uint8Array; end: number } | undefined {
  let begin = start;
  if (raw[begin] === '\r') begin++;
  if (raw[begin] === '\n') begin++;
  const lenMatch = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dict);
  if (lenMatch) {
    const len = Number(lenMatch[1]);
    const after = raw.slice(begin + len, begin + len + 20);
    if (/^\s*endstream/.test(after)) return { data: toBytes(raw.slice(begin, begin + len)), end: begin + len };
  }
  const end = raw.indexOf('endstream', begin);
  if (end < 0) return undefined;
  let stop = end;
  if (raw[stop - 1] === '\n') stop--;
  if (raw[stop - 1] === '\r') stop--;
  return { data: toBytes(raw.slice(begin, stop)), end };
}

function decodeStream(dict: string, data: Uint8Array): Uint8Array | null {
  const filter = /\/Filter\s*(\[[^\]]*\]|\/\w+)/.exec(dict)?.[1] ?? '';
  const names = filter.match(/\/\w+/g) ?? [];
  if (names.length === 0) return data;
  if (names.length === 1 && (names[0] === '/FlateDecode' || names[0] === '/Fl')) {
    if (/\/Predictor\s+(1[0-9]|[2-9])/.test(dict)) return null;
    return inflate(data);
  }
  return null;
}

/** Index every "N 0 obj" in the file, plus objects packed inside object streams. */
function readObjects(raw: string): Map<number, RawObject> {
  const objs = new Map<number, RawObject>();
  const re = /(\d+)\s+\d+\s+obj\b/g;
  let m: RegExpExecArray | null;
  let streams = 0;
  while ((m = re.exec(raw)) !== null) {
    const num = Number(m[1]);
    const bodyStart = m.index + m[0].length;
    const endObj = raw.indexOf('endobj', bodyStart);
    const streamAt = raw.indexOf('stream', bodyStart);
    if (streamAt >= 0 && (endObj < 0 || streamAt < endObj) && streams < MAX_STREAMS) {
      const dict = raw.slice(bodyStart, streamAt);
      const sd = streamData(raw, dict, streamAt + 6);
      streams++;
      if (sd) {
        const decoded = decodeStream(dict, sd.data);
        objs.set(num, { dict, stream: decoded ?? undefined });
        re.lastIndex = sd.end;
        continue;
      }
    }
    objs.set(num, { dict: raw.slice(bodyStart, endObj < 0 ? bodyStart + 2000 : endObj) });
    if (endObj > 0) re.lastIndex = endObj;
  }
  for (const o of Array.from(objs.values())) {
    if (!o.stream || !/\/Type\s*\/ObjStm/.test(o.dict)) continue;
    const n = Number(/\/N\s+(\d+)/.exec(o.dict)?.[1] ?? 0);
    const first = Number(/\/First\s+(\d+)/.exec(o.dict)?.[1] ?? 0);
    const body = latin1(o.stream);
    const head = body.slice(0, first).trim().split(/\s+/).map(Number);
    for (let i = 0; i < n && i * 2 + 1 < head.length; i++) {
      const num = head[i * 2];
      const off = first + head[i * 2 + 1];
      const next = i + 1 < n && i * 2 + 3 < head.length ? first + head[i * 2 + 3] : body.length;
      if (!objs.has(num)) objs.set(num, { dict: body.slice(off, next) });
    }
  }
  return objs;
}

type CMap = { map: Map<number, string>; bytes: 1 | 2 };

function hexToStr(hex: string): string {
  let s = '';
  for (let i = 0; i + 3 < hex.length + 0; i += 4) s += String.fromCharCode(Number.parseInt(hex.slice(i, i + 4), 16));
  if (hex.length === 2) s = String.fromCharCode(Number.parseInt(hex, 16));
  return s;
}

function parseCMap(src: string): CMap {
  const map = new Map<number, string>();
  let bytes: 1 | 2 = 1;
  const space = /begincodespacerange\s*<([0-9a-fA-F]+)>/.exec(src);
  if (space && space[1].length >= 4) bytes = 2;
  for (const block of src.match(/beginbfchar[\s\S]*?endbfchar/g) ?? []) {
    for (const p of block.matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]*)>/g)) {
      if (p[1].length >= 4) bytes = 2;
      map.set(Number.parseInt(p[1], 16), hexToStr(p[2]));
    }
  }
  for (const block of src.match(/beginbfrange[\s\S]*?endbfrange/g) ?? []) {
    for (const p of block.matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]*>|\[[^\]]*\])/g)) {
      if (p[1].length >= 4) bytes = 2;
      const lo = Number.parseInt(p[1], 16);
      const hi = Math.min(Number.parseInt(p[2], 16), lo + 0xffff);
      if (p[3].startsWith('[')) {
        const items = p[3].match(/<([0-9a-fA-F]*)>/g) ?? [];
        items.forEach((it, k) => map.set(lo + k, hexToStr(it.slice(1, -1))));
        continue;
      }
      const base = p[3].slice(1, -1);
      const baseCode = Number.parseInt(base.slice(-4) || '0', 16);
      const prefix = hexToStr(base.slice(0, -4));
      for (let c = lo; c <= hi; c++) map.set(c, prefix + String.fromCharCode(baseCode + (c - lo)));
    }
  }
  return { map, bytes };
}

/** Font resource names (/F1) to their ToUnicode maps. Names repeated across pages keep the first map found. */
function fontMaps(objs: Map<number, RawObject>): Map<string, CMap> {
  const out = new Map<string, CMap>();
  const cache = new Map<number, CMap | null>();
  const cmapFor = (fontObj: number): CMap | null => {
    if (cache.has(fontObj)) return cache.get(fontObj) ?? null;
    const font = objs.get(fontObj);
    const ref = font ? /\/ToUnicode\s+(\d+)\s+\d+\s+R/.exec(font.dict) : null;
    const stream = ref ? objs.get(Number(ref[1]))?.stream : undefined;
    const cm = stream ? parseCMap(latin1(stream)) : null;
    cache.set(fontObj, cm);
    return cm;
  };
  for (const o of objs.values()) {
    const fontDict = /\/Font\s*<<([\s\S]*?)>>/.exec(o.dict);
    let entries = fontDict?.[1];
    if (!entries) {
      const ref = /\/Font\s+(\d+)\s+\d+\s+R/.exec(o.dict);
      entries = ref ? objs.get(Number(ref[1]))?.dict : undefined;
    }
    if (!entries) continue;
    for (const e of entries.matchAll(/\/([^\s/<>[\]()]+)\s+(\d+)\s+\d+\s+R/g)) {
      if (out.has(e[1])) continue;
      const cm = cmapFor(Number(e[2]));
      if (cm) out.set(e[1], cm);
    }
  }
  return out;
}

type Token = { t: 'num'; v: number } | { t: 'str'; v: string } | { t: 'name'; v: string } | { t: 'op'; v: string } | { t: 'open' } | { t: 'close' };

const WS = /[\s\0]/;
const DELIM = /[\s\0()<>[\]{}/%]/;

function readLiteral(s: string, i: number): [string, number] {
  let depth = 1;
  let out = '';
  let k = i;
  while (k < s.length) {
    const c = s[k];
    if (c === '\\') {
      const n = s[k + 1];
      k += 2;
      if (n === undefined) break;
      if (n === 'n') out += '\n';
      else if (n === 'r') out += '\r';
      else if (n === 't') out += '\t';
      else if (n === 'b') out += '\b';
      else if (n === 'f') out += '\f';
      else if (n === '\r') {
        if (s[k] === '\n') k++;
      } else if (n === '\n') {
        // line continuation
      } else if (/[0-7]/.test(n)) {
        let oct = n;
        while (oct.length < 3 && /[0-7]/.test(s[k] ?? '')) oct += s[k++];
        out += String.fromCharCode(Number.parseInt(oct, 8) & 0xff);
      } else out += n;
      continue;
    }
    if (c === '(') depth++;
    if (c === ')') {
      depth--;
      if (depth === 0) return [out, k + 1];
    }
    out += c;
    k++;
  }
  return [out, k];
}

function* tokens(s: string): Generator<Token> {
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (WS.test(c)) {
      i++;
      continue;
    }
    if (c === '%') {
      while (i < s.length && s[i] !== '\n' && s[i] !== '\r') i++;
      continue;
    }
    if (c === '(') {
      const [v, next] = readLiteral(s, i + 1);
      i = next;
      yield { t: 'str', v };
      continue;
    }
    if (c === '<' && s[i + 1] === '<') {
      i += 2;
      yield { t: 'op', v: '<<' };
      continue;
    }
    if (c === '>' && s[i + 1] === '>') {
      i += 2;
      yield { t: 'op', v: '>>' };
      continue;
    }
    if (c === '<') {
      const end = s.indexOf('>', i);
      const hex = s.slice(i + 1, end < 0 ? s.length : end).replace(/[^0-9a-fA-F]/g, '');
      const even = hex.length % 2 === 1 ? `${hex}0` : hex;
      let v = '';
      for (let k = 0; k < even.length; k += 2) v += String.fromCharCode(Number.parseInt(even.slice(k, k + 2), 16));
      i = end < 0 ? s.length : end + 1;
      yield { t: 'str', v };
      continue;
    }
    if (c === '[') {
      i++;
      yield { t: 'open' };
      continue;
    }
    if (c === ']') {
      i++;
      yield { t: 'close' };
      continue;
    }
    if (c === '/') {
      let k = i + 1;
      while (k < s.length && !DELIM.test(s[k])) k++;
      yield { t: 'name', v: s.slice(i + 1, k) };
      i = k;
      continue;
    }
    let k = i;
    while (k < s.length && !DELIM.test(s[k])) k++;
    if (k === i) {
      i++;
      continue;
    }
    const word = s.slice(i, k);
    i = k;
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(word)) {
      yield { t: 'num', v: Number(word) };
      continue;
    }
    if (word === 'ID') {
      const ei = s.slice(i).search(/\sEI(\s|$)/);
      i = ei < 0 ? s.length : i + ei + 3;
      continue;
    }
    yield { t: 'op', v: word };
  }
}

function decodeShown(raw: string, cm: CMap | undefined): string {
  if (!cm) return raw;
  let out = '';
  for (let i = 0; i < raw.length; i += cm.bytes) {
    const code = cm.bytes === 2 ? (raw.charCodeAt(i) << 8) | (raw.charCodeAt(i + 1) || 0) : raw.charCodeAt(i);
    out += cm.map.get(code) ?? (cm.bytes === 1 ? raw[i] : '');
  }
  return out;
}

/** Walk one content stream's text operators into lines. */
function contentText(src: string, fonts: Map<string, CMap>): string {
  let out = '';
  let lastY: number | undefined;
  let font: CMap | undefined;
  let stack: (Token | Token[])[] = [];
  let array: Token[] | null = null;
  let inText = false;
  const newline = () => {
    if (out !== '' && !out.endsWith('\n')) out += '\n';
  };
  const space = () => {
    if (out !== '' && !/[\s]$/.test(out)) out += ' ';
  };
  const moveTo = (y: number) => {
    if (lastY !== undefined && Math.abs(y - lastY) > 0.5) newline();
    else space();
    lastY = y;
  };
  const num = (k: number) => {
    const t = stack[stack.length - k];
    return t && !Array.isArray(t) && t.t === 'num' ? t.v : 0;
  };
  for (const tok of tokens(src)) {
    if (tok.t === 'open') {
      array = [];
      continue;
    }
    if (tok.t === 'close') {
      stack.push(array ?? []);
      array = null;
      continue;
    }
    if (array) {
      array.push(tok);
      continue;
    }
    if (tok.t !== 'op') {
      stack.push(tok);
      continue;
    }
    const op = tok.v;
    if (op === 'BT') {
      inText = true;
    } else if (op === 'ET') {
      inText = false;
    } else if (op === 'Tf') {
      const name = stack[stack.length - 2];
      if (name && !Array.isArray(name) && name.t === 'name') font = fonts.get(name.v);
    } else if (inText && (op === 'Td' || op === 'TD')) {
      const ty = num(1);
      if (Math.abs(ty) > 0.5) {
        newline();
        lastY = (lastY ?? 0) + ty;
      } else space();
    } else if (inText && op === 'Tm') {
      moveTo(num(1));
    } else if (inText && op === 'T*') {
      newline();
      lastY = undefined;
    } else if (inText && (op === 'Tj' || op === "'" || op === '"')) {
      if (op !== 'Tj') newline();
      const s = stack[stack.length - 1];
      if (s && !Array.isArray(s) && s.t === 'str') out += decodeShown(s.v, font);
    } else if (inText && op === 'TJ') {
      const arr = stack[stack.length - 1];
      if (Array.isArray(arr)) {
        for (const part of arr) {
          if (part.t === 'str') out += decodeShown(part.v, font);
          else if (part.t === 'num' && part.v < -200) space();
        }
      }
    }
    stack = [];
  }
  return out;
}

function clean(text: string): string {
  return text
    .replace(/\r/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/[ \t]+/g, ' ')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l !== '')
    .join('\n');
}

function judge(text: string): PdfQuality {
  if (text.length < 20) return 'none';
  const letters = (text.match(/[A-Za-z]/g) ?? []).length;
  const digits = (text.match(/\d/g) ?? []).length;
  const odd = (text.match(/[^\x20-\x7e\nµμ°≤≥–—★]/g) ?? []).length;
  if (letters < 10 || digits < 3) return 'poor';
  if (odd / text.length > 0.15) return 'poor';
  return 'good';
}

/** Pull the text layer out of a PDF. Never throws. */
export function extractPdfText(bytes: Uint8Array): PdfText {
  try {
    if (bytes.length > MAX_PDF_BYTES) return { text: '', quality: 'none', reason: 'This file is over 10 MB.' };
    const raw = latin1(bytes);
    if (!raw.startsWith('%PDF') && raw.indexOf('%PDF') > 1024) return { text: '', quality: 'none', reason: "This file doesn't look like a PDF." };
    if (/\/Encrypt\s/.test(raw)) return { text: '', quality: 'none', reason: 'This PDF is password-protected or encrypted.' };
    const objs = readObjects(raw);
    const fonts = fontMaps(objs);
    const parts: string[] = [];
    for (const o of objs.values()) {
      if (!o.stream || /\/Type\s*\/(ObjStm|XRef|XObject|Metadata)/.test(o.dict) || /\/Subtype\s*\/Image/.test(o.dict)) continue;
      const body = latin1(o.stream);
      if (!/\bBT\b/.test(body) || !/\bET\b/.test(body)) continue;
      parts.push(contentText(body, fonts));
    }
    const text = clean(parts.join('\n'));
    const quality = judge(text);
    if (quality === 'none') return { text, quality, reason: 'No readable text was found. A scanned or photographed report has no text layer.' };
    if (quality === 'poor') return { text, quality, reason: 'The text in this PDF came out garbled.' };
    return { text, quality };
  } catch {
    return { text: '', quality: 'none', reason: "This PDF couldn't be read." };
  }
}
