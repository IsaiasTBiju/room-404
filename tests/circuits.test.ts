import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { ALL_GATES, type Circuit, evalGate, inputArity } from '@/engines/circuits/model';
import { findCycleNodes, simulate, structuralIssues } from '@/engines/circuits/simulate';
import { checkCircuit, allInputRows, type CircuitRequirement } from '@/engines/circuits/validate';
import { blankWorkspace, buildFromTemplate } from '@/engines/circuits/template';
import { synthesize } from './helpers/synthesize';

const TABLES = {
  AND: [0, 0, 0, 1],
  OR: [0, 1, 1, 1],
  XOR: [0, 1, 1, 0],
  NAND: [1, 1, 1, 0],
  NOR: [1, 0, 0, 0],
  XNOR: [1, 0, 0, 1],
} as const;

describe('gate truth tables', () => {
  for (const [gate, expected] of Object.entries(TABLES)) {
    it(`${gate} matches its truth table`, () => {
      const rows = allInputRows(2);
      const got = rows.map(([a, b]) => evalGate(gate as never, a!, b!));
      expect(got).toEqual(expected);
    });
  }
  it('NOT inverts and has arity 1', () => {
    expect(evalGate('NOT', 0)).toBe(1);
    expect(evalGate('NOT', 1)).toBe(0);
    expect(inputArity('NOT')).toBe(1);
  });
  it('all seven gates are defined with correct arity', () => {
    expect(ALL_GATES).toHaveLength(7);
    for (const g of ALL_GATES) expect(inputArity(g)).toBe(g === 'NOT' ? 1 : 2);
  });
  it('De Morgan identities hold for every gate pair', () => {
    for (const [a, b] of allInputRows(2) as [0 | 1, 0 | 1][]) {
      expect(evalGate('NAND', a, b)).toBe(evalGate('NOT', evalGate('AND', a, b)));
      expect(evalGate('NOR', a, b)).toBe(evalGate('NOT', evalGate('OR', a, b)));
      expect(evalGate('XNOR', a, b)).toBe(evalGate('NOT', evalGate('XOR', a, b)));
    }
  });
});

const andCircuit = (): Circuit =>
  buildFromTemplate({
    inputs: ['A', 'B'],
    outputs: [{ label: 'Q', src: 'g' }],
    gates: [{ id: 'g', kind: 'AND', in: ['A', 'B'] }],
  });

describe('simulation', () => {
  it('propagates signals', () => {
    const c = andCircuit();
    const r = simulate(c, { 'in:A': 1, 'in:B': 1 });
    expect(r.values['out:Q']).toBe(1);
    expect(simulate(c, { 'in:A': 1, 'in:B': 0 }).values['out:Q']).toBe(0);
  });
  it('reports undefined for disconnected inputs', () => {
    const c = andCircuit();
    c.wires = c.wires.filter((w) => !(w.to === 'g' && w.port === 1));
    const r = simulate(c, { 'in:A': 1, 'in:B': 1 });
    expect(r.values['out:Q']).toBeUndefined();
    expect(r.issues.some((i) => i.code === 'unconnected-input')).toBe(true);
  });
  it('supports fan-out and one signal on both gate inputs', () => {
    const c = buildFromTemplate({
      inputs: ['A'],
      outputs: [
        { label: 'N', src: 'n' },
        { label: 'Same', src: 'a' },
      ],
      gates: [
        { id: 'n', kind: 'NAND', in: ['A', 'A'] },
        { id: 'a', kind: 'AND', in: ['A', 'A'] },
      ],
    });
    for (const v of [0, 1] as const) {
      const r = simulate(c, { 'in:A': v });
      expect(r.values['out:N']).toBe(v ^ 1);
      expect(r.values['out:Same']).toBe(v);
    }
  });
  it('rejects invalid connections', () => {
    const c = andCircuit();
    c.wires.push({ id: 'bad1', from: 'out:Q', to: 'g', port: 0 }); // from a bulb
    c.wires.push({ id: 'bad2', from: 'in:A', to: 'g', port: 5 }); // no such port
    c.wires.push({ id: 'bad3', from: 'g', to: 'g', port: 0 }); // self loop
    const issues = structuralIssues(c);
    expect(issues.filter((i) => i.code === 'invalid-wire')).toHaveLength(3);
  });
  it('detects duplicate wires into the same port', () => {
    const c = andCircuit();
    c.wires.push({ id: 'dup', from: 'in:B', to: 'g', port: 0 });
    expect(structuralIssues(c).some((i) => i.code === 'duplicate-port')).toBe(true);
  });
  it('detects combinational cycles', () => {
    const c = buildFromTemplate({
      inputs: ['A'],
      outputs: [{ label: 'Q', src: 'g1' }],
      gates: [
        { id: 'g1', kind: 'OR', in: ['A', 'A'] },
        { id: 'g2', kind: 'NOT', in: ['g1'] },
      ],
    });
    expect(findCycleNodes(c)).toHaveLength(0);
    // feed g2 back into g1 port 1
    c.wires = c.wires.filter((w) => !(w.to === 'g1' && w.port === 1));
    c.wires.push({ id: 'fb1', from: 'g2', to: 'g1', port: 1 });
    expect(findCycleNodes(c).sort()).toEqual(['g1', 'g2']);
    const r = simulate(c, { 'in:A': 1 });
    expect(r.hasCycle).toBe(true);
    expect(r.values['out:Q']).toBeUndefined();
  });
});

describe('validation by behaviour', () => {
  const orReq: CircuitRequirement = { inputs: ['A', 'B'], outputs: ['Q'], fn: ([a, b]) => [a! || b!] };
  it('accepts logically equivalent circuits, not just one arrangement', () => {
    // A OR B  ==  NAND(NOT A, NOT B)  ==  NOT(NOR(A,B))
    const viaNand = buildFromTemplate({
      inputs: ['A', 'B'],
      outputs: [{ label: 'Q', src: 'x' }],
      gates: [
        { id: 'na', kind: 'NOT', in: ['A'] },
        { id: 'nb', kind: 'NOT', in: ['B'] },
        { id: 'x', kind: 'NAND', in: ['na', 'nb'] },
      ],
    });
    const viaNor = buildFromTemplate({
      inputs: ['A', 'B'],
      outputs: [{ label: 'Q', src: 'n' }],
      gates: [
        { id: 'r', kind: 'NOR', in: ['A', 'B'] },
        { id: 'n', kind: 'NOT', in: ['r'] },
      ],
    });
    expect(checkCircuit(viaNand, orReq).ok).toBe(true);
    expect(checkCircuit(viaNor, orReq).ok).toBe(true);
  });
  it('provides a counterexample for wrong circuits', () => {
    const res = checkCircuit(andCircuit(), orReq);
    expect(res.ok).toBe(false);
    expect(res.status).toBe('wrong');
    expect(res.counterexample).toBeDefined();
    expect(res.counterexample!.expected).not.toEqual(res.counterexample!.actual);
  });
  it('reports incomplete circuits as invalid, not as correct', () => {
    const res = checkCircuit(blankWorkspace(['A', 'B'], ['Q']), orReq);
    expect(res.ok).toBe(false);
    expect(res.status).toBe('invalid');
  });
  it('enforces restricted gate sets', () => {
    const notViaAnd = buildFromTemplate({
      inputs: ['A'],
      outputs: [{ label: 'Q', src: 'n' }],
      gates: [{ id: 'n', kind: 'NOT', in: ['A'] }],
    });
    const req: CircuitRequirement = {
      inputs: ['A'],
      outputs: ['Q'],
      fn: ([a]) => [!a],
      allowedGates: ['NAND'],
    };
    const res = checkCircuit(notViaAnd, req);
    expect(res.ok).toBe(false);
    expect(res.status).toBe('rules');
    const nandNot = buildFromTemplate({
      inputs: ['A'],
      outputs: [{ label: 'Q', src: 'n' }],
      gates: [{ id: 'n', kind: 'NAND', in: ['A', 'A'] }],
    });
    expect(checkCircuit(nandNot, req).ok).toBe(true);
  });
  it('enforces component-count limits', () => {
    const c = buildFromTemplate({
      inputs: ['A', 'B'],
      outputs: [{ label: 'Q', src: 'o' }],
      gates: [
        { id: 'a', kind: 'AND', in: ['A', 'B'] },
        { id: 'o', kind: 'OR', in: ['a', 'B'] },
      ],
    });
    const req: CircuitRequirement = {
      inputs: ['A', 'B'],
      outputs: ['Q'],
      fn: ([_a, b]) => [b!],
      maxGates: 1,
    };
    const res = checkCircuit(c, req);
    expect(res.ok).toBe(false);
    expect(res.messages.join(' ')).toMatch(/Too many gates/);
  });
});

describe('arithmetic circuits (synthesised algorithmically)', () => {
  it('half adder', () => {
    const spec = {
      inputs: ['A', 'B'],
      outputs: ['Sum', 'Carry'],
      fn: ([a, b]: boolean[]) => [a! !== b!, a! && b!],
    };
    expect(checkCircuit(synthesize(spec), spec).ok).toBe(true);
    // classic XOR + AND arrangement is accepted too
    const classic = buildFromTemplate({
      inputs: ['A', 'B'],
      outputs: [
        { label: 'Sum', src: 'x' },
        { label: 'Carry', src: 'a' },
      ],
      gates: [
        { id: 'x', kind: 'XOR', in: ['A', 'B'] },
        { id: 'a', kind: 'AND', in: ['A', 'B'] },
      ],
    });
    expect(checkCircuit(classic, spec).ok).toBe(true);
  });
  it('full adder (all 8 combinations)', () => {
    const spec = {
      inputs: ['A', 'B', 'Cin'],
      outputs: ['Sum', 'Cout'],
      fn: ([a, b, c]: boolean[]) => {
        const s = Number(a) + Number(b) + Number(c);
        return [s % 2 === 1, s >= 2];
      },
    };
    const res = checkCircuit(synthesize(spec), spec);
    expect(res.rows).toHaveLength(8);
    expect(res.ok).toBe(true);
  });
  it('NAND-only synthesis of any 3-input function (property test)', () => {
    fc.assert(
      fc.property(fc.array(fc.boolean(), { minLength: 8, maxLength: 8 }), (bits) => {
        const spec = {
          inputs: ['A', 'B', 'C'],
          outputs: ['Q'],
          fn: (i: boolean[]) => [bits[(Number(i[0]) << 2) | (Number(i[1]) << 1) | Number(i[2])]!],
          allowedGates: ['NAND' as const],
        };
        return checkCircuit(synthesize(spec, true), spec).ok;
      }),
      { numRuns: 40 },
    );
  });
});
