import { type Automaton, type Sym } from './model';
import { type LanguageSpec, languageToAutomaton, matches } from './language';
import { compareLanguages, withoutTransition } from './operations';
import { isDeterministic, liveStates, missingTransitions, reachableStates } from './simulate';

export const MAX_EDITOR_STATES = 12;

export interface NondeterminismResult {
  ok: boolean;
  unknown?: boolean;
  reason: string;
}

/**
 * Genuine nondeterminism: some reachable state has two or more different
 * destinations on the same symbol, AND at least two of those branches are each
 * essential (deleting either one changes the recognised language).
 */
export function meaningfulNondeterminism(a: Automaton): NondeterminismResult {
  const reach = reachableStates(a);
  const live = liveStates(a);
  const groups = new Map<string, { from: string; symbol: Sym; ts: { id: string; to: string }[] }>();
  for (const t of a.transitions) {
    if (!reach.has(t.from)) continue;
    const k = `${t.from}|${t.symbol}`;
    if (!groups.has(k)) groups.set(k, { from: t.from, symbol: t.symbol, ts: [] });
    groups.get(k)!.ts.push({ id: t.id, to: t.to });
  }
  const branching = [...groups.values()].filter((g) => new Set(g.ts.map((x) => x.to)).size >= 2);
  if (branching.length === 0) {
    return {
      ok: false,
      reason:
        'No branching found: this machine is deterministic. Give one state two different transitions on the same symbol.',
    };
  }
  for (const g of branching) {
    let essential = 0;
    for (const t of g.ts) {
      if (!live.has(t.to)) continue; // a branch into a state that can never accept cannot matter
      const reduced = withoutTransition(a, t.id);
      const cmp = compareLanguages(a, reduced);
      if (cmp.status === 'unknown')
        return { ok: false, unknown: true, reason: 'Could not finish checking the branching.' };
      if (cmp.status === 'different') essential++;
    }
    if (essential >= 2) return { ok: true, reason: 'Meaningful branching found.' };
  }
  return {
    ok: false,
    reason:
      'Your machine has a branch, but each branch must matter: removing either choice should change which strings are accepted.',
  };
}

export interface AutomatonRequirement {
  mode: 'DFA' | 'NFA';
  language: LanguageSpec;
  requireNondeterminism?: boolean;
  maxStates?: number;
  requireComplete?: boolean;
}

export interface AutomatonCheck {
  ok: boolean;
  status: 'ok' | 'invalid' | 'wrong' | 'rules' | 'unknown';
  messages: string[];
  counterexample?: { input: string; shouldAccept: boolean };
  /** Non-blocking information (e.g. missing transitions treated as dead state). */
  notes: string[];
}

export function checkAutomaton(a: Automaton, req: AutomatonRequirement): AutomatonCheck {
  const notes: string[] = [];
  const messages: string[] = [];
  if (a.states.length === 0) {
    return { ok: false, status: 'invalid', messages: ['Add some states first.'], notes };
  }
  if (!a.start || !a.states.some((s) => s.id === a.start)) {
    return { ok: false, status: 'invalid', messages: ['Mark one state as the starting state.'], notes };
  }
  if (a.states.length > 24) {
    return { ok: false, status: 'invalid', messages: ['This machine has too many states to check.'], notes };
  }
  let ruleBroken = false;
  if (req.mode === 'DFA') {
    if (!isDeterministic(a)) {
      ruleBroken = true;
      messages.push('A DFA may have only one transition per symbol from each state. Remove the duplicate.');
    }
    const missing = missingTransitions(a);
    if (missing.length) {
      if (req.requireComplete) {
        ruleBroken = true;
        messages.push('Every state needs a transition for both 0 and 1.');
      } else {
        notes.push(
          `${missing.length} missing transition${missing.length === 1 ? '' : 's'} are treated as going to a hidden rejecting "dead" state.`,
        );
      }
    }
  }
  if (req.maxStates !== undefined && a.states.length > req.maxStates) {
    ruleBroken = true;
    messages.push(`Use at most ${req.maxStates} states (you have ${a.states.length}).`);
  }

  const ref = languageToAutomaton(req.language);
  const cmp = compareLanguages(a, ref);
  if (cmp.status === 'unknown') {
    return {
      ok: false,
      status: 'unknown',
      messages: ['Validation could not finish. Try simplifying your machine.'],
      notes,
    };
  }
  let wrong = false;
  let counterexample: AutomatonCheck['counterexample'];
  if (cmp.status === 'different') {
    wrong = true;
    const shouldAccept = matches(req.language, cmp.counterexample);
    counterexample = { input: cmp.counterexample, shouldAccept };
    messages.push(
      `Your machine ${shouldAccept ? 'rejects' : 'accepts'} "${cmp.counterexample === '' ? 'the empty string' : cmp.counterexample}", but it should ${shouldAccept ? 'accept' : 'reject'} it.`,
    );
  }
  if (!wrong && req.requireNondeterminism) {
    const nd = meaningfulNondeterminism(a);
    if (nd.unknown) {
      return { ok: false, status: 'unknown', messages: [nd.reason], notes };
    }
    if (!nd.ok) {
      ruleBroken = true;
      messages.push(nd.reason);
    }
  }
  const ok = !wrong && !ruleBroken;
  return {
    ok,
    status: ok ? 'ok' : wrong ? 'wrong' : 'rules',
    messages,
    counterexample,
    notes,
  };
}
