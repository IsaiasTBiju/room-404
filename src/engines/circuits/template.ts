import { type Circuit, type CircuitNode, type GateType, type NodeKind, type Wire, inputArity } from './model';

/** Declarative circuit description used to construct circuits programmatically. */
export interface TemplateGate {
  id: string;
  kind: GateType;
  /** Source ids (an input label or another gate id) for port 0 (and 1). */
  in: string[];
  locked?: boolean;
}

export interface CircuitTemplate {
  inputs: string[];
  outputs: { label: string; src: string }[];
  gates: TemplateGate[];
}

const X_STEP = 190;
const Y_STEP = 100;

/** Build a circuit with automatic left-to-right layout. */
export function buildFromTemplate(t: CircuitTemplate, lockIO = true): Circuit {
  const level = new Map<string, number>();
  for (const i of t.inputs) level.set(i, 0);
  const pending = [...t.gates];
  let guard = 0;
  while (pending.length && guard++ < 1000) {
    for (let k = 0; k < pending.length; k++) {
      const g = pending[k]!;
      if (g.in.every((s) => level.has(s))) {
        level.set(g.id, 1 + Math.max(...g.in.map((s) => level.get(s)!)));
        pending.splice(k, 1);
        k--;
      }
    }
  }
  if (pending.length) throw new Error('Template contains a cycle or missing source');
  const outLevel = 1 + Math.max(0, ...t.gates.map((g) => level.get(g.id)!));

  const columns = new Map<number, string[]>();
  const add = (lv: number, id: string) => {
    if (!columns.has(lv)) columns.set(lv, []);
    columns.get(lv)!.push(id);
  };
  t.inputs.forEach((i) => add(0, i));
  t.gates.forEach((g) => add(level.get(g.id)!, g.id));
  t.outputs.forEach((o) => add(outLevel, `out:${o.label}`));

  const pos = (id: string, lv: number) => {
    const col = columns.get(lv)!;
    const idx = col.indexOf(id);
    const height = (col.length - 1) * Y_STEP;
    return { x: 30 + lv * X_STEP, y: 150 + idx * Y_STEP - height / 2 };
  };

  const nodes: CircuitNode[] = [];
  const wires: Wire[] = [];
  const nodeId = (src: string) => (t.inputs.includes(src) ? `in:${src}` : src);

  for (const label of t.inputs) {
    nodes.push({ id: `in:${label}`, kind: 'INPUT', label, locked: lockIO, ...pos(label, 0) });
  }
  for (const g of t.gates) {
    nodes.push({ id: g.id, kind: g.kind as NodeKind, locked: g.locked, ...pos(g.id, level.get(g.id)!) });
    g.in.forEach((src, port) => {
      if (port < inputArity(g.kind))
        wires.push({ id: `w:${src}>${g.id}:${port}`, from: nodeId(src), to: g.id, port });
    });
  }
  for (const o of t.outputs) {
    const id = `out:${o.label}`;
    nodes.push({ id, kind: 'OUTPUT', label: o.label, locked: lockIO, ...pos(id, outLevel) });
    wires.push({ id: `w:${o.src}>${id}`, from: nodeId(o.src), to: id, port: 0 });
  }
  return { nodes, wires };
}

/** Layout used for blank build tasks: inputs on the left, outputs on the right. */
export function blankWorkspace(inputs: string[], outputs: string[]): Circuit {
  const nodes: CircuitNode[] = [];
  const iH = (inputs.length - 1) * Y_STEP;
  inputs.forEach((label, i) =>
    nodes.push({
      id: `in:${label}`,
      kind: 'INPUT',
      label,
      locked: true,
      x: 20,
      y: 160 + i * Y_STEP - iH / 2,
    }),
  );
  const oH = (outputs.length - 1) * Y_STEP;
  outputs.forEach((label, i) =>
    nodes.push({
      id: `out:${label}`,
      kind: 'OUTPUT',
      label,
      locked: true,
      x: 640,
      y: 160 + i * Y_STEP - oH / 2,
    }),
  );
  return { nodes, wires: [] };
}
