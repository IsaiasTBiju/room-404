import { type Circuit, type GateType, type Signal, countByKind, countGates, isGate } from './model';
import { inputNodes, outputNodes, simulate } from './simulate';

/**
 * A circuit requirement describes the REQUIRED BEHAVIOUR as a Boolean function.
 * We never compare a student's circuit with a stored reference circuit.
 */
export interface CircuitRequirement {
  /** Labels of the input switches, in significant-bit order (first = most significant row bit). */
  inputs: string[];
  /** Labels of the output bulbs. */
  outputs: string[];
  /** Required Boolean function: input bits -> output bits. */
  fn: (inputs: boolean[]) => boolean[];
  allowedGates?: GateType[];
  maxGates?: number;
  /** Minimum number of gates (e.g. restricted-toolbox challenges must actually use a gate). */
  minGates?: number;
}

export interface TruthRow {
  inputs: (0 | 1)[];
  expected: (0 | 1)[];
  actual: Signal[];
  pass: boolean;
}

export interface CircuitCheck {
  ok: boolean;
  /** 'invalid' = circuit is malformed (cycle, missing parts); 'wrong' = behaviour differs; 'rules' = constraint broken. */
  status: 'ok' | 'invalid' | 'wrong' | 'rules';
  messages: string[];
  rows: TruthRow[];
  counterexample?: TruthRow;
  gateCount: number;
  kinds: Record<GateType, number>;
}

export const MAX_TEST_INPUTS = 6;

export function allInputRows(n: number): (0 | 1)[][] {
  const rows: (0 | 1)[][] = [];
  for (let i = 0; i < 1 << n; i++) {
    const row: (0 | 1)[] = [];
    for (let b = n - 1; b >= 0; b--) row.push(((i >> b) & 1) as 0 | 1);
    rows.push(row);
  }
  return rows;
}

/** Evaluate the circuit on every input combination, keyed by labels. */
export function evaluateTable(
  circuit: Circuit,
  inputLabels: string[],
  outputLabels: string[],
): { rows: Omit<TruthRow, 'expected' | 'pass'>[]; hasCycle: boolean; missing: string[] } {
  const ins = inputNodes(circuit);
  const outs = outputNodes(circuit);
  const missing: string[] = [];
  const inNodes = inputLabels.map((l) => {
    const n = ins.find((x) => x.label === l);
    if (!n) missing.push(l);
    return n;
  });
  const outNodes = outputLabels.map((l) => {
    const n = outs.find((x) => x.label === l);
    if (!n) missing.push(l);
    return n;
  });
  const rows: Omit<TruthRow, 'expected' | 'pass'>[] = [];
  let hasCycle = false;
  for (const bits of allInputRows(inputLabels.length)) {
    const assign: Record<string, 0 | 1> = {};
    // any extra input nodes default to 0
    inNodes.forEach((n, i) => {
      if (n) assign[n.id] = bits[i] as 0 | 1;
    });
    const sim = simulate(circuit, assign);
    hasCycle ||= sim.hasCycle;
    rows.push({ inputs: bits, actual: outNodes.map((n) => (n ? sim.values[n.id] : undefined)) });
  }
  return { rows, hasCycle, missing };
}

export function checkCircuit(circuit: Circuit, req: CircuitRequirement): CircuitCheck {
  const kinds = countByKind(circuit);
  const gateCount = countGates(circuit);
  const base = { gateCount, kinds, rows: [] as TruthRow[] };
  if (req.inputs.length > MAX_TEST_INPUTS) {
    return { ...base, ok: false, status: 'invalid', messages: ['Too many inputs to test exhaustively.'] };
  }
  const ev = evaluateTable(circuit, req.inputs, req.outputs);
  if (ev.missing.length) {
    return {
      ...base,
      ok: false,
      status: 'invalid',
      messages: [`Missing component: ${ev.missing.join(', ')}.`],
    };
  }
  if (ev.hasCycle) {
    return {
      ...base,
      ok: false,
      status: 'invalid',
      messages: ['The circuit contains a feedback loop. Remove the loop and try again.'],
    };
  }
  const rows: TruthRow[] = ev.rows.map((r) => {
    const expected = req.fn(r.inputs.map((b) => b === 1)).map((b) => (b ? 1 : 0) as 0 | 1);
    const pass = expected.every((e, i) => r.actual[i] === e);
    return { ...r, expected, pass };
  });
  const failing = rows.find((r) => !r.pass);
  const messages: string[] = [];
  let status: CircuitCheck['status'] = 'ok';
  if (failing) {
    status = failing.actual.some((a) => a === undefined) ? 'invalid' : 'wrong';
    if (status === 'invalid') {
      messages.push('Some outputs are not fully connected. Every gate input needs a wire.');
    } else {
      messages.push(
        `${rows.filter((r) => !r.pass).length} of ${rows.length} input combinations give the wrong output.`,
      );
    }
  }
  if (req.allowedGates) {
    const bad = (Object.keys(kinds) as GateType[]).filter(
      (k) => kinds[k] > 0 && !req.allowedGates!.includes(k),
    );
    if (bad.length) {
      status = status === 'ok' ? 'rules' : status;
      messages.push(
        `Not allowed in this challenge: ${bad.join(', ')}. Allowed gates: ${req.allowedGates.join(', ')}.`,
      );
    }
  }
  if (req.maxGates !== undefined && gateCount > req.maxGates) {
    status = status === 'ok' ? 'rules' : status;
    messages.push(`Too many gates: you used ${gateCount}, the limit is ${req.maxGates}.`);
  }
  if (req.minGates !== undefined && gateCount < req.minGates) {
    status = status === 'ok' ? 'rules' : status;
    messages.push(`Place at least ${req.minGates} gate${req.minGates === 1 ? '' : 's'}.`);
  }
  // Unused gates are harmless but we flag any component with an unconnected input to help debugging.
  const ok = messages.length === 0 && !failing;
  return { ok, status: ok ? 'ok' : status, messages, rows, counterexample: failing, gateCount, kinds };
}

export function describeRow(
  r: Pick<TruthRow, 'inputs' | 'expected' | 'actual'>,
  inputLabels: string[],
  outputLabels: string[],
): string {
  const ins = inputLabels.map((l, i) => `${l}=${r.inputs[i]}`).join(', ');
  const exp = outputLabels.map((l, i) => `${l}=${r.expected[i]}`).join(', ');
  const act = outputLabels.map((l, i) => `${l}=${r.actual[i] ?? '?'}`).join(', ');
  return `When ${ins}: expected ${exp}, your circuit gave ${act}.`;
}

/** Build the required truth table for display. */
export function requiredTable(
  req: Pick<CircuitRequirement, 'inputs' | 'fn'>,
): { inputs: (0 | 1)[]; outputs: (0 | 1)[] }[] {
  return allInputRows(req.inputs.length).map((bits) => ({
    inputs: bits,
    outputs: req.fn(bits.map((b) => b === 1)).map((b) => (b ? 1 : 0) as 0 | 1),
  }));
}

export function gatesUsed(c: Circuit): GateType[] {
  return [...new Set(c.nodes.filter((n) => isGate(n.kind)).map((n) => n.kind as GateType))];
}
