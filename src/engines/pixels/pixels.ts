/** Pixel & colour representation engine (pure). */

/** A grid is an array of rows; each cell is 0 (dark) or 1 (lit). */
export type Grid = (0 | 1)[][];

export function blankGrid(size: number): Grid {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => 0 as 0 | 1));
}

export function cloneGrid(g: Grid): Grid {
  return g.map((r) => [...r]);
}

export function parsePattern(rows: string[]): Grid {
  return rows.map((r) => [...r].map((c) => (c === '#' ? 1 : 0)));
}

export function rowToString(row: readonly (0 | 1)[]): string {
  return row.join('');
}

export function gridToRows(g: Grid): string[] {
  return g.map(rowToString);
}

/** Parse "01101001" into a row; returns null unless it is exactly `size` binary digits. */
export function stringToRow(s: string, size: number): (0 | 1)[] | null {
  if (s.length !== size || !/^[01]+$/.test(s)) return null;
  return [...s].map((c) => (c === '1' ? 1 : 0));
}

export function rowsToGrid(rows: string[], size: number): Grid | null {
  const out: Grid = [];
  for (const r of rows) {
    const row = stringToRow(r, size);
    if (!row) return null;
    out.push(row);
  }
  return out.length === size ? out : null;
}

export function gridsEqual(a: Grid, b: Grid): boolean {
  return (
    a.length === b.length &&
    a.every((row, y) => row.length === b[y]!.length && row.every((v, x) => v === b[y]![x]))
  );
}

export function diffCount(a: Grid, b: Grid): number {
  let n = 0;
  for (let y = 0; y < a.length; y++) for (let x = 0; x < a[y]!.length; x++) if (a[y]![x] !== b[y]?.[x]) n++;
  return n;
}

export function toggleRow(g: Grid, y: number, value?: 0 | 1): Grid {
  const out = cloneGrid(g);
  const row = out[y]!;
  const target = value ?? ((row.every((v) => v === 1) ? 0 : 1) as 0 | 1);
  out[y] = row.map(() => target);
  return out;
}

export function invertRow(g: Grid, y: number): Grid {
  const out = cloneGrid(g);
  out[y] = out[y]!.map((v) => (v ^ 1) as 0 | 1);
  return out;
}

// ---------------------------------------------------------------- colours

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export const clampChannel = (v: number): number =>
  Math.max(0, Math.min(255, Math.round(Number.isFinite(v) ? v : 0)));

export function rgbEqual(a: Rgb, b: Rgb): boolean {
  return a.r === b.r && a.g === b.g && a.b === b.b;
}

export function rgbWithin(a: Rgb, b: Rgb, tol: number): boolean {
  return Math.abs(a.r - b.r) <= tol && Math.abs(a.g - b.g) <= tol && Math.abs(a.b - b.b) <= tol;
}

export function rgbToHex({ r, g, b }: Rgb): string {
  return '#' + [r, g, b].map((v) => clampChannel(v).toString(16).padStart(2, '0')).join('');
}

export type Level = 'none' | 'low' | 'medium' | 'high' | 'full';

/** Text label for a channel value so colour is never the only cue. */
export function levelOf(v: number): Level {
  if (v <= 10) return 'none';
  if (v <= 85) return 'low';
  if (v <= 170) return 'medium';
  if (v < 245) return 'high';
  return 'full';
}

export function describeRgb(c: Rgb): string {
  return `red ${levelOf(c.r)}, green ${levelOf(c.g)}, blue ${levelOf(c.b)}`;
}

/** Binary-encoded channel (8 bits) -> value. */
export function binaryChannel(bits: string): number {
  if (!/^[01]{8}$/.test(bits)) throw new RangeError('A channel is exactly 8 binary digits');
  return parseInt(bits, 2);
}

export function channelToBinary(v: number): string {
  return clampChannel(v).toString(2).padStart(8, '0');
}

/** Additive mixing colours taught in the game. */
export const NAMED_COLOURS: Record<string, Rgb> = {
  red: { r: 255, g: 0, b: 0 },
  green: { r: 0, g: 255, b: 0 },
  blue: { r: 0, g: 0, b: 255 },
  yellow: { r: 255, g: 255, b: 0 },
  cyan: { r: 0, g: 255, b: 255 },
  magenta: { r: 255, g: 0, b: 255 },
  white: { r: 255, g: 255, b: 255 },
  black: { r: 0, g: 0, b: 0 },
};
