import {
  ALL_GATES,
  type Circuit,
  type CircuitNode,
  type NodeKind,
  type Wire,
  inputArity,
} from '@/engines/circuits/model';

const KINDS: readonly string[] = ['INPUT', 'OUTPUT', ...ALL_GATES];
const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const text = (s: unknown, max: number): string | undefined =>
  typeof s === 'string' ? s.replace(/[^\w .+-]/g, '').slice(0, max) : undefined;

/** Saved drafts are untrusted: accept only well-formed circuits of bounded size. */
export function sanitizeCircuit(raw: unknown, maxNodes = 40): Circuit | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as { nodes?: unknown; wires?: unknown };
  if (!Array.isArray(o.nodes) || !Array.isArray(o.wires)) return null;
  if (o.nodes.length > maxNodes || o.wires.length > maxNodes * 3) return null;
  const nodes: CircuitNode[] = [];
  const ids = new Set<string>();
  for (const n of o.nodes) {
    if (!n || typeof n !== 'object') return null;
    const r = n as Record<string, unknown>;
    const id = text(r.id, 40);
    if (!id || ids.has(id) || typeof r.kind !== 'string' || !KINDS.includes(r.kind)) return null;
    if (!finite(r.x) || !finite(r.y)) return null;
    ids.add(id);
    nodes.push({
      id,
      kind: r.kind as NodeKind,
      label: text(r.label, 12),
      x: Math.min(2000, Math.max(-50, r.x)),
      y: Math.min(2000, Math.max(-50, r.y)),
      locked: r.locked === true ? true : undefined,
    });
  }
  const wires: Wire[] = [];
  const wireIds = new Set<string>();
  const nodeKind = new Map(nodes.map((n) => [n.id, n.kind]));
  for (const w of o.wires) {
    if (!w || typeof w !== 'object') return null;
    const r = w as Record<string, unknown>;
    const id = text(r.id, 80);
    const from = text(r.from, 40);
    const to = text(r.to, 40);
    if (!id || wireIds.has(id) || !from || !to || !ids.has(from) || !ids.has(to)) return null;
    if (typeof r.port !== 'number' || !Number.isInteger(r.port)) return null;
    if (r.port < 0 || r.port >= inputArity(nodeKind.get(to)!)) return null;
    wireIds.add(id);
    wires.push({ id, from, to, port: r.port });
  }
  return { nodes, wires };
}

/**
 * The locked input/output labels of a restored draft must match the challenge, otherwise the
 * draft belongs to a different instance and is discarded.
 */
export function ioMatches(c: Circuit, inputs: string[], outputs: string[]): boolean {
  const ins = c.nodes.filter((n) => n.kind === 'INPUT').map((n) => n.label);
  const outs = c.nodes.filter((n) => n.kind === 'OUTPUT').map((n) => n.label);
  return inputs.every((l) => ins.includes(l)) && outputs.every((l) => outs.includes(l));
}
