/** Finite automata data model (binary alphabet). Pure TypeScript. */

export type Sym = '0' | '1';
export const ALPHABET: readonly Sym[] = ['0', '1'];

export interface AState {
  id: string;
  name: string;
  x: number;
  y: number;
  accepting: boolean;
  /** Locked states cannot be deleted by the student (used by repair challenges). */
  locked?: boolean;
}

export interface ATransition {
  id: string;
  from: string;
  to: string;
  symbol: Sym;
}

export interface Automaton {
  states: AState[];
  start: string | null;
  transitions: ATransition[];
}

export function emptyAutomaton(): Automaton {
  return { states: [], start: null, transitions: [] };
}

export function cloneAutomaton(a: Automaton): Automaton {
  return {
    states: a.states.map((s) => ({ ...s })),
    start: a.start,
    transitions: a.transitions.map((t) => ({ ...t })),
  };
}

export function isSym(x: unknown): x is Sym {
  return x === '0' || x === '1';
}

export function isBinaryString(s: string): boolean {
  return /^[01]*$/.test(s);
}

/** Index-based view used by the algorithms. */
export interface Indexed {
  n: number;
  start: number; // -1 means no start state
  accepting: boolean[];
  /** delta[state][symbolIndex] = sorted list of destination state indices. */
  delta: number[][][];
}

export function indexAutomaton(a: Automaton): Indexed {
  const idx = new Map<string, number>(a.states.map((s, i) => [s.id, i]));
  const delta: number[][][] = a.states.map(() => [[], []]);
  for (const t of a.transitions) {
    const f = idx.get(t.from);
    const to = idx.get(t.to);
    if (f === undefined || to === undefined) continue;
    const row = delta[f]![t.symbol === '0' ? 0 : 1]!;
    if (!row.includes(to)) row.push(to);
  }
  for (const r of delta) for (const col of r) col.sort((x, y) => x - y);
  return {
    n: a.states.length,
    start: a.start !== null ? (idx.get(a.start) ?? -1) : -1,
    accepting: a.states.map((s) => s.accepting),
    delta,
  };
}

let seq = 0;
export function newAutomatonId(prefix: string): string {
  seq += 1;
  return `${prefix}${Date.now().toString(36)}${seq.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

/** Group transitions between the same pair of states for display. */
export function groupTransitions(
  a: Automaton,
): { from: string; to: string; symbols: Sym[]; ids: string[] }[] {
  const map = new Map<string, { from: string; to: string; symbols: Sym[]; ids: string[] }>();
  for (const t of a.transitions) {
    const key = `${t.from}->${t.to}`;
    if (!map.has(key)) map.set(key, { from: t.from, to: t.to, symbols: [], ids: [] });
    const g = map.get(key)!;
    if (!g.symbols.includes(t.symbol)) g.symbols.push(t.symbol);
    g.ids.push(t.id);
  }
  for (const g of map.values()) g.symbols.sort();
  return [...map.values()];
}
