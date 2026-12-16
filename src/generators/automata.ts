import { type ATransition, type Automaton, type Sym, cloneAutomaton } from '@/engines/automata/model';
import {
  type LanguageSpec,
  describeLanguage,
  languageToAutomaton,
  matches,
} from '@/engines/automata/language';
import type { AutomataSpec } from '@/types/challenge';
import type { AutomatonRequirement } from '@/engines/automata/validate';
import { autoLayout } from '@/engines/automata/layout';
import { compareLanguages, dropDeadState, minimize } from '@/engines/automata/operations';
import { accepts, run } from '@/engines/automata/simulate';
import { Rng } from '@/utils/rng';

/** Minimal DFA for a language, laid out for display. Optionally drops the dead state. */
export function displayDfa(spec: LanguageSpec, dropDead = true): Automaton {
  const m = minimize(languageToAutomaton(spec))!;
  return autoLayout(dropDead ? dropDeadState(m) : m);
}

// -------------------------------------------------------------- explore (c14)

const EXPLORE_POOL: LanguageSpec[] = [
  { kind: 'endsWith', suffixes: ['1'] },
  { kind: 'contains', sub: '11' },
  { kind: 'endsWith', suffixes: ['10'] },
];

export interface ExploreInstance {
  machine: Automaton;
  language: LanguageSpec;
  /** Inputs for the "predict the next state" rounds. */
  predictions: { prefix: string; symbol: Sym }[];
}

export function generateExplore(seed: string): ExploreInstance {
  const rng = new Rng(seed);
  const language = rng.pick(EXPLORE_POOL);
  const machine = displayDfa(language, false);
  const predictions: { prefix: string; symbol: Sym }[] = [];
  for (let i = 0; i < 3; i++) {
    const len = rng.int(0, 2) + i;
    let prefix = '';
    for (let k = 0; k < len; k++) prefix += rng.pick(['0', '1']);
    predictions.push({ prefix, symbol: rng.pick(['0', '1']) as Sym });
  }
  return { machine, language, predictions };
}

// -------------------------------------------------------------- accept (c15)

const ACCEPT_POOL: LanguageSpec[] = [
  { kind: 'endsWith', suffixes: ['01'] },
  { kind: 'contains', sub: '11' },
  { kind: 'startsWith', prefix: '10' },
  { kind: 'count', symbol: '1', mod: 3, rem: 2 },
];

export interface AcceptInstance {
  machine: Automaton;
}

export function generateAccept(seed: string): AcceptInstance {
  const rng = new Rng(seed);
  const language = rng.pick(ACCEPT_POOL);
  return { machine: displayDfa(language, true) };
}

// -------------------------------------------------------------- repair (c23)

const REPAIR_POOL: LanguageSpec[] = [
  { kind: 'endsWith', suffixes: ['01'] },
  { kind: 'endsWith', suffixes: ['10'] },
  { kind: 'contains', sub: '11' },
  { kind: 'contains', sub: '00' },
  { kind: 'count', symbol: '0', mod: 2, rem: 1 },
];

export interface RepairInstance {
  language: LanguageSpec;
  broken: Automaton;
  /** Example strings with the expected verdict, derived from the language predicate. */
  examples: { input: string; accept: boolean }[];
}

export function generateRepair(seed: string): RepairInstance {
  const rng = new Rng(seed);
  for (let guard = 0; guard < 300; guard++) {
    const language = rng.pick(REPAIR_POOL);
    const good = minimize(languageToAutomaton(language))!;
    const broken = cloneAutomaton(good);
    broken.states.forEach((s) => (s.locked = true));
    const edits = rng.int(1, 2);
    for (let e = 0; e < edits; e++) {
      const t = rng.pick(broken.transitions) as ATransition;
      if (rng.chance(0.5)) {
        broken.transitions = broken.transitions.filter((x) => x.id !== t.id); // missing transition
      } else {
        const others = broken.states.filter((s) => s.id !== t.to);
        t.to = rng.pick(others).id; // wrong destination
      }
    }
    if (compareLanguages(broken, good).status !== 'different') continue;
    const examples = pickExamples(language, rng, 5);
    return { language, broken: autoLayout(broken), examples };
  }
  throw new Error('Repair generation failed');
}

export function pickExamples(
  language: LanguageSpec,
  rng: Rng,
  count: number,
): { input: string; accept: boolean }[] {
  const pool: string[] = [];
  for (let len = 1; len <= 5; len++) {
    for (let v = 0; v < 1 << len; v++) pool.push(v.toString(2).padStart(len, '0'));
  }
  const yes = rng.shuffle(pool.filter((s) => matches(language, s))).slice(0, Math.ceil(count / 2));
  const no = rng.shuffle(pool.filter((s) => !matches(language, s))).slice(0, Math.floor(count / 2) + 1);
  return rng.shuffle([...yes, ...no].map((input) => ({ input, accept: matches(language, input) })));
}

// -------------------------------------------------------------- NFA trace (c24)

const TRACE_POOL: LanguageSpec[] = [
  { kind: 'endsWith', suffixes: ['01'] },
  { kind: 'endsWith', suffixes: ['11'] },
  { kind: 'endsWith', suffixes: ['10'] },
];

export interface TraceInstance {
  machine: Automaton;
  strings: string[];
}

export function generateTrace(seed: string): TraceInstance {
  const rng = new Rng(seed);
  const language = rng.pick(TRACE_POOL);
  const machine = autoLayout(languageToAutomaton(language), 160, 110, 80, 160);
  const strings: string[] = [];
  const mk = (accept: boolean | null) => {
    for (let g = 0; g < 1000; g++) {
      const len = rng.int(4, 5);
      let s = '';
      for (let i = 0; i < len; i++) s += rng.pick(['0', '1']);
      if (strings.includes(s)) continue;
      if (accept === null || accepts(machine, s) === accept) return s;
    }
    return null;
  };
  for (const want of [true, false, null] as (boolean | null)[]) {
    const s = mk(want);
    if (s) strings.push(s);
  }
  for (const fallback of ['01011', '10100', '00110'])
    if (strings.length < 3 && !strings.includes(fallback)) strings.push(fallback);
  return { machine, strings: rng.shuffle(strings) };
}

export function activeAfter(machine: Automaton, input: string): string[] {
  const tr = run(machine, input);
  return [...tr.active[tr.active.length - 1]!].sort();
}

// -------------------------------------------------------------- build starters

/** Split states of a complete DFA into equivalent twins so the machine has redundant states. */
export function redundantDfa(spec: LanguageSpec, seed: string, extra = 3): Automaton {
  const rng = new Rng(seed);
  const base = minimize(languageToAutomaton(spec))!;
  const a = cloneAutomaton(base);
  let n = a.states.length;
  for (let k = 0; k < extra; k++) {
    const src = rng.pick(a.states);
    const twinId = `q${n++}`;
    a.states.push({ id: twinId, name: twinId, x: 0, y: 0, accepting: src.accepting });
    // twin has identical outgoing transitions
    for (const sym of ['0', '1'] as Sym[]) {
      const t = a.transitions.find((x) => x.from === src.id && x.symbol === sym)!;
      a.transitions.push({ id: `tmp${a.transitions.length}`, from: twinId, to: t.to, symbol: sym });
    }
    // redirect about half of the incoming transitions (never from the start-only edge) to the twin
    const incoming = a.transitions.filter((x) => x.to === src.id && x.from !== twinId);
    for (const t of incoming) if (rng.chance(0.5)) t.to = twinId;
  }
  // make transition ids unique
  a.transitions.forEach((t, i) => (t.id = `t${i}`));
  return autoLayout(a);
}

/** Minimal complete DFA state count for a language. */
export function minimalStateCount(spec: LanguageSpec): number {
  return minimize(languageToAutomaton(spec))!.states.length;
}

/** Scaffold: predefined, unconnected states. */
export function scaffoldStates(count: number): Automaton {
  return {
    start: null,
    transitions: [],
    states: Array.from({ length: count }, (_, i) => ({
      id: `q${i}`,
      name: `q${i}`,
      x: 100 + i * 150,
      y: 150 + (i % 2) * 60,
      accepting: false,
    })),
  };
}

// -------------------------------------------------------------- construction tasks

export interface AutomataBuildInstance {
  requirement: AutomatonRequirement;
  starter: Automaton;
  /** Plain-English language description for the student. */
  languageText: string;
  /** Number of predefined states offered when scaffolding is enabled. */
  scaffoldCount: number;
  /** Minimal complete DFA size (used for optional "perfect" bonus). */
  minimal: number;
}

export function generateAutomataBuild(
  seed: string,
  spec: Extract<AutomataSpec, { kind: 'build' }>,
): AutomataBuildInstance {
  const minimal = minimalStateCount(spec.language);
  let maxStates: number | undefined;
  if (spec.maxStates === 'min') maxStates = minimal;
  else if (typeof spec.maxStates === 'number') maxStates = spec.maxStates;
  const starter = spec.optimise
    ? redundantDfa(spec.language, seed, 3)
    : { states: [], start: null, transitions: [] };
  const nfaSize = languageToAutomaton(spec.language).states.length;
  return {
    requirement: {
      mode: spec.mode,
      language: spec.language,
      requireNondeterminism: spec.requireNondeterminism,
      maxStates,
    },
    starter,
    languageText: describeLanguage(spec.language),
    scaffoldCount: spec.mode === 'NFA' ? nfaSize : minimal,
    minimal,
  };
}
