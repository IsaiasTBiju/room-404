import { type Automaton, type Sym, indexAutomaton, isBinaryString } from './model';

export interface MissingTransition {
  state: string;
  symbol: Sym;
}

/** A machine is deterministic when no state has two transitions on the same symbol. */
export function isDeterministic(a: Automaton): boolean {
  const seen = new Set<string>();
  for (const t of a.transitions) {
    const k = `${t.from}|${t.symbol}`;
    if (seen.has(k)) return false;
    seen.add(k);
  }
  return true;
}

/** (state, symbol) pairs that have no transition. Treated as going to an implicit rejecting dead state. */
export function missingTransitions(a: Automaton): MissingTransition[] {
  const have = new Set(a.transitions.map((t) => `${t.from}|${t.symbol}`));
  const out: MissingTransition[] = [];
  for (const s of a.states)
    for (const sym of ['0', '1'] as Sym[])
      if (!have.has(`${s.id}|${sym}`)) out.push({ state: s.id, symbol: sym });
  return out;
}

/** Next set of active states after consuming one symbol. */
export function stepStates(a: Automaton, active: ReadonlySet<string>, sym: Sym): Set<string> {
  const next = new Set<string>();
  for (const t of a.transitions) if (t.symbol === sym && active.has(t.from)) next.add(t.to);
  return next;
}

export function initialStates(a: Automaton): Set<string> {
  return a.start && a.states.some((s) => s.id === a.start) ? new Set([a.start]) : new Set();
}

export interface RunTrace {
  /** active[i] = set of active state ids after consuming i symbols. */
  active: Set<string>[];
  accepted: boolean;
  /** true when every symbol was consumed (always true; exposed for clarity). */
  consumedAll: boolean;
}

/** Run a machine (DFA or NFA) on an input string, consuming the ENTIRE string before deciding. */
export function run(a: Automaton, input: string): RunTrace {
  if (!isBinaryString(input)) throw new Error('Input must contain only 0 and 1');
  const trace: Set<string>[] = [initialStates(a)];
  for (const ch of input) trace.push(stepStates(a, trace[trace.length - 1]!, ch as Sym));
  const last = trace[trace.length - 1]!;
  const accepted = a.states.some((s) => s.accepting && last.has(s.id));
  return { active: trace, accepted, consumedAll: true };
}

export function accepts(a: Automaton, input: string): boolean {
  return run(a, input).accepted;
}

/** States reachable from the start state. */
export function reachableStates(a: Automaton): Set<string> {
  const seen = initialStates(a);
  const stack = [...seen];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const t of a.transitions) {
      if (t.from === cur && !seen.has(t.to)) {
        seen.add(t.to);
        stack.push(t.to);
      }
    }
  }
  return seen;
}

/** States from which an accepting state can be reached. */
export function liveStates(a: Automaton): Set<string> {
  const live = new Set(a.states.filter((s) => s.accepting).map((s) => s.id));
  let changed = true;
  while (changed) {
    changed = false;
    for (const t of a.transitions) {
      if (live.has(t.to) && !live.has(t.from)) {
        live.add(t.from);
        changed = true;
      }
    }
  }
  return live;
}

/** Enumerate all binary strings up to a given length (shortlex order). */
export function* stringsUpTo(maxLen: number): Generator<string> {
  yield '';
  let level = [''];
  for (let l = 1; l <= maxLen; l++) {
    const next: string[] = [];
    for (const s of level) {
      next.push(s + '0', s + '1');
    }
    for (const s of next) yield s;
    level = next;
  }
}

export { indexAutomaton };
