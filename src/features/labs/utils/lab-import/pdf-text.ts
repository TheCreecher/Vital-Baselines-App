import { decodePredictor, InflateBudget, readDecodeParms } from '@/features/labs/utils/lab-import/pdf-inflate';

/**
 * Best-effort text from a text-based PDF. No OCR: a scanned report has no text layer, so it comes back
 * as "none" and the person is asked to paste the text instead. Every failure is caught and reported.
 *
 * Pages are read in the order the document's page tree gives, each with its own fonts. Text is placed
 * by position (text and graphics matrices, glyph widths) and rebuilt into lines top to bottom, left to
 * right, so a table printed out of stream order still reads row by row.
 */

export type PdfQuality = 'good' | 'poor' | 'none';

export interface PdfText {
  text: string;
  quality: PdfQuality;
  reason?: string;
}

export const MAX_PDF_BYTES = 10 * 1024 * 1024;

const MAX_STREAMS = 4000;
const MAX_PAGES = 60;
const MAX_FORM_DEPTH = 8;
const MAX_OPS = 3_000_000;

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
  body: string;
  data?: Uint8Array;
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

function decodeStream(dict: string, data: Uint8Array, budget: InflateBudget): Uint8Array | null {
  const filter = /\/Filter\s*(\[[^\]]*\]|\/\w+)/.exec(dict)?.[1] ?? '';
  const names = filter.match(/\/\w+/g) ?? [];
  if (names.length === 0) return data;
  if (names.length !== 1 || (names[0] !== '/FlateDecode' && names[0] !== '/Fl')) return null;
  const out = budget.inflate(data);
  if (!out) return null;
  const parms = readDecodeParms(dict);
  return parms.predictor > 1 ? decodePredictor(out, parms) : out;
}

/* ------------------------------------------------------------------ PDF object values */

type PVal =
  | { k: 'num'; v: number }
  | { k: 'name'; v: string }
  | { k: 'str'; v: string }
  | { k: 'ref'; v: number }
  | { k: 'arr'; v: PVal[] }
  | { k: 'dict'; v: Map<string, PVal> }
  | { k: 'other'; v: string };

const P_WS = /[\s\0]/;
const P_DELIM = /[\s\0()<>[\]{}/%]/;

function skipWS(s: string, i: number): number {
  let k = i;
  while (k < s.length) {
    if (P_WS.test(s[k])) {
      k++;
      continue;
    }
    if (s[k] === '%') {
      while (k < s.length && s[k] !== '\n' && s[k] !== '\r') k++;
      continue;
    }
    break;
  }
  return k;
}

function parseValue(s: string, start: number, depth = 0): [PVal, number] {
  let i = skipWS(s, start);
  if (depth > 64 || i >= s.length) return [{ k: 'other', v: '' }, s.length];
  const c = s[i];
  if (c === '<' && s[i + 1] === '<') {
    const map = new Map<string, PVal>();
    i += 2;
    while (i < s.length) {
      i = skipWS(s, i);
      if (s[i] === '>' && s[i + 1] === '>') return [{ k: 'dict', v: map }, i + 2];
      const [key, afterKey] = parseValue(s, i, depth + 1);
      if (afterKey <= i) break;
      if (key.k !== 'name') {
        i = afterKey;
        continue;
      }
      const [val, afterVal] = parseValue(s, afterKey, depth + 1);
      map.set(key.v, val);
      i = afterVal;
    }
    return [{ k: 'dict', v: map }, i];
  }
  if (c === '[') {
    const arr: PVal[] = [];
    i++;
    while (i < s.length) {
      i = skipWS(s, i);
      if (s[i] === ']') return [{ k: 'arr', v: arr }, i + 1];
      const [val, next] = parseValue(s, i, depth + 1);
      if (next <= i) break;
      arr.push(val);
      i = next;
    }
    return [{ k: 'arr', v: arr }, i];
  }
  if (c === '(') {
    const [v, next] = readLiteral(s, i + 1);
    return [{ k: 'str', v }, next];
  }
  if (c === '<') {
    const end = s.indexOf('>', i);
    const hex = s.slice(i + 1, end < 0 ? s.length : end).replace(/[^0-9a-fA-F]/g, '');
    let v = '';
    for (let k = 0; k < hex.length; k += 2) v += String.fromCharCode(Number.parseInt(hex.slice(k, k + 2).padEnd(2, '0'), 16));
    return [{ k: 'str', v }, end < 0 ? s.length : end + 1];
  }
  if (c === '/') {
    let k = i + 1;
    while (k < s.length && !P_DELIM.test(s[k])) k++;
    return [{ k: 'name', v: s.slice(i + 1, k) }, k];
  }
  let k = i;
  while (k < s.length && !P_DELIM.test(s[k])) k++;
  if (k === i) return [{ k: 'other', v: c }, i + 1];
  const word = s.slice(i, k);
  if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(word)) {
    const ref = /^\s+(\d+)\s+R(?=[\s\0()<>[\]{}/%]|$)/.exec(s.slice(k, k + 24));
    if (ref && /^\d+$/.test(word)) return [{ k: 'ref', v: Number(word) }, k + ref[0].length];
    return [{ k: 'num', v: Number(word) }, k];
  }
  return [{ k: 'other', v: word }, k];
}

/** Every object in the file by number, with lazily decoded streams. */
class PdfDoc {
  private objs = new Map<number, RawObject>();
  private parsed = new Map<number, PVal>();
  private streams = new Map<number, Uint8Array | null>();
  readonly budget = new InflateBudget();

  constructor(readonly raw: string) {
    this.index();
  }

  private index() {
    const { raw, objs } = this;
    const re = /(\d+)\s+\d+\s+obj\b/g;
    let m: RegExpExecArray | null;
    let streams = 0;
    while ((m = re.exec(raw)) !== null) {
      const num = Number(m[1]);
      const bodyStart = m.index + m[0].length;
      const endObj = raw.indexOf('endobj', bodyStart);
      const streamAt = raw.indexOf('stream', bodyStart);
      if (streamAt >= 0 && (endObj < 0 || streamAt < endObj) && streams < MAX_STREAMS) {
        const body = raw.slice(bodyStart, streamAt);
        const sd = streamData(raw, body, streamAt + 6);
        streams++;
        if (sd) {
          objs.set(num, { body, data: sd.data });
          re.lastIndex = sd.end;
          continue;
        }
      }
      objs.set(num, { body: raw.slice(bodyStart, endObj < 0 ? bodyStart + 2000 : endObj) });
      if (endObj > 0) re.lastIndex = endObj;
    }
    for (const [num, o] of Array.from(objs.entries())) {
      if (!o.data || !/\/Type\s*\/ObjStm/.test(o.body)) continue;
      const stream = this.stream(num);
      if (!stream) continue;
      const n = Number(/\/N\s+(\d+)/.exec(o.body)?.[1] ?? 0);
      const first = Number(/\/First\s+(\d+)/.exec(o.body)?.[1] ?? 0);
      const body = latin1(stream);
      const head = body.slice(0, first).trim().split(/\s+/).map(Number);
      for (let i = 0; i < n && i * 2 + 1 < head.length; i++) {
        const inner = head[i * 2];
        const off = first + head[i * 2 + 1];
        const next = i + 1 < n && i * 2 + 3 < head.length ? first + head[i * 2 + 3] : body.length;
        if (!objs.has(inner)) objs.set(inner, { body: body.slice(off, next) });
      }
    }
  }

  numbers(): number[] {
    return Array.from(this.objs.keys()).sort((a, b) => a - b);
  }

  body(num: number): string {
    return this.objs.get(num)?.body ?? '';
  }

  hasStream(num: number): boolean {
    return this.objs.get(num)?.data !== undefined;
  }

  value(num: number): PVal | undefined {
    if (this.parsed.has(num)) return this.parsed.get(num);
    const o = this.objs.get(num);
    if (!o) return undefined;
    const [v] = parseValue(o.body, 0);
    this.parsed.set(num, v);
    return v;
  }

  stream(num: number): Uint8Array | null {
    if (this.streams.has(num)) return this.streams.get(num) ?? null;
    const o = this.objs.get(num);
    const out = o?.data ? decodeStream(o.body, o.data, this.budget) : null;
    this.streams.set(num, out);
    return out;
  }

  resolve(v: PVal | undefined, hops = 0): PVal | undefined {
    if (!v || v.k !== 'ref') return v;
    if (hops > 8) return undefined;
    return this.resolve(this.value(v.v), hops + 1);
  }

  dict(v: PVal | undefined): Map<string, PVal> | undefined {
    const r = this.resolve(v);
    return r?.k === 'dict' ? r.v : undefined;
  }

  arr(v: PVal | undefined): PVal[] | undefined {
    const r = this.resolve(v);
    if (r?.k === 'arr') return r.v;
    return undefined;
  }

  num(v: PVal | undefined): number | undefined {
    const r = this.resolve(v);
    return r?.k === 'num' ? r.v : undefined;
  }

  name(v: PVal | undefined): string | undefined {
    const r = this.resolve(v);
    return r?.k === 'name' ? r.v : undefined;
  }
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


/* ------------------------------------------------------------------ fonts */

interface FontInfo {
  cmap?: CMap;
  bytes: 1 | 2;
  /** Glyph advance in 1/1000 text-space units, by character code. */
  width: (code: number) => number;
  /** No width table: advances are a guess, so line assembly treats explicit moves as word breaks. */
  estimated: boolean;
}

const FALLBACK_WIDTH = 500;

/** Rough Helvetica advances for fonts with no width table, so per-glyph runs don't read as word breaks. */
function approxWidth(ch: string): number {
  if (ch === ' ') return 278;
  if (/[iljI.,:;'!|]/.test(ch)) return 240;
  if (/[ftr()[\]\-/]/.test(ch)) return 333;
  if (/[mwMW%@]/.test(ch)) return 833;
  if (/[A-Z]/.test(ch)) return 667;
  if (/\d/.test(ch)) return 556;
  return FALLBACK_WIDTH;
}

function simpleWidths(doc: PdfDoc, font: Map<string, PVal>): ((code: number) => number) | undefined {
  const widths = doc.arr(font.get('Widths'));
  if (!widths) return undefined;
  const first = doc.num(font.get('FirstChar')) ?? 0;
  const desc = doc.dict(font.get('FontDescriptor'));
  const missing = doc.num(desc?.get('MissingWidth')) ?? FALLBACK_WIDTH;
  const table = widths.map((w) => doc.num(w) ?? missing);
  return (code) => table[code - first] ?? missing;
}

function cidWidths(doc: PdfDoc, font: Map<string, PVal>): (code: number) => number {
  const desc = doc.dict(doc.arr(font.get('DescendantFonts'))?.[0]);
  const dw = doc.num(desc?.get('DW')) ?? 1000;
  const table = new Map<number, number>();
  const w = doc.arr(desc?.get('W')) ?? [];
  let i = 0;
  while (i < w.length && table.size < 70000) {
    const c0 = doc.num(w[i]);
    if (c0 === undefined) break;
    const next = doc.resolve(w[i + 1]);
    if (next?.k === 'arr') {
      next.v.forEach((v, k) => table.set(c0 + k, doc.num(v) ?? dw));
      i += 2;
      continue;
    }
    const c1 = doc.num(next);
    const width = doc.num(w[i + 2]);
    if (c1 === undefined || width === undefined) break;
    for (let c = c0; c <= Math.min(c1, c0 + 65535); c++) table.set(c, width);
    i += 3;
  }
  return (code) => table.get(code) ?? dw;
}

function buildFont(doc: PdfDoc, font: Map<string, PVal>): FontInfo {
  const tuRef = font.get('ToUnicode');
  const tuStream = tuRef?.k === 'ref' ? doc.stream(tuRef.v) : null;
  const cmap = tuStream ? parseCMap(latin1(tuStream)) : undefined;
  const type0 = doc.name(font.get('Subtype')) === 'Type0';
  if (type0) return { cmap, bytes: 2, width: cidWidths(doc, font), estimated: false };
  const widths = simpleWidths(doc, font);
  return { cmap, bytes: cmap?.bytes ?? 1, width: widths ?? (() => FALLBACK_WIDTH), estimated: !widths };
}

/** Font and XObject lookups for one resource dictionary. Fonts are cached by object number, not name. */
class Resources {
  constructor(
    private doc: PdfDoc,
    private res: Map<string, PVal> | undefined,
    private cache: Map<number, FontInfo>,
  ) {}

  get dict() {
    return this.res;
  }

  font(name: string): FontInfo | undefined {
    const fonts = this.doc.dict(this.res?.get('Font'));
    const ref = fonts?.get(name);
    if (!ref) return undefined;
    if (ref.k === 'ref') {
      const hit = this.cache.get(ref.v);
      if (hit) return hit;
      const d = this.doc.dict(ref);
      if (!d) return undefined;
      const info = buildFont(this.doc, d);
      this.cache.set(ref.v, info);
      return info;
    }
    const d = this.doc.dict(ref);
    return d ? buildFont(this.doc, d) : undefined;
  }

  xobject(name: string): number | undefined {
    const xo = this.doc.dict(this.res?.get('XObject'));
    const ref = xo?.get(name);
    return ref?.k === 'ref' ? ref.v : undefined;
  }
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


function decodeCodes(raw: string, font: FontInfo | undefined): { code: number; text: string }[] {
  const bytes = font?.bytes ?? 1;
  const out: { code: number; text: string }[] = [];
  for (let i = 0; i < raw.length; i += bytes) {
    const code = bytes === 2 ? (raw.charCodeAt(i) << 8) | (raw.charCodeAt(i + 1) || 0) : raw.charCodeAt(i);
    const mapped = font?.cmap?.map.get(code);
    out.push({ code, text: mapped ?? (bytes === 1 ? raw[i] : '') });
  }
  return out;
}

/* ------------------------------------------------------------------ content interpreter */

type Matrix = [number, number, number, number, number, number];

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

function mul(m1: Matrix, m2: Matrix): Matrix {
  return [
    m1[0] * m2[0] + m1[1] * m2[2],
    m1[0] * m2[1] + m1[1] * m2[3],
    m1[2] * m2[0] + m1[3] * m2[2],
    m1[2] * m2[1] + m1[3] * m2[3],
    m1[4] * m2[0] + m1[5] * m2[2] + m2[4],
    m1[4] * m2[1] + m1[5] * m2[3] + m2[5],
  ];
}

interface Run {
  x: number;
  y: number;
  end: number;
  size: number;
  text: string;
  /** Started by a Td/Tm/T* move rather than following on from the previous show. */
  positioned: boolean;
  estimated: boolean;
  order: number;
}

interface GState {
  ctm: Matrix;
  font?: FontInfo;
  fontSize: number;
  tc: number;
  tw: number;
  th: number;
  tl: number;
  rise: number;
}

class Interpreter {
  runs: Run[] = [];
  private ops = 0;
  private forms: number[] = [];

  constructor(
    private doc: PdfDoc,
    private fontCache: Map<number, FontInfo>,
  ) {}

  run(src: string, res: Resources, ctm: Matrix) {
    let gs: GState = { ctm, fontSize: 1, tc: 0, tw: 0, th: 1, tl: 0, rise: 0 };
    const stack: GState[] = [];
    let tm: Matrix = IDENTITY;
    let tlm: Matrix = IDENTITY;
    let moved = true;
    let operands: (Token | Token[])[] = [];
    let array: Token[] | null = null;

    const num = (k: number) => {
      const t = operands[operands.length - k];
      return t && !Array.isArray(t) && t.t === 'num' ? t.v : 0;
    };
    const moveText = (tx: number, ty: number) => {
      tlm = mul([1, 0, 0, 1, tx, ty], tlm);
      tm = tlm;
      moved = true;
    };
    const show = (raw: string) => {
      const m = mul(tm, gs.ctm);
      const size = Math.max(0.5, gs.fontSize * Math.hypot(m[2], m[3]));
      const startM = mul([1, 0, 0, 1, 0, gs.rise], m);
      let text = '';
      let adv = 0;
      for (const g of decodeCodes(raw, gs.font)) {
        text += g.text;
        const w = (gs.font && !gs.font.estimated ? gs.font.width(g.code) : approxWidth(g.text)) / 1000;
        const isSpace = (gs.font?.bytes ?? 1) === 1 && g.code === 32;
        adv += (w * gs.fontSize + gs.tc + (isSpace ? gs.tw : 0)) * gs.th;
      }
      tm = mul([1, 0, 0, 1, adv, 0], tm);
      const endM = mul(tm, gs.ctm);
      if (text !== '') {
        this.runs.push({ x: startM[4], y: startM[5], end: endM[4], size, text, positioned: moved, estimated: gs.font?.estimated ?? true, order: this.runs.length });
      }
      moved = false;
    };
    const kern = (n: number) => {
      tm = mul([1, 0, 0, 1, (-n / 1000) * gs.fontSize * gs.th, 0], tm);
    };

    for (const tok of tokens(src)) {
      if (++this.ops > MAX_OPS) return;
      if (tok.t === 'open') {
        array = [];
        continue;
      }
      if (tok.t === 'close') {
        operands.push(array ?? []);
        array = null;
        continue;
      }
      if (array) {
        array.push(tok);
        continue;
      }
      if (tok.t !== 'op') {
        operands.push(tok);
        continue;
      }
      const op = tok.v;
      switch (op) {
        case 'q':
          if (stack.length < 64) stack.push({ ...gs });
          break;
        case 'Q':
          gs = stack.pop() ?? gs;
          break;
        case 'cm':
          gs = { ...gs, ctm: mul([num(6), num(5), num(4), num(3), num(2), num(1)], gs.ctm) };
          break;
        case 'BT':
          tm = IDENTITY;
          tlm = IDENTITY;
          moved = true;
          break;
        case 'Tf': {
          const name = operands[operands.length - 2];
          if (name && !Array.isArray(name) && name.t === 'name') gs = { ...gs, font: res.font(name.v) };
          gs = { ...gs, fontSize: num(1) };
          break;
        }
        case 'Tc':
          gs = { ...gs, tc: num(1) };
          break;
        case 'Tw':
          gs = { ...gs, tw: num(1) };
          break;
        case 'Tz':
          gs = { ...gs, th: num(1) / 100 };
          break;
        case 'TL':
          gs = { ...gs, tl: num(1) };
          break;
        case 'Ts':
          gs = { ...gs, rise: num(1) };
          break;
        case 'Td':
          moveText(num(2), num(1));
          break;
        case 'TD':
          gs = { ...gs, tl: -num(1) };
          moveText(num(2), num(1));
          break;
        case 'Tm':
          tlm = [num(6), num(5), num(4), num(3), num(2), num(1)];
          tm = tlm;
          moved = true;
          break;
        case 'T*':
          moveText(0, -gs.tl);
          break;
        case 'Tj': {
          const s = operands[operands.length - 1];
          if (s && !Array.isArray(s) && s.t === 'str') show(s.v);
          break;
        }
        case "'": {
          moveText(0, -gs.tl);
          const s = operands[operands.length - 1];
          if (s && !Array.isArray(s) && s.t === 'str') show(s.v);
          break;
        }
        case '"': {
          gs = { ...gs, tw: num(3), tc: num(2) };
          moveText(0, -gs.tl);
          const s = operands[operands.length - 1];
          if (s && !Array.isArray(s) && s.t === 'str') show(s.v);
          break;
        }
        case 'TJ': {
          const arr = operands[operands.length - 1];
          if (!Array.isArray(arr)) break;
          for (const part of arr) {
            if (part.t === 'str') show(part.v);
            else if (part.t === 'num') kern(part.v);
          }
          break;
        }
        case 'Do': {
          const name = operands[operands.length - 1];
          if (name && !Array.isArray(name) && name.t === 'name') this.form(name.v, res, gs.ctm);
          break;
        }
        default:
          break;
      }
      operands = [];
    }
  }

  /** Draw a Form XObject's text with its own resources and matrix. Images and cycles are skipped. */
  private form(name: string, res: Resources, ctm: Matrix) {
    const num = res.xobject(name);
    if (num === undefined || this.forms.includes(num) || this.forms.length >= MAX_FORM_DEPTH) return;
    const dict = this.doc.dict({ k: 'ref', v: num });
    if (!dict || this.doc.name(dict.get('Subtype')) !== 'Form') return;
    const data = this.doc.stream(num);
    if (!data) return;
    const own = this.doc.dict(dict.get('Resources'));
    const mat = this.doc.arr(dict.get('Matrix'))?.map((v) => this.doc.num(v) ?? 0);
    const matrix: Matrix = mat && mat.length === 6 ? [mat[0], mat[1], mat[2], mat[3], mat[4], mat[5]] : IDENTITY;
    this.forms.push(num);
    this.run(latin1(data), own ? new Resources(this.doc, own, this.fontCache) : res, mul(matrix, ctm));
    this.forms.pop();
  }
}

/* ------------------------------------------------------------------ line assembly */

export type TextRun = Run;

interface RunLine {
  y: number;
  size: number;
  runs: Run[];
}

/** Join one line's runs left to right, adding a space only where the gap is a real word break. */
function joinRuns(runs: Run[]): string {
  const rs = [...runs].sort((a, b) => a.x - b.x || a.order - b.order);
  let text = '';
  let prev: Run | undefined;
  for (const r of rs) {
    // Faux bold draws the same text again a hair to the right. A doubled letter drawn glyph by glyph
    // ("ss" in potassium) starts a whole glyph later, so only a near-identical start is a duplicate.
    const width = prev ? Math.max(prev.end - prev.x, 0.1) : 0;
    if (prev && r.text === prev.text && Math.abs(r.x - prev.x) < Math.min(0.3 * width, 0.15 * r.size) + 0.05) continue;
    if (prev) {
      const size = Math.max(r.size, prev.size);
      const gap = r.x - prev.end;
      const wide = gap > 0.2 * size;
      const guessed = (prev.estimated || r.estimated) && r.positioned && gap > 0.12 * size;
      if ((wide || guessed) && !/\s$/.test(text) && !/^\s/.test(r.text)) text += ' ';
    }
    text += r.text;
    prev = r;
  }
  return text;
}

const COLUMN_WORD = /^[A-Z]?[a-z]{2,}[,:]?$/;
const NOT_COLUMN_WORD = /^(high|low|normal|abnormal|final|critical|positive|negative|reactive|nonreactive|detected|ratio|index|units?|seconds|sec)[,:]?$/i;

function median(ns: number[]): number {
  const s = [...ns].sort((a, b) => a - b);
  return s.length === 0 ? 10 : s[Math.floor(s.length / 2)];
}

/**
 * Find the gutter of a two-column page: an x position that many lines have a wide gap across, where the
 * left side carries results (digits) and the right side starts with words. That is an Epic or MyChart
 * two-column result grid, or a note box beside the results. A plain table's name, value, unit and range
 * columns don't pass: the column to the right of each of their gaps starts with a number or a unit.
 */
function findGutter(lines: RunLine[], size: number): number | undefined {
  const minGap = Math.max(1.5 * size, 10);
  let left = Infinity;
  let right = -Infinity;
  for (const l of lines) {
    for (const r of l.runs) {
      left = Math.min(left, r.x);
      right = Math.max(right, r.end);
    }
  }
  const span = right - left;
  if (!Number.isFinite(span) || span < 20 * size) return undefined;
  const candidates = new Set<number>();
  for (const l of lines) {
    const rs = [...l.runs].sort((a, b) => a.x - b.x);
    for (let i = 1; i < rs.length; i++) {
      const prevEnd = Math.max(...rs.slice(0, i).map((r) => r.end));
      if (rs[i].x - prevEnd >= minGap) candidates.add(Math.round((rs[i].x - 0.5 * size) / 2) * 2);
    }
  }
  let best: { x: number; split: number } | undefined;
  for (const x of candidates) {
    if (x < left + 0.2 * span || x > left + 0.85 * span) continue;
    let split = 0;
    let digitsLeft = 0;
    let wordsRight = 0;
    for (const l of lines) {
      if (l.runs.some((r) => r.x < x - 0.5 && r.end > x + 0.5)) continue;
      const ls = l.runs.filter((r) => r.end <= x + 0.5);
      const rs = l.runs.filter((r) => r.x >= x - 0.5);
      if (ls.length === 0 || rs.length === 0) continue;
      const gapStart = Math.max(...ls.map((r) => r.end));
      const gapEnd = Math.min(...rs.map((r) => r.x));
      if (gapEnd - gapStart < minGap) continue;
      split++;
      if (/\d/.test(joinRuns(ls))) digitsLeft++;
      const first = joinRuns(rs).trim().split(/\s+/)[0] ?? '';
      if (COLUMN_WORD.test(first) && !NOT_COLUMN_WORD.test(first)) wordsRight++;
    }
    if (split < 3 || digitsLeft < 0.25 * split || wordsRight < 0.5 * split) continue;
    if (!best || split > best.split) best = { x, split };
  }
  return best?.x;
}

/**
 * Group runs into lines top to bottom. On a two-column page the columns are read one after the other
 * (left top to bottom, then right), so a value never lands beside the next column's value or note text.
 * A line that crosses the gutter (a title, a full-width sentence) ends the column block above it.
 */
export function assembleLines(runs: Run[]): string {
  const sorted = [...runs].sort((a, b) => b.y - a.y || a.order - b.order);
  const lines: RunLine[] = [];
  for (const r of sorted) {
    const line = lines[lines.length - 1];
    if (line && Math.abs(line.y - r.y) <= 0.45 * Math.max(line.size, r.size)) {
      line.runs.push(r);
      continue;
    }
    lines.push({ y: r.y, size: r.size, runs: [r] });
  }
  const gutter = findGutter(lines, median(runs.map((r) => r.size)));
  if (gutter === undefined) return lines.map((l) => joinRuns(l.runs)).join('\n');
  const out: string[] = [];
  let leftCol: string[] = [];
  let rightCol: string[] = [];
  const flush = () => {
    out.push(...leftCol, ...rightCol);
    leftCol = [];
    rightCol = [];
  };
  for (const l of lines) {
    if (l.runs.some((r) => r.x < gutter - 0.5 && r.end > gutter + 0.5)) {
      flush();
      out.push(joinRuns(l.runs));
      continue;
    }
    const ls = l.runs.filter((r) => r.end <= gutter + 0.5);
    const rs = l.runs.filter((r) => r.end > gutter + 0.5);
    if (ls.length > 0) leftCol.push(joinRuns(ls));
    if (rs.length > 0) rightCol.push(joinRuns(rs));
  }
  flush();
  return out.join('\n');
}

/* ------------------------------------------------------------------ pages */

interface PageRef {
  num: number;
  resources?: Map<string, PVal>;
}

function pageTree(doc: PdfDoc): PageRef[] {
  const roots = Array.from(doc.raw.matchAll(/\/Root\s+(\d+)\s+\d+\s+R/g));
  let catalog: Map<string, PVal> | undefined;
  for (let i = roots.length - 1; i >= 0 && !catalog; i--) catalog = doc.dict({ k: 'ref', v: Number(roots[i][1]) });
  if (!catalog) {
    const n = doc.numbers().find((k) => /\/Type\s*\/Catalog/.test(doc.body(k)));
    catalog = n === undefined ? undefined : doc.dict({ k: 'ref', v: n });
  }
  const pages: PageRef[] = [];
  const seen = new Set<number>();
  const walk = (node: PVal | undefined, inherited: Map<string, PVal> | undefined, depth: number) => {
    if (!node || node.k !== 'ref' || seen.has(node.v) || depth > 32 || pages.length >= MAX_PAGES) return;
    seen.add(node.v);
    const d = doc.dict(node);
    if (!d) return;
    const resources = doc.dict(d.get('Resources')) ?? inherited;
    const kids = doc.arr(d.get('Kids'));
    if (kids && doc.name(d.get('Type')) !== 'Page') {
      for (const kid of kids) walk(kid, resources, depth + 1);
      return;
    }
    pages.push({ num: node.v, resources });
  };
  walk(catalog?.get('Pages'), undefined, 0);
  if (pages.length > 0) return pages;
  for (const n of doc.numbers()) {
    if (pages.length >= MAX_PAGES) break;
    if (!/\/Type\s*\/Page(?![s\w])/.test(doc.body(n))) continue;
    const d = doc.dict({ k: 'ref', v: n });
    pages.push({ num: n, resources: doc.dict(d?.get('Resources')) });
  }
  return pages;
}

function pageContent(doc: PdfDoc, page: PageRef): string {
  const d = doc.dict({ k: 'ref', v: page.num });
  const contents = d?.get('Contents');
  const refs: number[] = [];
  if (contents?.k === 'ref') {
    const r = doc.resolve(contents);
    if (r?.k === 'arr') r.v.forEach((v) => (v.k === 'ref' ? refs.push(v.v) : null));
    else refs.push(contents.v);
  }
  if (contents?.k === 'arr') contents.v.forEach((v) => (v.k === 'ref' ? refs.push(v.v) : null));
  const parts: string[] = [];
  for (const n of refs) {
    const s = doc.stream(n);
    if (s) parts.push(latin1(s));
  }
  return parts.join('\n');
}

/** Pages without a usable page tree: every text-bearing stream in object order, fonts looked up file-wide. */
function looseStreams(doc: PdfDoc, cache: Map<number, FontInfo>): string {
  const merged = new Map<string, PVal>();
  const fontNames = new Map<string, PVal>();
  const xobjects = new Map<string, PVal>();
  for (const n of doc.numbers()) {
    const v = doc.value(n);
    if (v?.k !== 'dict') continue;
    const res = doc.dict(v.v.get('Resources'));
    for (const [k, f] of doc.dict(res?.get('Font'))?.entries() ?? []) if (!fontNames.has(k)) fontNames.set(k, f);
    for (const [k, x] of doc.dict(res?.get('XObject'))?.entries() ?? []) if (!xobjects.has(k)) xobjects.set(k, x);
  }
  merged.set('Font', { k: 'dict', v: fontNames });
  merged.set('XObject', { k: 'dict', v: xobjects });
  const res = new Resources(doc, merged, cache);
  const parts: string[] = [];
  for (const n of doc.numbers()) {
    if (!doc.hasStream(n)) continue;
    const body = doc.body(n);
    if (/\/Type\s*\/(ObjStm|XRef|XObject|Metadata)/.test(body) || /\/Subtype\s*\/Image/.test(body)) continue;
    const s = doc.stream(n);
    if (!s) continue;
    const src = latin1(s);
    if (!/\bBT\b/.test(src) || !/\bET\b/.test(src)) continue;
    const it = new Interpreter(doc, cache);
    it.run(src, res, IDENTITY);
    parts.push(assembleLines(it.runs));
  }
  return parts.join('\n');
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
    const doc = new PdfDoc(raw);
    const cache = new Map<number, FontInfo>();
    const pages = pageTree(doc);
    const parts: string[] = [];
    for (const page of pages) {
      const src = pageContent(doc, page);
      if (src === '') continue;
      const it = new Interpreter(doc, cache);
      it.run(src, new Resources(doc, page.resources, cache), IDENTITY);
      parts.push(assembleLines(it.runs));
    }
    let text = clean(parts.join('\n'));
    if (text.length < 20) text = clean(looseStreams(doc, cache));
    const quality = judge(text);
    if (quality === 'none') return { text, quality, reason: 'No readable text was found. A scanned or photographed report has no text layer.' };
    if (quality === 'poor') return { text, quality, reason: 'The text in this PDF came out garbled.' };
    return { text, quality };
  } catch {
    return { text: '', quality: 'none', reason: "This PDF couldn't be read." };
  }
}
