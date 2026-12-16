import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import type { Automaton, Sym } from '@/engines/automata/model';
import { accepts, isDeterministic, missingTransitions, run, stringsUpTo } from '@/engines/automata/simulate';
import { type LanguageSpec, languageToAutomaton, matches } from '@/engines/automata/language';
import { compareLanguages, determinize, dropDeadState, minimize } from '@/engines/automata/operations';
import { checkAutomaton, meaningfulNondeterminism } from '@/engines/automata/validate';

/** Compact builder: states 'a','b'.., start, accepting list, transitions "a0b" = a --0--> b */
function mk(start: string, acc: string[], trans: string[], extra: string[] = []): Automaton {
  const ids = new Set<string>([start, ...acc, ...extra]);
  for (const t of trans) {
    ids.add(t[0]!);
    ids.add(t[2]!);
  }
  return {
    start,
    states: [...ids].map((id, i) => ({ id, name: id, x: i * 100, y: 0, accepting: acc.includes(id) })),
    transitions: trans.map((t, i) => ({ id: `t${i}`, from: t[0]!, to: t[2]!, symbol: t[1] as Sym })),
  };
}

const SPECS: LanguageSpec[] = [
  { kind: 'endsWith', suffixes: ['1'] },
  { kind: 'endsWith', suffixes: ['01'] },
  { kind: 'endsWith', suffixes: ['00', '11'] },
  { kind: 'contains', sub: '11' },
  { kind: 'startsWith', prefix: '10' },
  { kind: 'count', symbol: '1', mod: 2, rem: 0 },
  { kind: 'count', symbol: '0', mod: 3, rem: 1 },
  { kind: 'exact', words: ['00', '01'] },
  { kind: 'exact', words: ['', '1'] },
];

describe('DFA / NFA simulation', () => {
  const endsIn1 = mk('a', ['b'], ['a0a', 'a1b', 'b0a', 'b1b']);
  it('runs DFAs and accepts only after consuming the whole string', () => {
    expect(accepts(endsIn1, '')).toBe(false);
    expect(accepts(endsIn1, '1')).toBe(true);
    expect(accepts(endsIn1, '10')).toBe(false); // visited accepting state but did not finish there
    expect(accepts(endsIn1, '0101')).toBe(true);
  });
  it('supports the empty string', () => {
    const evenOnes = languageToAutomaton({ kind: 'count', symbol: '1', mod: 2, rem: 0 });
    expect(accepts(evenOnes, '')).toBe(true);
  });
  it('treats missing transitions as an implicit dead state', () => {
    const partial = mk('a', ['b'], ['a1b']);
    expect(missingTransitions(partial).length).toBeGreaterThan(0);
    expect(accepts(partial, '1')).toBe(true);
    expect(accepts(partial, '11')).toBe(false);
    expect(accepts(partial, '0')).toBe(false);
  });
  it('tracks multiple active states for NFAs', () => {
    const nfa = mk('a', ['c'], ['a0a', 'a0b', 'b1c', 'a1a']);
    const tr = run(nfa, '0');
    expect([...tr.active[1]!].sort()).toEqual(['a', 'b']);
    expect(isDeterministic(nfa)).toBe(false);
    expect(accepts(nfa, '01')).toBe(true);
    expect(accepts(nfa, '10')).toBe(false);
  });
  it('rejects when no accepting path exists after full input', () => {
    const nfa = mk('a', ['c'], ['a0b', 'b1c', 'c0c']);
    expect(accepts(nfa, '01')).toBe(true);
    expect(accepts(nfa, '010')).toBe(true);
    expect(accepts(nfa, '011')).toBe(false);
  });
});

describe('language builders agree with predicates (exhaustive up to length 9)', () => {
  for (const spec of SPECS) {
    it(`${JSON.stringify(spec)}`, () => {
      const nfa = languageToAutomaton(spec);
      const dfa = determinize(nfa)!;
      const min = minimize(nfa)!;
      for (const w of stringsUpTo(9)) {
        const expected = matches(spec, w);
        expect(accepts(nfa, w), `nfa ${w}`).toBe(expected);
        expect(accepts(dfa, w), `dfa ${w}`).toBe(expected);
        expect(accepts(min, w), `min ${w}`).toBe(expected);
      }
      expect(isDeterministic(dfa)).toBe(true);
      expect(missingTransitions(dfa)).toHaveLength(0);
    });
  }
  it('minimal DFA sizes are as expected', () => {
    expect(minimize(languageToAutomaton({ kind: 'endsWith', suffixes: ['1'] }))!.states).toHaveLength(2);
    expect(minimize(languageToAutomaton({ kind: 'endsWith', suffixes: ['01'] }))!.states).toHaveLength(3);
    expect(minimize(languageToAutomaton({ kind: 'contains', sub: '11' }))!.states).toHaveLength(3);
    expect(
      minimize(languageToAutomaton({ kind: 'count', symbol: '1', mod: 2, rem: 0 }))!.states,
    ).toHaveLength(2);
  });
  it('dropDeadState leaves an equivalent incomplete DFA', () => {
    const full = minimize(languageToAutomaton({ kind: 'startsWith', prefix: '10' }))!;
    const trimmed = dropDeadState(full);
    expect(trimmed.states.length).toBeLessThan(full.states.length);
    expect(compareLanguages(full, trimmed).status).toBe('equivalent');
  });
});

describe('language equivalence', () => {
  it('declares different state arrangements equivalent', () => {
    const a = mk('a', ['b'], ['a0a', 'a1b', 'b0a', 'b1b']);
    // redundant copy: two accepting states
    const b = mk('p', ['q', 'r'], ['p0p', 'p1q', 'q0p', 'q1r', 'r0p', 'r1q']);
    expect(compareLanguages(a, b).status).toBe('equivalent');
  });
  it('finds a shortest counterexample', () => {
    const endsIn1 = languageToAutomaton({ kind: 'endsWith', suffixes: ['1'] });
    const endsIn01 = languageToAutomaton({ kind: 'endsWith', suffixes: ['01'] });
    const res = compareLanguages(endsIn1, endsIn01);
    expect(res.status).toBe('different');
    if (res.status === 'different') expect(res.counterexample).toBe('1');
  });
  it('reports empty-string differences', () => {
    const even = languageToAutomaton({ kind: 'count', symbol: '1', mod: 2, rem: 0 });
    const noEmpty = mk('a', ['a'], ['a1b', 'b1a', 'a0a', 'b0b'], []);
    noEmpty.states.find((s) => s.id === 'a')!.accepting = false;
    noEmpty.states.find((s) => s.id === 'b')!.accepting = true;
    const res = compareLanguages(even, noEmpty);
    expect(res.status).toBe('different');
    if (res.status === 'different') expect(res.counterexample).toBe('');
  });
  it('treats an automaton with no start state as the empty language', () => {
    const none: Automaton = { states: [], start: null, transitions: [] };
    expect(compareLanguages(none, mk('a', [], ['a0a'])).status).toBe('equivalent');
  });
  it('NFA and DFA for the same language are equivalent (property test)', () => {
    fc.assert(
      fc.property(fc.constantFrom(...SPECS), (spec) => {
        const nfa = languageToAutomaton(spec);
        return compareLanguages(nfa, minimize(nfa)!).status === 'equivalent';
      }),
    );
  });
  it('returns unknown rather than guessing when the limit is hit', () => {
    const a = languageToAutomaton({ kind: 'count', symbol: '1', mod: 7, rem: 3 });
    const b = languageToAutomaton({ kind: 'count', symbol: '0', mod: 7, rem: 3 });
    expect(compareLanguages(a, b, 3).status).toBe('unknown');
  });
});

describe('validation', () => {
  const endsIn1: Automaton = mk('a', ['b'], ['a0a', 'a1b', 'b0a', 'b1b']);
  it('accepts a correct DFA with any arrangement', () => {
    const res = checkAutomaton(endsIn1, { mode: 'DFA', language: { kind: 'endsWith', suffixes: ['1'] } });
    expect(res.ok).toBe(true);
  });
  it('gives a counterexample for a wrong DFA', () => {
    const res = checkAutomaton(endsIn1, { mode: 'DFA', language: { kind: 'endsWith', suffixes: ['0'] } });
    expect(res.ok).toBe(false);
    expect(res.counterexample).toBeDefined();
    expect(res.counterexample!.shouldAccept).toBe(
      matches({ kind: 'endsWith', suffixes: ['0'] }, res.counterexample!.input),
    );
  });
  it('requires a start state', () => {
    const noStart = { ...endsIn1, start: null };
    expect(
      checkAutomaton(noStart, { mode: 'DFA', language: { kind: 'endsWith', suffixes: ['1'] } }).status,
    ).toBe('invalid');
  });
  it('rejects nondeterministic transitions in DFA mode', () => {
    const nd = mk('a', ['b'], ['a0a', 'a1b', 'a1a', 'b0a', 'b1b']);
    const res = checkAutomaton(nd, { mode: 'DFA', language: { kind: 'endsWith', suffixes: ['1'] } });
    expect(res.ok).toBe(false);
    expect(res.status).toBe('rules');
  });
  it('enforces state-count limits (optimisation)', () => {
    const bloated = mk('a', ['b', 'c'], ['a0a', 'a1b', 'b0a', 'b1c', 'c0a', 'c1b']);
    const lang: LanguageSpec = { kind: 'endsWith', suffixes: ['1'] };
    expect(checkAutomaton(bloated, { mode: 'DFA', language: lang, maxStates: 2 }).status).toBe('rules');
    expect(checkAutomaton(endsIn1, { mode: 'DFA', language: lang, maxStates: 2 }).ok).toBe(true);
  });
});

describe('meaningful nondeterminism', () => {
  const lang: LanguageSpec = { kind: 'exact', words: ['00', '01'] };
  const branching = mk('s', ['f'], ['s0a', 's0b', 'a0f', 'b1f']);
  const deterministic = mk('s', ['f'], ['s0a', 'a0f', 'a1f']);
  it('accepts a machine with essential branches', () => {
    expect(meaningfulNondeterminism(branching).ok).toBe(true);
    expect(checkAutomaton(branching, { mode: 'NFA', language: lang, requireNondeterminism: true }).ok).toBe(
      true,
    );
  });
  it('does not accept a purely deterministic machine just because it is in NFA mode', () => {
    const res = checkAutomaton(deterministic, { mode: 'NFA', language: lang, requireNondeterminism: true });
    expect(res.ok).toBe(false);
    expect(res.status).toBe('rules');
  });
  it('does not accept decorative branches into dead states or redundant copies', () => {
    const toDead = mk('s', ['f'], ['s0a', 'a0f', 'a1f', 's0j', 'j0j']);
    expect(meaningfulNondeterminism(toDead).ok).toBe(false);
    const redundant = mk('s', ['f'], ['s0a', 's0c', 'a0f', 'a1f', 'c0f', 'c1f']);
    expect(meaningfulNondeterminism(redundant).ok).toBe(false);
  });
  it('wrong language fails even with branching', () => {
    const wrong = mk('s', ['f'], ['s0a', 's0b', 'a0f', 'b0f']);
    expect(checkAutomaton(wrong, { mode: 'NFA', language: lang, requireNondeterminism: true }).ok).toBe(
      false,
    );
  });
  it('ends-in-00-or-11 NFA built by guessing is accepted', () => {
    // standard guess construction: q0 loops, on 0 may go to p0 then 0 -> acc; on 1 may go to p1 then 1 -> acc
    const nfa = mk('q', ['f'], ['q0q', 'q1q', 'q0x', 'q1y', 'x0f', 'y1f']);
    const res = checkAutomaton(nfa, {
      mode: 'NFA',
      language: { kind: 'endsWith', suffixes: ['00', '11'] },
      requireNondeterminism: true,
    });
    expect(res.ok).toBe(true);
  });
});
