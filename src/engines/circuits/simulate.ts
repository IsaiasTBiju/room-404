import {
  type Circuit,
  type CircuitNode,
  type GateType,
  type Signal,
  evalGate,
  hasOutputPort,
  inputArity,
  isGate,
} from './model';

export type IssueCode = 'invalid-wire' | 'duplicate-port' | 'cycle' | 'unconnected-input';

export interface CircuitIssue {
  code: IssueCode;
  message: string;
  nodeId?: string;
  wireId?: string;
}

/** Structural checks: wires must join an output port to a free input port. */
export function structuralIssues(c: Circuit): CircuitIssue[] {
  const issues: CircuitIssue[] = [];
  const byId = new Map(c.nodes.map((n) => [n.id, n]));
  const used = new Set<string>();
  for (const w of c.wires) {
    const from = byId.get(w.from);
    const to = byId.get(w.to);
    if (!from || !to) {
      issues.push({ code: 'invalid-wire', message: 'A wire points at a missing component.', wireId: w.id });
      continue;
    }
    if (!hasOutputPort(from.kind)) {
      issues.push({ code: 'invalid-wire', message: 'A bulb has no output to connect from.', wireId: w.id });
      continue;
    }
    if (w.port < 0 || w.port >= inputArity(to.kind)) {
      issues.push({
        code: 'invalid-wire',
        message: `${to.kind} has no input port ${w.port + 1}.`,
        wireId: w.id,
      });
      continue;
    }
    if (w.from === w.to) {
      issues.push({ code: 'invalid-wire', message: 'A component cannot feed itself.', wireId: w.id });
      continue;
    }
    const key = `${w.to}:${w.port}`;
    if (used.has(key)) {
      issues.push({
        code: 'duplicate-port',
        message: 'Two wires are connected to the same input port.',
        wireId: w.id,
        nodeId: w.to,
      });
    }
    used.add(key);
  }
  return issues;
}

/** Return the ids of nodes that participate in a combinational cycle (empty if none). */
export function findCycleNodes(c: Circuit): string[] {
  const ids = new Set(c.nodes.map((n) => n.id));
  const adj = new Map<string, string[]>();
  for (const n of c.nodes) adj.set(n.id, []);
  for (const w of c.wires) {
    if (ids.has(w.from) && ids.has(w.to)) adj.get(w.from)!.push(w.to);
  }
  // Kahn's algorithm: whatever cannot be removed is on / downstream of a cycle.
  const indeg = new Map<string, number>(c.nodes.map((n) => [n.id, 0]));
  for (const [, outs] of adj) for (const t of outs) indeg.set(t, (indeg.get(t) ?? 0) + 1);
  const queue = [...indeg.entries()].filter(([, d]) => d === 0).map(([id]) => id);
  const removed = new Set<string>();
  while (queue.length) {
    const id = queue.pop()!;
    removed.add(id);
    for (const t of adj.get(id) ?? []) {
      const d = (indeg.get(t) ?? 0) - 1;
      indeg.set(t, d);
      if (d === 0) queue.push(t);
    }
  }
  const leftover = c.nodes.filter((n) => !removed.has(n.id)).map((n) => n.id);
  if (leftover.length === 0) return [];
  // Narrow to nodes that can actually reach themselves.
  const left = new Set(leftover);
  const onCycle: string[] = [];
  for (const start of leftover) {
    const seen = new Set<string>();
    const stack = [...(adj.get(start) ?? [])].filter((x) => left.has(x));
    let found = false;
    while (stack.length && !found) {
      const cur = stack.pop()!;
      if (cur === start) found = true;
      if (seen.has(cur)) continue;
      seen.add(cur);
      for (const t of adj.get(cur) ?? []) if (left.has(t)) stack.push(t);
    }
    if (found) onCycle.push(start);
  }
  return onCycle;
}

export interface SimResult {
  /** Output signal of every node (INPUT: switch value; OUTPUT: signal it receives). */
  values: Record<string, Signal>;
  /** Signal travelling on each wire. */
  wireValues: Record<string, Signal>;
  issues: CircuitIssue[];
  hasCycle: boolean;
}

/** Evaluate a circuit for given input switch values (keyed by INPUT node id). */
export function simulate(c: Circuit, inputs: Record<string, 0 | 1>): SimResult {
  const issues = structuralIssues(c);
  const badWires = new Set(issues.filter((i) => i.code === 'invalid-wire').map((i) => i.wireId));
  const cycleNodes = new Set(findCycleNodes(c));
  const hasCycle = cycleNodes.size > 0;
  if (hasCycle) {
    issues.push({ code: 'cycle', message: 'The circuit contains a feedback loop. Remove it to continue.' });
  }

  const byId = new Map<string, CircuitNode>(c.nodes.map((n) => [n.id, n]));
  const incoming = new Map<string, (string | undefined)[]>();
  for (const n of c.nodes) incoming.set(n.id, new Array(inputArity(n.kind)).fill(undefined));
  const seenPorts = new Set<string>();
  for (const w of c.wires) {
    if (badWires.has(w.id)) continue;
    const key = `${w.to}:${w.port}`;
    if (seenPorts.has(key)) continue; // ignore duplicate wires on a port
    seenPorts.add(key);
    const arr = incoming.get(w.to);
    if (arr) arr[w.port] = w.from;
  }

  const memo = new Map<string, Signal>();
  const visiting = new Set<string>();
  const valueOf = (id: string): Signal => {
    if (memo.has(id)) return memo.get(id);
    const node = byId.get(id);
    if (!node || cycleNodes.has(id) || visiting.has(id)) return undefined;
    visiting.add(id);
    let out: Signal;
    if (node.kind === 'INPUT') {
      out = inputs[id] ?? 0;
    } else {
      const ins = (incoming.get(id) ?? []).map((src) => (src === undefined ? undefined : valueOf(src)));
      if (node.kind === 'OUTPUT') out = ins[0];
      else if (ins.some((v) => v === undefined)) out = undefined;
      else out = evalGate(node.kind as GateType, ins[0] as 0 | 1, (ins[1] ?? 0) as 0 | 1);
    }
    visiting.delete(id);
    memo.set(id, out);
    return out;
  };

  const values: Record<string, Signal> = {};
  for (const n of c.nodes) values[n.id] = valueOf(n.id);
  const wireValues: Record<string, Signal> = {};
  for (const w of c.wires) wireValues[w.id] = badWires.has(w.id) ? undefined : values[w.from];

  for (const n of c.nodes) {
    if (!isGate(n.kind) && n.kind !== 'OUTPUT') continue;
    const ins = incoming.get(n.id) ?? [];
    if (ins.some((s) => s === undefined)) {
      issues.push({
        code: 'unconnected-input',
        message: `${n.kind === 'OUTPUT' ? (n.label ?? 'Bulb') : n.kind} has an unconnected input.`,
        nodeId: n.id,
      });
    }
  }
  return { values, wireValues, issues, hasCycle };
}

export function inputNodes(c: Circuit): CircuitNode[] {
  return c.nodes.filter((n) => n.kind === 'INPUT');
}

export function outputNodes(c: Circuit): CircuitNode[] {
  return c.nodes.filter((n) => n.kind === 'OUTPUT');
}
