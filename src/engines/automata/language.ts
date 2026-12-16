import { type AState, type ATransition, type Automaton, type Sym, ALPHABET } from './model';

/**
 * Languages are described by a PREDICATE-like specification. The required
 * automaton is constructed algorithmically at validation time, so challenge
 * data contains requirements, not drawn solution machines.
 */
export type LanguageSpec =
  | { kind: 'endsWith'; suffixes: string[] }
  | { kind: 'contains'; sub: string }
  | { kind: 'startsWith'; prefix: string }
  | { kind: 'count'; symbol: Sym; mod: number; rem: number }
  | { kind: 'exact'; words: string[] };

/** Ground-truth membership predicate (independent of the automaton construction). */
export function matches(spec: LanguageSpec, w: string): boolean {
  switch (spec.kind) {
    case 'endsWith':
      return spec.suffixes.some((s) => w.endsWith(s));
    case 'contains':
      return w.includes(spec.sub);
    case 'startsWith':
      return w.startsWith(spec.prefix);
    case 'count': {
      let c = 0;
      for (const ch of w) if (ch === spec.symbol) c++;
      return c % spec.mod === spec.rem;
    }
    case 'exact':
      return spec.words.includes(w);
  }
}

export function describeLanguage(spec: LanguageSpec): string {
  switch (spec.kind) {
    case 'endsWith':
      return spec.suffixes.length === 1
        ? `ends with ${spec.suffixes[0]}`
        : `ends with ${spec.suffixes.slice(0, -1).join(', ')} or ${spec.suffixes[spec.suffixes.length - 1]}`;
    case 'contains':
      return `contains ${spec.sub} somewhere`;
    case 'startsWith':
      return `starts with ${spec.prefix}`;
    case 'count':
      if (spec.mod === 2) return `has an ${spec.rem === 0 ? 'even' : 'odd'} number of ${spec.symbol}s`;
      return `has a number of ${spec.symbol}s that leaves remainder ${spec.rem} when divided by ${spec.mod}`;
    case 'exact':
      return `is exactly ${spec.words.map((w) => (w === '' ? 'the empty string' : w)).join(' or ')}`;
  }
}

class Build {
  states: AState[] = [];
  transitions: ATransition[] = [];
  tn = 0;
  state(accepting = false): string {
    const id = `q${this.states.length}`;
    this.states.push({ id, name: id, x: 0, y: 0, accepting });
    return id;
  }
  edge(from: string, to: string, symbol: Sym) {
    this.transitions.push({ id: `t${this.tn++}`, from, to, symbol });
  }
  both(from: string, to: string) {
    for (const s of ALPHABET) this.edge(from, to, s);
  }
  done(start: string | null): Automaton {
    return { states: this.states, start, transitions: this.transitions };
  }
}

function chain(b: Build, from: string, word: string, endAccepting: boolean): string {
  let cur = from;
  for (let i = 0; i < word.length; i++) {
    const nxt = b.state(i === word.length - 1 && endAccepting);
    b.edge(cur, nxt, word[i] as Sym);
    cur = nxt;
  }
  return cur;
}

/** Construct an automaton (possibly nondeterministic, possibly incomplete) for the language. */
export function languageToAutomaton(spec: LanguageSpec): Automaton {
  const b = new Build();
  switch (spec.kind) {
    case 'endsWith': {
      const q0 = b.state(false);
      b.both(q0, q0);
      for (const suf of spec.suffixes) {
        if (suf === '') {
          b.states[0]!.accepting = true;
          continue;
        }
        chain(b, q0, suf, true);
      }
      return b.done(q0);
    }
    case 'contains': {
      const q0 = b.state(false);
      b.both(q0, q0);
      if (spec.sub === '') {
        b.states[0]!.accepting = true;
        return b.done(q0);
      }
      const last = chain(b, q0, spec.sub, true);
      b.both(last, last);
      return b.done(q0);
    }
    case 'startsWith': {
      const q0 = b.state(spec.prefix === '');
      const last = chain(b, q0, spec.prefix, true);
      b.both(last, last);
      return b.done(q0);
    }
    case 'count': {
      const ids: string[] = [];
      for (let i = 0; i < spec.mod; i++) ids.push(b.state(i === spec.rem));
      const other: Sym = spec.symbol === '0' ? '1' : '0';
      for (let i = 0; i < spec.mod; i++) {
        b.edge(ids[i]!, ids[(i + 1) % spec.mod]!, spec.symbol);
        b.edge(ids[i]!, ids[i]!, other);
      }
      return b.done(ids[0]!);
    }
    case 'exact': {
      const q0 = b.state(spec.words.includes(''));
      for (const w of spec.words) if (w !== '') chain(b, q0, w, true);
      return b.done(q0);
    }
  }
}
