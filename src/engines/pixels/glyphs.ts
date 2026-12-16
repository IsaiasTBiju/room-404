import { type Grid, parsePattern } from './pixels';

/** Meaningful pixel art used by the pixel challenges ('#' = lit pixel). */
export const ICONS: Record<string, { size: number; label: string; rows: string[] }> = {
  // 3x3
  plus3: { size: 3, label: 'a plus sign', rows: ['.#.', '###', '.#.'] },
  corner3: { size: 3, label: 'a corner bracket', rows: ['###', '#..', '#..'] },
  // 4x4
  arrow4: { size: 4, label: 'an up arrow', rows: ['.##.', '####', '.##.', '.##.'] },
  tick4: { size: 4, label: 'a tick mark', rows: ['...#', '..#.', '#.#.', '.#..'] },
  lock4: { size: 4, label: 'a padlock', rows: ['.##.', '#..#', '####', '####'] },
  ring4: { size: 4, label: 'a power ring', rows: ['.##.', '#..#', '#..#', '.##.'] },
  // 5x5
  key5: { size: 5, label: 'a key', rows: ['.###.', '.#.#.', '.###.', '..#..', '..##.'] },
  lock5: { size: 5, label: 'a padlock', rows: ['.###.', '#...#', '#####', '##.##', '#####'] },
  arrow5: { size: 5, label: 'a right arrow', rows: ['..#..', '...#.', '#####', '...#.', '..#..'] },
  heart5: { size: 5, label: 'a heart', rows: ['.#.#.', '#####', '#####', '.###.', '..#..'] },
  monitor5: { size: 5, label: 'a computer monitor', rows: ['#####', '#...#', '#...#', '#####', '.###.'] },
  power5: { size: 5, label: 'a power symbol', rows: ['..#..', '#.#.#', '#.#.#', '#...#', '.###.'] },
  // 8x8
  key8: {
    size: 8,
    label: 'a key',
    rows: ['..####..', '.##..##.', '.##..##.', '..####..', '...##...', '...###..', '...##...', '...###..'],
  },
  lock8: {
    size: 8,
    label: 'a padlock',
    rows: ['..####..', '.##..##.', '.##..##.', '########', '###..###', '###..###', '########', '########'],
  },
  door8: {
    size: 8,
    label: 'an exit door',
    rows: ['.######.', '.#....#.', '.#....#.', '.#....#.', '.#..#.#.', '.#....#.', '.#....#.', '########'],
  },
};

/** 8x8 digits for "access clue" images. Each glyph is 8 rows of 8 columns. */
export const DIGITS: Record<string, string[]> = {
  '0': ['..####..', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '..####..'],
  '1': ['...##...', '..###...', '...##...', '...##...', '...##...', '...##...', '...##...', '..####..'],
  '2': ['..####..', '.##..##.', '......##', '.....##.', '....##..', '...##...', '..##....', '.######.'],
  '3': ['..####..', '.##..##.', '.....##.', '...###..', '.....##.', '.....##.', '.##..##.', '..####..'],
  '4': ['....##..', '...###..', '..####..', '.##.##..', '.######.', '....##..', '....##..', '....##..'],
  '5': ['.######.', '.##.....', '.##.....', '.#####..', '.....##.', '.....##.', '.##..##.', '..####..'],
  '6': ['..####..', '.##.....', '.##.....', '.#####..', '.##..##.', '.##..##.', '.##..##.', '..####..'],
  '7': ['.######.', '.....##.', '....##..', '...##...', '...##...', '..##....', '..##....', '..##....'],
  '8': ['..####..', '.##..##.', '.##..##.', '..####..', '.##..##.', '.##..##.', '.##..##.', '..####..'],
  '9': ['..####..', '.##..##.', '.##..##.', '..#####.', '.....##.', '.....##.', '.....##.', '..####..'],
};

export function iconGrid(key: string): Grid {
  const icon = ICONS[key];
  if (!icon) throw new Error(`Unknown icon ${key}`);
  return parsePattern(icon.rows);
}

export function digitGrid(d: string): Grid {
  const rows = DIGITS[d];
  if (!rows) throw new Error(`Unknown digit ${d}`);
  return parsePattern(rows);
}

export function iconsOfSize(size: number): string[] {
  return Object.entries(ICONS)
    .filter(([, v]) => v.size === size)
    .map(([k]) => k);
}
