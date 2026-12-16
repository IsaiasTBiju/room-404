import { type NodeKind, inputArity } from '@/engines/circuits/model';

export interface Pt {
  x: number;
  y: number;
}

/** Local port coordinates (relative to a node's top-left). */
export function portLayout(kind: NodeKind): { ins: Pt[]; out?: Pt; width: number; height: number } {
  switch (kind) {
    case 'INPUT':
      return { ins: [], out: { x: 64, y: 28 }, width: 64, height: 56 };
    case 'OUTPUT':
      return { ins: [{ x: 0, y: 28 }], width: 64, height: 56 };
    case 'NOT':
      return { ins: [{ x: 0, y: 28 }], out: { x: 82, y: 28 }, width: 82, height: 56 };
    default:
      return {
        ins: [
          { x: 0, y: 17 },
          { x: 0, y: 39 },
        ],
        out: { x: 82, y: 28 },
        width: 82,
        height: 56,
      };
  }
}

export function inPortPos(kind: NodeKind, port: number, at: Pt): Pt {
  const p = portLayout(kind).ins[port] ?? { x: 0, y: 28 };
  return { x: at.x + p.x, y: at.y + p.y };
}

export function outPortPos(kind: NodeKind, at: Pt): Pt {
  const p = portLayout(kind).out ?? { x: 82, y: 28 };
  return { x: at.x + p.x, y: at.y + p.y };
}

export function wirePath(a: Pt, b: Pt): string {
  const dx = Math.max(36, Math.abs(b.x - a.x) / 2);
  return `M${a.x} ${a.y} C${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
}

/** SVG path of the gate body (without the inversion bubble). */
export function gateBodyPath(kind: NodeKind): string {
  switch (kind) {
    case 'AND':
    case 'NAND':
      return 'M3 3 H38 A25 25 0 0 1 38 53 H3 Z';
    case 'OR':
    case 'NOR':
      return 'M3 3 Q34 3 66 28 Q34 53 3 53 Q17 28 3 3 Z';
    case 'XOR':
    case 'XNOR':
      return 'M10 3 Q38 3 68 28 Q38 53 10 53 Q24 28 10 3 Z';
    case 'NOT':
      return 'M6 6 L62 28 L6 50 Z';
    default:
      return '';
  }
}

export function gateExtraPath(kind: NodeKind): string | null {
  return kind === 'XOR' || kind === 'XNOR' ? 'M2 3 Q16 28 2 53' : null;
}

export function hasBubble(kind: NodeKind): boolean {
  return kind === 'NAND' || kind === 'NOR' || kind === 'XNOR' || kind === 'NOT';
}

export function bubbleX(kind: NodeKind): number {
  switch (kind) {
    case 'NOT':
      return 68;
    case 'NAND':
      return 69;
    default:
      return 72;
  }
}

export function bodyEndX(kind: NodeKind): number {
  return hasBubble(kind) ? bubbleX(kind) + 5 : kind === 'NOT' ? 62 : kind === 'AND' ? 63 : 68;
}

export { inputArity };
