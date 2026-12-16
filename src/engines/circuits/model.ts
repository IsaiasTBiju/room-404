/**
 * Logic circuit data model and gate definitions (pure TypeScript, no React).
 */

export type GateType = 'AND' | 'OR' | 'NOT' | 'XOR' | 'NAND' | 'NOR' | 'XNOR';

export const ALL_GATES: readonly GateType[] = ['AND', 'OR', 'NOT', 'XOR', 'NAND', 'NOR', 'XNOR'];

export type NodeKind = 'INPUT' | 'OUTPUT' | GateType;

/** Signals: 0, 1, or undefined (unknown/disconnected). */
export type Signal = 0 | 1 | undefined;

export interface CircuitNode {
  id: string;
  kind: NodeKind;
  /** Human label for INPUT / OUTPUT nodes (e.g. "A", "Sum"). */
  label?: string;
  x: number;
  y: number;
  /** Locked nodes cannot be deleted or have their kind edited by the student. */
  locked?: boolean;
}

export interface Wire {
  id: string;
  /** id of the source node (its single output port). */
  from: string;
  /** id of the target node. */
  to: string;
  /** input port index on the target node (0 or 1). */
  port: number;
}

export interface Circuit {
  nodes: CircuitNode[];
  wires: Wire[];
}

export function isGate(kind: NodeKind): kind is GateType {
  return kind !== 'INPUT' && kind !== 'OUTPUT';
}

/** Number of input ports a node has. */
export function inputArity(kind: NodeKind): number {
  switch (kind) {
    case 'INPUT':
      return 0;
    case 'OUTPUT':
    case 'NOT':
      return 1;
    default:
      return 2;
  }
}

export function hasOutputPort(kind: NodeKind): boolean {
  return kind !== 'OUTPUT';
}

export function evalGate(kind: GateType, a: 0 | 1, b: 0 | 1 = 0): 0 | 1 {
  switch (kind) {
    case 'AND':
      return (a & b) as 0 | 1;
    case 'OR':
      return (a | b) as 0 | 1;
    case 'NOT':
      return (a ^ 1) as 0 | 1;
    case 'XOR':
      return (a ^ b) as 0 | 1;
    case 'NAND':
      return ((a & b) ^ 1) as 0 | 1;
    case 'NOR':
      return ((a | b) ^ 1) as 0 | 1;
    case 'XNOR':
      return ((a ^ b) ^ 1) as 0 | 1;
  }
}

export const GATE_INFO: Record<GateType, { name: string; rule: string; short: string }> = {
  AND: { name: 'AND', rule: 'Output is 1 only when both inputs are 1.', short: 'both on' },
  OR: { name: 'OR', rule: 'Output is 1 when at least one input is 1.', short: 'at least one on' },
  NOT: { name: 'NOT', rule: 'Output is the opposite of the input.', short: 'flips the signal' },
  XOR: { name: 'XOR', rule: 'Output is 1 when exactly one input is 1.', short: 'inputs differ' },
  NAND: { name: 'NAND', rule: 'Output is 0 only when both inputs are 1 (NOT AND).', short: 'not both on' },
  NOR: { name: 'NOR', rule: 'Output is 1 only when both inputs are 0 (NOT OR).', short: 'both off' },
  XNOR: { name: 'XNOR', rule: 'Output is 1 when the inputs match (NOT XOR).', short: 'inputs match' },
};

let counter = 0;
/** Unique id helper for runtime-created entities. */
export function newId(prefix: string): string {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

export function emptyCircuit(): Circuit {
  return { nodes: [], wires: [] };
}

export function cloneCircuit(c: Circuit): Circuit {
  return { nodes: c.nodes.map((n) => ({ ...n })), wires: c.wires.map((w) => ({ ...w })) };
}

export function countGates(c: Circuit): number {
  return c.nodes.filter((n) => isGate(n.kind)).length;
}

export function countByKind(c: Circuit): Record<GateType, number> {
  const out = Object.fromEntries(ALL_GATES.map((g) => [g, 0])) as Record<GateType, number>;
  for (const n of c.nodes) if (isGate(n.kind)) out[n.kind] += 1;
  return out;
}
