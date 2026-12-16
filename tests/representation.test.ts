import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  addBinary,
  asciiReference,
  bitsToValue,
  contributions,
  decodeAscii,
  encodeAscii,
  stringToBits,
  valueToBits,
  weights,
  wouldOverflow,
} from '@/engines/binary/binary';
import { DIGITS, ICONS, digitGrid, iconGrid } from '@/engines/pixels/glyphs';
import {
  binaryChannel,
  channelToBinary,
  diffCount,
  gridsEqual,
  gridToRows,
  invertRow,
  levelOf,
  rgbToHex,
  rgbWithin,
  rowsToGrid,
  stringToRow,
  toggleRow,
} from '@/engines/pixels/pixels';
import {
  applyGuess,
  initialSearch,
  linearComparisons,
  midpoint,
  optimalComparisons,
  outcome,
  replay,
  worstCaseComparisons,
} from '@/engines/search/search';

describe('binary representation', () => {
  it('positional weights', () => {
    expect(weights(4)).toEqual([8, 4, 2, 1]);
    expect(weights(8)).toEqual([128, 64, 32, 16, 8, 4, 2, 1]);
  });
  it('round-trips value <-> bits (property)', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 255 }), (v) => bitsToValue(valueToBits(v, 8)) === v));
    expect(() => valueToBits(16, 4)).toThrow();
    expect(valueToBits(10, 4)).toEqual([1, 0, 1, 0]);
  });
  it('contributions add up to the value', () => {
    expect(contributions([1, 0, 1, 1]).reduce((a, b) => a + b, 0)).toBe(11);
  });
  it('parses binary strings safely', () => {
    expect(stringToBits('1011')).toEqual([1, 0, 1, 1]);
    expect(stringToBits('10a1')).toBeNull();
    expect(stringToBits('')).toBeNull();
  });
  it('adds with carries', () => {
    const r = addBinary(0b0110, 0b0111, 4); // 6 + 7 = 13
    expect(r.sumBits).toEqual([1, 1, 0, 1]);
    expect(r.carries).toEqual([0, 1, 1, 0, 0]);
    expect(r.overflow).toBe(false);
  });
  it('detects unsigned overflow and wraps', () => {
    const r = addBinary(12, 7, 4); // 19 -> overflow, stored 3
    expect(r.overflow).toBe(true);
    expect(r.stored).toBe(3);
    expect(r.carries[0]).toBe(1);
    expect(wouldOverflow(8, 8, 4)).toBe(true);
    expect(wouldOverflow(8, 7, 4)).toBe(false);
  });
  it('addition matches arithmetic for all 4-bit pairs', () => {
    for (let a = 0; a < 16; a++)
      for (let b = 0; b < 16; b++) {
        const r = addBinary(a, b, 4);
        expect(r.stored).toBe((a + b) % 16);
        expect(r.overflow).toBe(a + b >= 16);
      }
  });
  it('ASCII encode/decode', () => {
    expect(decodeAscii(encodeAscii('EXIT'))).toBe('EXIT');
    expect(encodeAscii('A')[0]).toEqual([0, 1, 0, 0, 0, 0, 0, 1]);
    expect(asciiReference().find((r) => r.char === 'K')!.bits).toBe('01001011');
  });
});

describe('pixels and colours', () => {
  it('all glyphs have consistent dimensions', () => {
    for (const [k, icon] of Object.entries(ICONS)) {
      expect(icon.rows, k).toHaveLength(icon.size);
      for (const r of icon.rows) expect(r.length, k).toBe(icon.size);
      expect(
        iconGrid(k)
          .flat()
          .some((v) => v === 1),
      ).toBe(true);
    }
    for (const [d, rows] of Object.entries(DIGITS)) {
      expect(rows, d).toHaveLength(8);
      for (const r of rows) expect(r.length, d).toBe(8);
    }
  });
  it('row encoding round-trips', () => {
    const g = digitGrid('7');
    expect(rowsToGrid(gridToRows(g), 8)).toEqual(g);
    expect(stringToRow('0110', 4)).toEqual([0, 1, 1, 0]);
    expect(stringToRow('011', 4)).toBeNull();
    expect(stringToRow('01x0', 4)).toBeNull();
  });
  it('compares grids', () => {
    const a = iconGrid('key5');
    const b = toggleRow(a, 0, 0);
    expect(gridsEqual(a, a)).toBe(true);
    expect(gridsEqual(a, b)).toBe(false);
    expect(diffCount(a, b)).toBe(3);
    expect(gridsEqual(invertRow(invertRow(a, 2), 2), a)).toBe(true);
  });
  it('digit images are all distinct', () => {
    const rows = Object.values(DIGITS).map((r) => r.join(''));
    expect(new Set(rows).size).toBe(rows.length);
  });
  it('rgb helpers', () => {
    expect(rgbToHex({ r: 255, g: 128, b: 0 })).toBe('#ff8000');
    expect(rgbWithin({ r: 100, g: 100, b: 100 }, { r: 110, g: 90, b: 100 }, 10)).toBe(true);
    expect(rgbWithin({ r: 100, g: 100, b: 100 }, { r: 120, g: 90, b: 100 }, 10)).toBe(false);
    expect(binaryChannel('10110000')).toBe(176);
    expect(channelToBinary(176)).toBe('10110000');
    expect(() => binaryChannel('101')).toThrow();
    expect(levelOf(0)).toBe('none');
    expect(levelOf(255)).toBe('full');
  });
});

describe('binary search', () => {
  it('worst-case comparison counts', () => {
    expect(worstCaseComparisons(16)).toBe(5);
    expect(worstCaseComparisons(100)).toBe(7);
    expect(worstCaseComparisons(1_000_000)).toBe(20);
    expect(worstCaseComparisons(1)).toBe(1);
  });
  it('updates the interval and feedback', () => {
    let s = initialSearch(100);
    s = applyGuess(s, 50, 73);
    expect(s.guesses[0]!.feedback).toBe('higher');
    expect([s.lo, s.hi]).toEqual([51, 100]);
    s = applyGuess(s, 75, 73);
    expect(s.guesses[1]!.feedback).toBe('lower');
    expect([s.lo, s.hi]).toEqual([51, 74]);
  });
  it('counts the successful comparison exactly once', () => {
    let s = initialSearch(16);
    s = applyGuess(s, 8, 8);
    expect(s.found).toBe(true);
    expect(s.guesses).toHaveLength(1);
    expect(outcome(s, 5)).toBe('won');
  });
  it('optimal strategy never exceeds the limit (every target, several sizes)', () => {
    for (const n of [16, 100, 1000]) {
      const limit = worstCaseComparisons(n);
      for (let t = 1; t <= n; t++) expect(optimalComparisons(n, t)).toBeLessThanOrEqual(limit);
    }
  });
  it('handles one million records without enumerating them', () => {
    const limit = worstCaseComparisons(1_000_000);
    for (const t of [1, 2, 999_999, 1_000_000, 500_000, 123_457]) {
      expect(optimalComparisons(1_000_000, t)).toBeLessThanOrEqual(limit);
    }
    expect(linearComparisons(123_457)).toBe(123_457);
  });
  it('enforces the attempt limit', () => {
    let s = initialSearch(16);
    for (const g of [1, 2, 3, 4, 5]) s = applyGuess(s, g, 16);
    expect(outcome(s, 5)).toBe('lost');
    expect(() => applyGuess(initialSearch(16), 17, 3)).toThrow();
    expect(() => applyGuess(initialSearch(16), 0, 3)).toThrow();
  });
  it('replays saved guesses', () => {
    const s = replay(100, 73, [50, 75, 62, 999, 70]);
    expect(s.guesses.map((g) => g.value)).toEqual([50, 75, 62, 70]);
  });
  it('midpoint', () => {
    expect(midpoint(1, 100)).toBe(50);
    expect(midpoint(51, 100)).toBe(75);
  });
});
