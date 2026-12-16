import { type AState, type ATransition, type Automaton, isSym } from '@/engines/automata/model';

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const ident = (s: unknown): string | undefined =>
  typeof s === 'string' && /^[\w-]{1,40}$/.test(s) ? s : undefined;

/** Saved drafts are untrusted: accept only a small, well-formed automaton. */
export function sanitizeAutomaton(raw: unknown, maxStates = 14): Automaton | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.states) || !Array.isArray(o.transitions)) return null;
  if (o.states.length > maxStates || o.transitions.length > maxStates * 4) return null;
  const states: AState[] = [];
  const ids = new Set<string>();
  for (const s of o.states) {
    if (!s || typeof s !== 'object') return null;
    const r = s as Record<string, unknown>;
    const id = ident(r.id);
    const name = ident(r.name);
    if (!id || !name || ids.has(id) || !finite(r.x) || !finite(r.y)) return null;
    ids.add(id);
    states.push({
      id,
      name,
      x: Math.min(2000, Math.max(0, r.x)),
      y: Math.min(2000, Math.max(0, r.y)),
      accepting: r.accepting === true,
      locked: r.locked === true ? true : undefined,
    });
  }
  const transitions: ATransition[] = [];
  const tids = new Set<string>();
  for (const t of o.transitions) {
    if (!t || typeof t !== 'object') return null;
    const r = t as Record<string, unknown>;
    const id = ident(r.id);
    const from = ident(r.from);
    const to = ident(r.to);
    if (!id || tids.has(id) || !from || !to || !ids.has(from) || !ids.has(to) || !isSym(r.symbol))
      return null;
    tids.add(id);
    transitions.push({ id, from, to, symbol: r.symbol });
  }
  const start = typeof o.start === 'string' && ids.has(o.start) ? o.start : null;
  return { states, start, transitions };
}

/** Same set of state ids (repair challenges keep their states fixed). */
export function sameStates(a: Automaton, b: Automaton): boolean {
  if (a.states.length !== b.states.length) return false;
  const ids = new Set(b.states.map((s) => s.id));
  return a.states.every((s) => ids.has(s.id));
}
