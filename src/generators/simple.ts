import {
  type Bit,
  addBinary,
  bitsToString,
  encodeAscii,
  valueToBits,
  wouldOverflow,
} from '@/engines/binary/binary';
import { DIGITS, digitGrid, iconGrid } from '@/engines/pixels/glyphs';
import { type Grid, type Rgb, NAMED_COLOURS, channelToBinary, gridToRows } from '@/engines/pixels/pixels';
import { Rng } from '@/utils/rng';
import { worstCaseComparisons } from '@/engines/search/search';

// ------------------------------------------------------------------ binary

const popcount = (v: number) => v.toString(2).split('1').length - 1;

export function generateSetValue(seed: string, min: number, max: number): number {
  const rng = new Rng(seed);
  for (let i = 0; i < 100; i++) {
    const v = rng.int(min, max);
    if (v !== 8 && v !== 4) return v; // avoid single-weight targets
  }
  return 11;
}

export interface ConvertRound {
  direction: 'toBinary' | 'toDecimal';
  value: number;
  showWeights: boolean;
}

export function generateConvert(seed: string, rounds: number): ConvertRound[] {
  const rng = new Rng(seed);
  const out: ConvertRound[] = [];
  const used = new Set<number>();
  for (let i = 0; i < rounds; i++) {
    let v = 0;
    for (let g = 0; g < 200; g++) {
      v = rng.int(21, 234);
      if (popcount(v) >= 3 && popcount(v) <= 6 && !used.has(v)) break;
    }
    used.add(v);
    out.push({ direction: i % 2 === 0 ? 'toBinary' : 'toDecimal', value: v, showWeights: i < 2 });
  }
  return out;
}

export interface AddInstance {
  a: number;
  b: number;
  width: 4;
}

export function generateAdd(seed: string): AddInstance {
  const rng = new Rng(seed);
  for (let i = 0; i < 500; i++) {
    const a = rng.int(3, 12);
    const b = rng.int(3, 12);
    if (wouldOverflow(a, b, 4)) continue;
    const r = addBinary(a, b, 4);
    const carries = r.carries.slice(1, 4).filter((c) => c === 1).length;
    if (carries >= 2) return { a, b, width: 4 };
  }
  return { a: 6, b: 7, width: 4 };
}

export interface OverflowRound {
  a: number;
  b: number;
}

export function generateOverflow(seed: string, rounds: number): OverflowRound[] {
  const rng = new Rng(seed);
  const out: OverflowRound[] = [];
  for (let i = 0; i < rounds; i++) {
    const wantOverflow = i % 2 === 0 ? true : false;
    for (let g = 0; g < 500; g++) {
      const a = rng.int(5, 15);
      const b = rng.int(3, 15);
      if (wouldOverflow(a, b, 4) === wantOverflow) {
        out.push({ a, b });
        break;
      }
    }
  }
  return rng.shuffle(out);
}

export interface AsciiInstance {
  /** The bytes shown to the player. The text is derived by decoding them. */
  bytes: Bit[][];
}

export function generateAscii(seed: string, words: string[]): AsciiInstance {
  const rng = new Rng(seed);
  return { bytes: encodeAscii(rng.pick(words)) };
}

// ------------------------------------------------------------------ pixels

export interface PaintInstance {
  iconKey: string;
  size: number;
  target: Grid;
}

export function generatePaint(seed: string, size: number, icons: string[]): PaintInstance {
  const rng = new Rng(seed);
  const iconKey = rng.pick(icons);
  return { iconKey, size, target: iconGrid(iconKey) };
}

export interface DecodeInstance {
  /** Binary rows shown to the player ("raw display memory"). */
  rows: string[];
  /** Digit shown by the image: asked at the end. */
  digit: string;
}

export function generateDecode(seed: string): DecodeInstance {
  const rng = new Rng(seed);
  const digit = String(rng.int(1, 9));
  return { rows: gridToRows(digitGrid(digit)), digit };
}

export const DIGIT_KEYS = Object.keys(DIGITS);

export type RgbRound =
  | { type: 'numbers'; target: Rgb }
  | { type: 'named'; name: string }
  | { type: 'swatch'; target: Rgb; tolerance: number };

export function generateRgbMix(seed: string): RgbRound[] {
  const rng = new Rng(seed);
  const levels = [0, 64, 128, 192, 255];
  const numbers: Rgb = {
    r: rng.pick([0, 64, 128, 255]),
    g: rng.pick([0, 96, 160, 255]),
    b: rng.pick([0, 32, 128, 255]),
  };
  const name = rng.pick(['yellow', 'cyan', 'magenta', 'white']);
  const swatch: Rgb = {
    r: rng.pick(levels),
    g: rng.pick(levels),
    b: rng.pick(levels),
  };
  // ensure the swatch is not black/white-trivial
  if (swatch.r === swatch.g && swatch.g === swatch.b) swatch.b = 0;
  return [
    { type: 'numbers', target: numbers },
    { type: 'named', name },
    { type: 'swatch', target: swatch, tolerance: 40 },
  ];
}

export function namedColour(name: string): Rgb {
  const c = NAMED_COLOURS[name];
  if (!c) throw new Error(`Unknown colour ${name}`);
  return c;
}

export interface RgbDecodeInstance {
  /** Binary text for each channel (displayed). */
  bits: { r: string; g: string; b: string };
}

export function generateRgbDecode(seed: string): RgbDecodeInstance {
  const rng = new Rng(seed);
  const ch = () => channelToBinary(rng.int(12, 243));
  return { bits: { r: ch(), g: ch(), b: ch() } };
}

// ------------------------------------------------------------------ search

export interface SearchInstance {
  n: number;
  limit: number;
  /** Hidden record number. Not persisted. */
  target: number;
}

export function generateSearch(seed: string, n: number): SearchInstance {
  const rng = new Rng(seed);
  let target = rng.int(1, n);
  // Avoid the very first midpoint and the extremes so the lesson is not accidental
  const mid = Math.floor((1 + n) / 2);
  for (let i = 0; i < 20 && (target === mid || target === 1 || target === n); i++) target = rng.int(1, n);
  return { n, limit: worstCaseComparisons(n), target };
}

export { valueToBits, bitsToString };
