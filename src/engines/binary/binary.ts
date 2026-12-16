/** Binary representation engine (pure). Unsigned integers and ASCII only. */

export type Bit = 0 | 1;

/** Positional weights, most significant first. width=4 -> [8,4,2,1] */
export function weights(width: number): number[] {
  return Array.from({ length: width }, (_, i) => 2 ** (width - 1 - i));
}

export function bitsToValue(bits: readonly Bit[]): number {
  return bits.reduce<number>((acc, b) => acc * 2 + b, 0);
}

export function valueToBits(value: number, width: number): Bit[] {
  if (!Number.isInteger(value) || value < 0 || value >= 2 ** width)
    throw new RangeError('Value does not fit');
  return Array.from({ length: width }, (_, i) => ((value >> (width - 1 - i)) & 1) as Bit);
}

/** Contribution of each switched-on bit to the decimal value (for visual explanation). */
export function contributions(bits: readonly Bit[]): number[] {
  const w = weights(bits.length);
  return bits.map((b, i) => (b ? w[i]! : 0));
}

export function bitsToString(bits: readonly Bit[]): string {
  return bits.join('');
}

export function stringToBits(s: string): Bit[] | null {
  if (!/^[01]+$/.test(s)) return null;
  return [...s].map((c) => (c === '1' ? 1 : 0));
}

export interface Addition {
  width: number;
  a: number;
  b: number;
  /** Sum bits modulo 2^width, most significant first. */
  sumBits: Bit[];
  /** carries[j] = carry OUT of column j (j = 0 is the most significant column); carries[width] = 0 (no carry into the LSB). */
  carries: Bit[];
  /** True when the true sum does not fit in `width` bits. */
  overflow: boolean;
  /** Stored (wrapped) result. */
  stored: number;
}

/** Column-by-column unsigned addition with carries. */
export function addBinary(a: number, b: number, width: number): Addition {
  const A = valueToBits(a, width);
  const B = valueToBits(b, width);
  const sumBits: Bit[] = new Array(width).fill(0);
  const carries: Bit[] = new Array(width + 1).fill(0);
  let carry: Bit = 0;
  for (let col = width - 1; col >= 0; col--) {
    const total = A[col]! + B[col]! + carry;
    sumBits[col] = (total % 2) as Bit;
    carry = (total >= 2 ? 1 : 0) as Bit;
    carries[col] = carry;
  }
  return { width, a, b, sumBits, carries, overflow: a + b >= 2 ** width, stored: bitsToValue(sumBits) };
}

export function wouldOverflow(a: number, b: number, width: number): boolean {
  return a + b >= 2 ** width;
}

/** ASCII (7-bit) character <-> 8-bit group. */
export function charToByte(ch: string): Bit[] {
  const code = ch.charCodeAt(0);
  if (code > 127) throw new RangeError('ASCII only');
  return valueToBits(code, 8);
}

export function encodeAscii(text: string): Bit[][] {
  return [...text].map(charToByte);
}

export function decodeAscii(bytes: readonly (readonly Bit[])[]): string {
  return bytes.map((b) => String.fromCharCode(bitsToValue(b))).join('');
}

/** ASCII reference rows shown to the player (printable letters and digits only). */
export function asciiReference(): { char: string; code: number; bits: string }[] {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return [...chars].map((c) => ({ char: c, code: c.charCodeAt(0), bits: bitsToString(charToByte(c)) }));
}
