import {
  type AState,
  type ATransition,
  type Automaton,
  ALPHABET,
  type Indexed,
  indexAutomaton,
} from './model';

export const DEFAULT_PAIR_LIMIT = 60000;

export type EquivalenceResult =
  | { status: 'equivalent'; explored: number }
  | { status: 'different'; counterexample: string; firstAccepts: boolean; secondAccepts: boolean }
  | { status: 'unknown'; reason: string };

function startSet(ix: Indexed): number[] {
  return ix.start >= 0 ? [ix.start] : [];
}

function stepSet(ix: Indexed, set: number[], sym: number): number[] {
  const out = new Set<number>();
  for (const s of set) for (const d of ix.delta[s]![sym]!) out.add(d);
  return [...out].sort((a, b) => a - b);
}

function accepting(ix: Indexed, set: number[]): boolean {
  return set.some((s) => ix.accepting[s]);
}

/**
 * Exact language equivalence by breadth-first traversal of the product of the
 * two on-the-fly subset constructions. Missing transitions lead to an implicit
 * dead (empty) set. BFS guarantees the shortest counterexample.
 */
export function compareLanguages(
  a: Automaton,
  b: Automaton,
  pairLimit = DEFAULT_PAIR_LIMIT,
): EquivalenceResult {
  const A = indexAutomaton(a);
  const B = indexAutomaton(b);
  const key = (x: number[], y: number[]) => `${x.join(',')}|${y.join(',')}`;
  const s0 = startSet(A);
  const t0 = startSet(B);
  const seen = new Set<string>([key(s0, t0)]);
  let queue: { x: number[]; y: number[]; w: string }[] = [{ x: s0, y: t0, w: '' }];
  let explored = 0;
  while (queue.length) {
    const next: typeof queue = [];
    for (const cur of queue) {
      explored++;
      const aa = accepting(A, cur.x);
      const bb = accepting(B, cur.y);
      if (aa !== bb)
        return { status: 'different', counterexample: cur.w, firstAccepts: aa, secondAccepts: bb };
      if (explored > pairLimit)
        return { status: 'unknown', reason: 'The validation limit was reached before it could finish.' };
      for (let s = 0; s < ALPHABET.length; s++) {
        const nx = stepSet(A, cur.x, s);
        const ny = stepSet(B, cur.y, s);
        const k = key(nx, ny);
        if (!seen.has(k)) {
          seen.add(k);
          next.push({ x: nx, y: ny, w: cur.w + ALPHABET[s] });
        }
      }
    }
    queue = next;
  }
  return { status: 'equivalent', explored };
}

/** Subset construction -> complete DFA (dead state included only if reachable). */
export function determinize(a: Automaton, pairLimit = DEFAULT_PAIR_LIMIT): Automaton | null {
  const ix = indexAutomaton(a);
  const names = new Map<string, string>();
  const states: AState[] = [];
  const transitions: ATransition[] = [];
  const key = (s: number[]) => s.join(',');
  const queue: number[][] = [startSet(ix)];
  names.set(key(queue[0]!), 'q0');
  states.push({ id: 'q0', name: 'q0', x: 0, y: 0, accepting: accepting(ix, queue[0]!) });
  let tn = 0;
  while (queue.length) {
    const cur = queue.shift()!;
    for (let s = 0; s < ALPHABET.length; s++) {
      const nx = stepSet(ix, cur, s);
      const k = key(nx);
      if (!names.has(k)) {
        if (states.length > pairLimit) return null;
        const id = `q${states.length}`;
        names.set(k, id);
        states.push({ id, name: id, x: 0, y: 0, accepting: accepting(ix, nx) });
        queue.push(nx);
      }
      transitions.push({
        id: `t${tn++}`,
        from: names.get(key(cur))!,
        to: names.get(k)!,
        symbol: ALPHABET[s]!,
      });
    }
  }
  return { states, start: 'q0', transitions };
}

/** Minimal complete DFA for the language of a (possibly nondeterministic) automaton. */
export function minimize(a: Automaton): Automaton | null {
  const dfa = determinize(a);
  if (!dfa) return null;
  const ix = indexAutomaton(dfa);
  const delta = ix.delta.map((row) => row.map((d) => d[0]!));
  let cls: number[] = ix.accepting.map((x) => (x ? 1 : 0));
  for (;;) {
    const sigs = new Map<string, number>();
    const next = cls.map((c, i) => {
      const sig = `${c}|${delta[i]!.map((d) => cls[d]).join(',')}`;
      if (!sigs.has(sig)) sigs.set(sig, sigs.size);
      return sigs.get(sig)!;
    });
    const before = new Set(cls).size;
    cls = next;
    if (sigs.size === before) break;
  }
  const count = Math.max(...cls) + 1;
  const rep: number[] = new Array(count).fill(-1);
  cls.forEach((c, i) => {
    if (rep[c] === -1) rep[c] = i;
  });
  // renumber classes by BFS from the start for stable naming
  const order: number[] = [];
  const seenC = new Set<number>();
  const q = [cls[ix.start]!];
  seenC.add(q[0]!);
  while (q.length) {
    const c = q.shift()!;
    order.push(c);
    for (let s = 0; s < ALPHABET.length; s++) {
      const nc = cls[delta[rep[c]!]![s]!]!;
      if (!seenC.has(nc)) {
        seenC.add(nc);
        q.push(nc);
      }
    }
  }
  const nameOf = new Map(order.map((c, i) => [c, `q${i}`]));
  const states: AState[] = order.map((c) => ({
    id: nameOf.get(c)!,
    name: nameOf.get(c)!,
    x: 0,
    y: 0,
    accepting: ix.accepting[rep[c]!]!,
  }));
  const transitions: ATransition[] = [];
  let tn = 0;
  for (const c of order) {
    for (let s = 0; s < ALPHABET.length; s++) {
      transitions.push({
        id: `t${tn++}`,
        from: nameOf.get(c)!,
        to: nameOf.get(cls[delta[rep[c]!]![s]!]!)!,
        symbol: ALPHABET[s]!,
      });
    }
  }
  return { states, start: 'q0', transitions };
}

/** Remove a non-accepting sink ("dead") state from a complete DFA, leaving an incomplete DFA. */
export function dropDeadState(a: Automaton): Automaton {
  const ix = indexAutomaton(a);
  const dead = new Set<number>();
  for (let i = 0; i < ix.n; i++) {
    if (!ix.accepting[i] && ix.delta[i]!.every((d) => d.length === 1 && d[0] === i)) dead.add(i);
  }
  if (dead.size === 0) return a;
  const deadIds = new Set([...dead].map((i) => a.states[i]!.id));
  return {
    states: a.states.filter((s) => !deadIds.has(s.id)),
    start: a.start && deadIds.has(a.start) ? null : a.start,
    transitions: a.transitions.filter((t) => !deadIds.has(t.from) && !deadIds.has(t.to)),
  };
}

/** Return a copy of the automaton without the given transition. */
export function withoutTransition(a: Automaton, id: string): Automaton {
  return { ...a, transitions: a.transitions.filter((t) => t.id !== id) };
}
