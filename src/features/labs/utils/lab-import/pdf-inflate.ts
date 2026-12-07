/**
 * A small, defensive DEFLATE (RFC 1951) decoder for PDF FlateDecode streams.
 * Accepts a zlib wrapper (RFC 1950) or raw deflate. Every failure returns null; it never throws.
 */

const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/** Hard ceiling on output so a hostile stream cannot exhaust memory. */
const MAX_OUT = 32 * 1024 * 1024;

class Fail extends Error {}

interface Huffman {
  counts: Uint16Array;
  symbols: Uint16Array;
}

function buildHuffman(lengths: ArrayLike<number>, n: number): Huffman {
  const counts = new Uint16Array(16);
  for (let i = 0; i < n; i++) counts[lengths[i]]++;
  counts[0] = 0;
  let left = 1;
  for (let len = 1; len < 16; len++) {
    left <<= 1;
    left -= counts[len];
    if (left < 0) throw new Fail('oversubscribed');
  }
  const offs = new Uint16Array(16);
  for (let len = 1; len < 15; len++) offs[len + 1] = offs[len] + counts[len];
  const symbols = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    if (lengths[i] !== 0) symbols[offs[lengths[i]]++] = i;
  }
  return { counts, symbols };
}

class Reader {
  pos = 0;
  bit = 0;
  bitCount = 0;
  constructor(readonly src: Uint8Array) {}

  bits(need: number): number {
    let val = this.bit;
    while (this.bitCount < need) {
      if (this.pos >= this.src.length) throw new Fail('eof');
      val |= this.src[this.pos++] << this.bitCount;
      this.bitCount += 8;
    }
    this.bit = val >>> need;
    this.bitCount -= need;
    return val & ((1 << need) - 1);
  }

  decode(h: Huffman): number {
    let code = 0;
    let first = 0;
    let index = 0;
    for (let len = 1; len < 16; len++) {
      code |= this.bits(1);
      const count = h.counts[len];
      if (code - count < first) return h.symbols[index + (code - first)];
      index += count;
      first += count;
      first <<= 1;
      code <<= 1;
    }
    throw new Fail('bad code');
  }
}

class Output {
  buf = new Uint8Array(1 << 16);
  len = 0;

  ensure(extra: number) {
    if (this.len + extra <= this.buf.length) return;
    if (this.len + extra > MAX_OUT) throw new Fail('too big');
    let size = this.buf.length * 2;
    while (size < this.len + extra) size *= 2;
    const next = new Uint8Array(Math.min(size, MAX_OUT));
    next.set(this.buf.subarray(0, this.len));
    this.buf = next;
  }

  push(b: number) {
    this.ensure(1);
    this.buf[this.len++] = b;
  }
}

let fixedLit: Huffman | undefined;
let fixedDist: Huffman | undefined;

function fixedTables(): [Huffman, Huffman] {
  if (fixedLit && fixedDist) return [fixedLit, fixedDist];
  const l = new Uint8Array(288);
  for (let i = 0; i < 144; i++) l[i] = 8;
  for (let i = 144; i < 256; i++) l[i] = 9;
  for (let i = 256; i < 280; i++) l[i] = 7;
  for (let i = 280; i < 288; i++) l[i] = 8;
  const d = new Uint8Array(30).fill(5);
  fixedLit = buildHuffman(l, 288);
  fixedDist = buildHuffman(d, 30);
  return [fixedLit, fixedDist];
}

function dynamicTables(r: Reader): [Huffman, Huffman] {
  const nlen = r.bits(5) + 257;
  const ndist = r.bits(5) + 1;
  const ncode = r.bits(4) + 4;
  if (nlen > 286 || ndist > 30) throw new Fail('bad counts');
  const cl = new Uint8Array(19);
  for (let i = 0; i < ncode; i++) cl[CL_ORDER[i]] = r.bits(3);
  const clh = buildHuffman(cl, 19);
  const lengths = new Uint8Array(nlen + ndist);
  let i = 0;
  while (i < nlen + ndist) {
    const sym = r.decode(clh);
    if (sym < 16) {
      lengths[i++] = sym;
      continue;
    }
    let rep = 0;
    let val = 0;
    if (sym === 16) {
      if (i === 0) throw new Fail('repeat without length');
      val = lengths[i - 1];
      rep = 3 + r.bits(2);
    } else if (sym === 17) {
      rep = 3 + r.bits(3);
    } else {
      rep = 11 + r.bits(7);
    }
    if (i + rep > nlen + ndist) throw new Fail('too many lengths');
    while (rep-- > 0) lengths[i++] = val;
  }
  if (lengths[256] === 0) throw new Fail('no end code');
  return [buildHuffman(lengths.subarray(0, nlen), nlen), buildHuffman(lengths.subarray(nlen), ndist)];
}

function codes(r: Reader, out: Output, lit: Huffman, dist: Huffman) {
  for (;;) {
    const sym = r.decode(lit);
    if (sym < 256) {
      out.push(sym);
      continue;
    }
    if (sym === 256) return;
    const li = sym - 257;
    if (li >= 29) throw new Fail('bad length');
    const len = LEN_BASE[li] + r.bits(LEN_EXTRA[li]);
    const di = r.decode(dist);
    if (di >= 30) throw new Fail('bad distance');
    const d = DIST_BASE[di] + r.bits(DIST_EXTRA[di]);
    if (d > out.len) throw new Fail('distance too far');
    out.ensure(len);
    for (let k = 0; k < len; k++) {
      out.buf[out.len] = out.buf[out.len - d];
      out.len++;
    }
  }
}

function stored(r: Reader, out: Output) {
  r.bit = 0;
  r.bitCount = 0;
  const s = r.src;
  if (r.pos + 4 > s.length) throw new Fail('eof');
  const len = s[r.pos] | (s[r.pos + 1] << 8);
  const nlen = s[r.pos + 2] | (s[r.pos + 3] << 8);
  r.pos += 4;
  if (len !== (~nlen & 0xffff)) throw new Fail('stored length');
  if (r.pos + len > s.length) throw new Fail('eof');
  out.ensure(len);
  out.buf.set(s.subarray(r.pos, r.pos + len), out.len);
  out.len += len;
  r.pos += len;
}

function inflateRaw(src: Uint8Array, start: number): Uint8Array {
  const r = new Reader(src);
  r.pos = start;
  const out = new Output();
  let last = 0;
  while (!last) {
    last = r.bits(1);
    const type = r.bits(2);
    if (type === 0) stored(r, out);
    else if (type === 1) codes(r, out, ...fixedTables());
    else if (type === 2) codes(r, out, ...dynamicTables(r));
    else throw new Fail('bad block type');
  }
  return out.buf.slice(0, out.len);
}

function hasZlibHeader(src: Uint8Array): boolean {
  if (src.length < 2) return false;
  const cmf = src[0];
  const flg = src[1];
  return (cmf & 0x0f) === 8 && (cmf >> 4) <= 7 && ((cmf << 8) | flg) % 31 === 0 && (flg & 0x20) === 0;
}

/** Decompress a Flate stream. Returns null on any malformed or oversized input. */
export function inflate(src: Uint8Array): Uint8Array | null {
  try {
    return inflateRaw(src, hasZlibHeader(src) ? 2 : 0);
  } catch {
    return null;
  }
}

/** Total decompressed bytes allowed for one PDF, across every stream. */
export const MAX_TOTAL_INFLATED = 40 * 1024 * 1024;

/** A per-file budget: each inflate charges it, and once spent every further inflate returns null. */
export class InflateBudget {
  used = 0;
  constructor(readonly limit = MAX_TOTAL_INFLATED) {}
  inflate(src: Uint8Array): Uint8Array | null {
    if (this.used >= this.limit) return null;
    const out = inflate(src);
    if (!out) return null;
    this.used += out.length;
    if (this.used > this.limit) return null;
    return out;
  }
}

export interface PredictorParms {
  predictor: number;
  colors: number;
  bitsPerComponent: number;
  columns: number;
}

/** Read /DecodeParms values from a stream dictionary. Missing values take the PDF defaults. */
export function readDecodeParms(dict: string): PredictorParms {
  const parms = /\/DecodeParms\s*(?:\[\s*)?<<([\s\S]*?)>>/.exec(dict)?.[1] ?? '';
  const num = (key: string, fallback: number) => {
    const v = new RegExp(`/${key}\\s+(\\d+)`).exec(parms)?.[1];
    return v === undefined ? fallback : Number(v);
  };
  return { predictor: num('Predictor', 1), colors: num('Colors', 1), bitsPerComponent: num('BitsPerComponent', 8), columns: num('Columns', 1) };
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Undo a PNG (10-15) or TIFF (2) predictor applied before Flate compression. Predictor 1 or none
 * returns the input. Returns null on parameters that make no sense.
 */
export function decodePredictor(bytes: Uint8Array, parms: PredictorParms): Uint8Array | null {
  const { predictor, colors, bitsPerComponent: bpc, columns } = parms;
  if (predictor <= 1) return bytes;
  if (colors < 1 || colors > 32 || columns < 1 || columns > 1 << 20 || ![1, 2, 4, 8, 16].includes(bpc)) return null;
  const bpp = Math.max(1, Math.ceil((colors * bpc) / 8));
  const rowLen = Math.ceil((colors * bpc * columns) / 8);
  if (predictor === 2) {
    if (bpc !== 8) return bytes;
    const out = bytes.slice();
    for (let row = 0; row + rowLen <= out.length; row += rowLen) {
      for (let i = bpp; i < rowLen; i++) out[row + i] = (out[row + i] + out[row + i - bpp]) & 0xff;
    }
    return out;
  }
  if (predictor < 10 || predictor > 15) return null;
  const stride = rowLen + 1;
  const rows = Math.floor(bytes.length / stride);
  const out = new Uint8Array(rows * rowLen);
  let prev = new Uint8Array(rowLen);
  for (let r = 0; r < rows; r++) {
    const type = bytes[r * stride];
    const cur = out.subarray(r * rowLen, (r + 1) * rowLen);
    const src = bytes.subarray(r * stride + 1, (r + 1) * stride);
    for (let i = 0; i < rowLen; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0;
      const b = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      let v = src[i];
      if (type === 1) v += a;
      else if (type === 2) v += b;
      else if (type === 3) v += (a + b) >> 1;
      else if (type === 4) v += paeth(a, b, c);
      else if (type !== 0) return null;
      cur[i] = v & 0xff;
    }
    prev = cur;
  }
  return out;
}
