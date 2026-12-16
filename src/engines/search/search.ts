/** Binary search engine (pure). Records are numbered 1..n. */

/** Worst-case comparisons for a successful binary search over n sorted items: floor(log2 n) + 1. */
export function worstCaseComparisons(n: number): number {
  if (n < 1) return 0;
  return Math.floor(Math.log2(n)) + 1;
}

export type Feedback = 'higher' | 'lower' | 'found';

export interface Guess {
  value: number;
  feedback: Feedback;
}

export interface SearchState {
  n: number;
  lo: number;
  hi: number;
  guesses: Guess[];
  found: boolean;
}

export function initialSearch(n: number): SearchState {
  return { n, lo: 1, hi: n, guesses: [], found: false };
}

export function midpoint(lo: number, hi: number): number {
  return Math.floor((lo + hi) / 2);
}

export function remaining(s: SearchState): number {
  return s.found ? 1 : Math.max(0, s.hi - s.lo + 1);
}

/**
 * Apply one comparison. Each guess (including the final successful one) counts as exactly one comparison.
 * Returns a new state. Invalid guesses (outside 1..n, non-integers) are rejected with an error.
 */
export function applyGuess(s: SearchState, value: number, target: number): SearchState {
  if (s.found) return s;
  if (!Number.isInteger(value) || value < 1 || value > s.n)
    throw new RangeError('Guess is outside the records');
  let { lo, hi } = s;
  let feedback: Feedback;
  if (value === target) feedback = 'found';
  else if (value < target) {
    feedback = 'higher';
    lo = Math.max(lo, value + 1);
  } else {
    feedback = 'lower';
    hi = Math.min(hi, value - 1);
  }
  return { ...s, lo, hi, guesses: [...s.guesses, { value, feedback }], found: feedback === 'found' };
}

/** Replay a list of guesses for a known target (used to restore progress). */
export function replay(n: number, target: number, guesses: number[]): SearchState {
  let s = initialSearch(n);
  for (const g of guesses) {
    try {
      s = applyGuess(s, g, target);
    } catch {
      /* ignore corrupt entries */
    }
  }
  return s;
}

/** Comparisons needed by an ideal "always guess the middle" strategy. */
export function optimalComparisons(n: number, target: number): number {
  let s = initialSearch(n);
  while (!s.found) s = applyGuess(s, midpoint(s.lo, s.hi), target);
  return s.guesses.length;
}

/** Comparisons a linear search (checking 1, 2, 3, ...) needs. */
export function linearComparisons(target: number): number {
  return target;
}

export type SearchOutcome = 'playing' | 'won' | 'lost';

export function outcome(s: SearchState, limit: number): SearchOutcome {
  if (s.found && s.guesses.length <= limit) return 'won';
  if (!s.found && s.guesses.length >= limit) return 'lost';
  return 'playing';
}
