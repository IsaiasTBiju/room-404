import { ALL_GATES, type Circuit, type GateType, evalGate, inputArity } from '@/engines/circuits/model';
import {
  type CircuitTemplate,
  type TemplateGate,
  blankWorkspace,
  buildFromTemplate,
} from '@/engines/circuits/template';
import { type CircuitRequirement, allInputRows, checkCircuit } from '@/engines/circuits/validate';
import { Rng } from '@/utils/rng';

// ------------------------------------------------------------------ slot templates

/** A gate position that is either fixed or a "slot" the student (or a bug) decides. */
export interface SlotGate {
  id: string;
  in: string[];
  /** Fixed gate type. When undefined this is a slot. */
  kind?: GateType;
  /** Allowed kinds for a slot. */
  options?: GateType[];
}

export interface SlotTemplate {
  inputs: string[];
  output: string;
  outSrc: string;
  gates: SlotGate[];
}

export function slotIds(t: SlotTemplate): string[] {
  return t.gates.filter((g) => g.kind === undefined).map((g) => g.id);
}

export function templateWith(
  t: SlotTemplate,
  choice: Record<string, GateType | undefined>,
): CircuitTemplate | null {
  const gates: TemplateGate[] = [];
  for (const g of t.gates) {
    const kind = g.kind ?? choice[g.id];
    if (!kind) return null;
    gates.push({ id: g.id, kind, in: g.in });
  }
  return { inputs: t.inputs, outputs: [{ label: t.output, src: t.outSrc }], gates };
}

export function circuitWith(t: SlotTemplate, choice: Record<string, GateType | undefined>): Circuit | null {
  const tpl = templateWith(t, choice);
  return tpl ? buildFromTemplate(tpl, true) : null;
}

const TWO_INPUT: GateType[] = ['AND', 'OR', 'XOR', 'NAND', 'NOR', 'XNOR'];

/** All slot assignments that make the circuit satisfy fn (used for generation and tests). */
export function satisfyingAssignments(
  t: SlotTemplate,
  fn: CircuitRequirement['fn'],
): Record<string, GateType>[] {
  const slots = t.gates.filter((g) => g.kind === undefined);
  const results: Record<string, GateType>[] = [];
  const rec = (i: number, cur: Record<string, GateType>) => {
    if (i === slots.length) {
      const c = circuitWith(t, cur);
      if (c && checkCircuit(c, { inputs: t.inputs, outputs: [t.output], fn }).ok) results.push({ ...cur });
      return;
    }
    const s = slots[i]!;
    for (const opt of s.options ?? TWO_INPUT) rec(i + 1, { ...cur, [s.id]: opt });
  };
  rec(0, {});
  return results;
}

// ------------------------------------------------------------------ missing-component rounds

export interface MissingRound {
  title: string;
  text: string;
  template: SlotTemplate;
  requirement: CircuitRequirement;
  /** Rows shown to the student as examples (not necessarily all rows). */
  exampleRows: number[];
}

interface MissingDef {
  title: string;
  text: string;
  template: SlotTemplate;
  fn: CircuitRequirement['fn'];
}

const BASIC_DEFS: MissingDef[] = [
  {
    title: 'Door controller',
    text: 'The vault door opens only when both keycard readers confirm.',
    template: {
      inputs: ['A', 'B'],
      output: 'Door',
      outSrc: 'g1',
      gates: [{ id: 'g1', in: ['A', 'B'], options: ['AND', 'OR'] }],
    },
    fn: ([a, b]) => [a! && b!],
  },
  {
    title: 'Lamp controller',
    text: 'The lamp should work whenever at least one battery has charge.',
    template: {
      inputs: ['A', 'B'],
      output: 'Lamp',
      outSrc: 'g1',
      gates: [{ id: 'g1', in: ['A', 'B'], options: ['AND', 'OR'] }],
    },
    fn: ([a, b]) => [a! || b!],
  },
];

const SEC_OPTS: GateType[] = ['AND', 'OR', 'XOR'];

const SECURITY_DEFS: MissingDef[] = [
  {
    title: 'Vault lock',
    text: 'The vault opens when exactly one of two keycards (A or B) is used and the lockdown switch (C) is off.',
    template: {
      inputs: ['A', 'B', 'C'],
      output: 'Vault',
      outSrc: 's2',
      gates: [
        { id: 'n', in: ['C'], kind: 'NOT' },
        { id: 's1', in: ['A', 'B'], options: SEC_OPTS },
        { id: 's2', in: ['s1', 'n'], options: SEC_OPTS },
      ],
    },
    fn: ([a, b, c]) => [a! !== b! && !c!],
  },
  {
    title: 'Alarm panel',
    text: 'The alarm sounds if both door sensors (A and B) trigger together, or if the panic button (C) is pressed.',
    template: {
      inputs: ['A', 'B', 'C'],
      output: 'Alarm',
      outSrc: 's2',
      gates: [
        { id: 's1', in: ['A', 'B'], options: SEC_OPTS },
        { id: 's2', in: ['s1', 'C'], options: SEC_OPTS },
      ],
    },
    fn: ([a, b, c]) => [(a! && b!) || c!],
  },
  {
    title: 'Airlock',
    text: 'The airlock opens if at least one inside button (A or B) is pressed and exactly one of the door sensors (C, D) is blocked.',
    template: {
      inputs: ['A', 'B', 'C', 'D'],
      output: 'Airlock',
      outSrc: 's3',
      gates: [
        { id: 's1', in: ['A', 'B'], options: SEC_OPTS },
        { id: 's2', in: ['C', 'D'], options: SEC_OPTS },
        { id: 's3', in: ['s1', 's2'], options: SEC_OPTS },
      ],
    },
    fn: ([a, b, c, d]) => [(a! || b!) && c! !== d!],
  },
  {
    title: 'Pump control',
    text: 'The pump runs if the tank is not full (A is off) and the pump is enabled (B), or if the manual override (C) is on.',
    template: {
      inputs: ['A', 'B', 'C'],
      output: 'Pump',
      outSrc: 's2',
      gates: [
        { id: 'n', in: ['A'], kind: 'NOT' },
        { id: 's1', in: ['n', 'B'], options: SEC_OPTS },
        { id: 's2', in: ['s1', 'C'], options: SEC_OPTS },
      ],
    },
    fn: ([a, b, c]) => [(!a! && b!) || c!],
  },
];

function pickExampleRows(def: MissingDef, rng: Rng): number[] {
  const n = def.template.inputs.length;
  const total = 1 << n;
  if (n > 2)
    return rng
      .shuffle([...Array(total).keys()])
      .slice(0, Math.min(5, total - 1))
      .sort((a, b) => a - b);
  // For AND/OR: ensure the rows that tell AND and OR apart are visible
  const hidden = rng.pick([0, 3]);
  return [...Array(total).keys()].filter((i) => i !== hidden);
}

export function generateMissingRounds(
  seed: string,
  family: 'basic' | 'security',
  rounds: number,
): MissingRound[] {
  const rng = new Rng(seed);
  const defs = family === 'basic' ? rng.shuffle(BASIC_DEFS) : rng.shuffle(SECURITY_DEFS);
  return defs.slice(0, rounds).map((d) => ({
    title: d.title,
    text: d.text,
    template: d.template,
    requirement: { inputs: d.template.inputs, outputs: [d.template.output], fn: d.fn },
    exampleRows: pickExampleRows(d, rng),
  }));
}

export const missingDefsForTests = { basic: BASIC_DEFS, security: SECURITY_DEFS };

// ------------------------------------------------------------------ debugging

interface DebugDef {
  title: string;
  text: string;
  template: SlotTemplate;
  fn: CircuitRequirement['fn'];
}

const ANY2 = TWO_INPUT;

const DEBUG_DEFS: DebugDef[] = [
  {
    title: 'Reactor interlock',
    text: 'The reactor may start if both safety keys (A and B) are in, or if the system is not in lockdown (C is off).',
    template: {
      inputs: ['A', 'B', 'C'],
      output: 'Start',
      outSrc: 'g2',
      gates: [
        { id: 'g1', in: ['A', 'B'], options: ANY2 },
        { id: 'n', in: ['C'], kind: 'NOT' },
        { id: 'g2', in: ['g1', 'n'], options: ANY2 },
      ],
    },
    fn: ([a, b, c]) => [(a! && b!) || !c!],
  },
  {
    title: 'Cargo scanner',
    text: 'The scanner flags a crate when neither of two weight sensors (A, B) is triggered, and the manifest check (C) passed.',
    template: {
      inputs: ['A', 'B', 'C'],
      output: 'Flag',
      outSrc: 'g2',
      gates: [
        { id: 'g1', in: ['A', 'B'], options: ANY2 },
        { id: 'g2', in: ['g1', 'C'], options: ANY2 },
      ],
    },
    fn: ([a, b, c]) => [!(a! || b!) && c!],
  },
  {
    title: 'Docking clamp',
    text: 'The clamp releases when the two arm sensors disagree (A differs from B), or when both B and C are active.',
    template: {
      inputs: ['A', 'B', 'C'],
      output: 'Release',
      outSrc: 'g3',
      gates: [
        { id: 'g1', in: ['A', 'B'], options: ANY2 },
        { id: 'g2', in: ['B', 'C'], options: ANY2 },
        { id: 'g3', in: ['g1', 'g2'], options: ANY2 },
      ],
    },
    fn: ([a, b, c]) => [a! !== b! || (b! && c!)],
  },
  {
    title: 'Coolant valve',
    text: 'The valve opens when exactly one of A and B is on, and C is also on.',
    template: {
      inputs: ['A', 'B', 'C'],
      output: 'Valve',
      outSrc: 'g2',
      gates: [
        { id: 'g1', in: ['A', 'B'], options: ANY2 },
        { id: 'g2', in: ['g1', 'C'], options: ANY2 },
      ],
    },
    fn: ([a, b, c]) => [a! !== b! && c!],
  },
];

export interface DebugInstance {
  title: string;
  text: string;
  requirement: CircuitRequirement;
  /** Circuit with a bug, loaded into the editor. */
  start: Circuit;
}

export function generateDebug(seed: string): DebugInstance {
  const rng = new Rng(seed);
  for (let guard = 0; guard < 50; guard++) {
    const def = rng.pick(DEBUG_DEFS);
    const req: CircuitRequirement = {
      inputs: def.template.inputs,
      outputs: [def.template.output],
      fn: def.fn,
    };
    const good = satisfyingAssignments(def.template, def.fn);
    if (good.length === 0) continue;
    const base = rng.pick(good);
    const slots = slotIds(def.template);
    const doWire = rng.chance(0.3);
    if (!doWire) {
      // change exactly one slot gate so that behaviour breaks
      const candidates: Record<string, GateType>[] = [];
      for (const s of slots) {
        for (const k of TWO_INPUT) {
          if (k === base[s]) continue;
          const cand = { ...base, [s]: k };
          const c = circuitWith(def.template, cand)!;
          if (!checkCircuit(c, req).ok) candidates.push(cand);
        }
      }
      if (candidates.length) {
        const bad = rng.pick(candidates);
        return { title: def.title, text: def.text, requirement: req, start: circuitWith(def.template, bad)! };
      }
    } else {
      // re-wire one gate input to a different available signal
      const tpl = templateWith(def.template, base)!;
      const options: TemplateGate[][] = [];
      tpl.gates.forEach((g, gi) => {
        if (inputArity(g.kind) !== 2) return;
        const available = [...tpl.inputs, ...tpl.gates.slice(0, gi).map((x) => x.id)];
        g.in.forEach((src, port) => {
          for (const alt of available) {
            if (alt === src) continue;
            const gates = tpl.gates.map((x) =>
              x.id === g.id ? { ...x, in: x.in.map((s, p) => (p === port ? alt : s)) } : x,
            );
            const c = buildFromTemplate({ ...tpl, gates }, true);
            if (!checkCircuit(c, req).ok) options.push(gates);
          }
        });
      });
      if (options.length) {
        const gates = rng.pick(options);
        return {
          title: def.title,
          text: def.text,
          requirement: req,
          start: buildFromTemplate({ ...tpl, gates }, true),
        };
      }
    }
  }
  throw new Error('Debug generation failed');
}

// ------------------------------------------------------------------ build requirements

export interface BuildInstance {
  title: string;
  description: string[];
  requirement: CircuitRequirement;
  start: Circuit;
  /** Display the required truth table. */
  showTable: boolean;
  /** Notes about the toolbox. */
  toolboxGates: GateType[];
  /** For optimisation: gate count of the original circuit. */
  originalGates?: number;
  /** Gate count of a best-known solution (used only for an efficiency bonus). */
  par?: number;
}

export type BuildKind =
  | 'twoGate'
  | 'emergencyOverride'
  | 'nandNot'
  | 'nandAnd'
  | 'nandOr'
  | 'truthTable'
  | 'halfAdder'
  | 'fullAdder'
  | 'optimise';

const TWO_GATE_DEFS: { text: string; fn: CircuitRequirement['fn'] }[] = [
  { text: 'The beacon lights when A is on and B is off.', fn: ([a, b]) => [a! && !b!] },
  { text: 'The beacon lights when A and B are on, or when C is on.', fn: ([a, b, c]) => [(a! && b!) || c!] },
  { text: 'The beacon lights when A or B is on, and C is on.', fn: ([a, b, c]) => [(a! || b!) && c!] },
  { text: 'The beacon lights when A is off or B is on.', fn: ([a, b]) => [!a! || b!] },
];

const OPTIMISE_DEFS: { name: string; par: number; template: CircuitTemplate }[] = [
  {
    name: 'A AND (B OR C), built the long way',
    par: 2,
    template: {
      inputs: ['A', 'B', 'C'],
      outputs: [{ label: 'Q', src: 'o' }],
      gates: [
        { id: 'a1', kind: 'AND', in: ['A', 'B'] },
        { id: 'a2', kind: 'AND', in: ['A', 'C'] },
        { id: 'o', kind: 'OR', in: ['a1', 'a2'] },
      ],
    },
  },
  {
    name: 'a mystery gate, built the long way',
    par: 1,
    template: {
      inputs: ['A', 'B'],
      outputs: [{ label: 'Q', src: 'a' }],
      gates: [
        { id: 'o', kind: 'OR', in: ['A', 'B'] },
        { id: 'n1', kind: 'AND', in: ['A', 'B'] },
        { id: 'n2', kind: 'NOT', in: ['n1'] },
        { id: 'a', kind: 'AND', in: ['o', 'n2'] },
      ],
    },
  },
  {
    name: 'a mystery gate, using double negatives',
    par: 1,
    template: {
      inputs: ['A', 'B'],
      outputs: [{ label: 'Q', src: 'n3' }],
      gates: [
        { id: 'n1', kind: 'NOT', in: ['A'] },
        { id: 'n2', kind: 'NOT', in: ['B'] },
        { id: 'a', kind: 'AND', in: ['n1', 'n2'] },
        { id: 'n3', kind: 'NOT', in: ['a'] },
      ],
    },
  },
  {
    name: 'a mystery gate, built from two AND terms',
    par: 1,
    template: {
      inputs: ['A', 'B'],
      outputs: [{ label: 'Q', src: 'o' }],
      gates: [
        { id: 'a1', kind: 'AND', in: ['A', 'B'] },
        { id: 'n1', kind: 'NOT', in: ['A'] },
        { id: 'n2', kind: 'NOT', in: ['B'] },
        { id: 'a2', kind: 'AND', in: ['n1', 'n2'] },
        { id: 'o', kind: 'OR', in: ['a1', 'a2'] },
      ],
    },
  },
];

function tableText(inputs: string[]): string {
  return `Inputs: ${inputs.join(', ')}.`;
}

/** Evaluate a circuit as a Boolean function (used to derive requirements from an existing circuit). */
export function circuitFunction(c: Circuit, inputs: string[], outputs: string[]): CircuitRequirement['fn'] {
  const table = new Map<string, boolean[]>();
  const ev = checkCircuit(c, { inputs, outputs, fn: () => outputs.map(() => false) });
  for (const row of ev.rows)
    table.set(
      row.inputs.join(''),
      row.actual.map((a) => a === 1),
    );
  return (bits) => table.get(bits.map((b) => (b ? '1' : '0')).join('')) ?? outputs.map(() => false);
}

export function generateBuild(seed: string, kind: BuildKind): BuildInstance {
  const rng = new Rng(seed);
  switch (kind) {
    case 'twoGate': {
      const def = rng.pick(TWO_GATE_DEFS);
      const inputs = def.text.includes('C') ? ['A', 'B', 'C'] : ['A', 'B'];
      return {
        title: 'Beacon controller',
        description: [def.text, tableText(inputs)],
        requirement: { inputs, outputs: ['Beacon'], fn: def.fn, minGates: 2 },
        start: blankWorkspace(inputs, ['Beacon']),
        showTable: true,
        toolboxGates: [...ALL_GATES],
      };
    }
    case 'emergencyOverride':
      return {
        title: 'Emergency override',
        description: [
          'The output activates when either A or B is active, provided C is inactive.',
          'Build any circuit that behaves this way. You choose the gates and the wiring.',
        ],
        requirement: {
          inputs: ['A', 'B', 'C'],
          outputs: ['Override'],
          fn: ([a, b, c]) => [(a! || b!) && !c!],
        },
        start: blankWorkspace(['A', 'B', 'C'], ['Override']),
        showTable: true,
        toolboxGates: [...ALL_GATES],
      };
    case 'nandNot':
      return {
        title: 'NOT from NAND',
        description: ['Build a NOT gate. Only NAND gates are allowed.'],
        requirement: {
          inputs: ['A'],
          outputs: ['Q'],
          fn: ([a]) => [!a!],
          allowedGates: ['NAND'],
          minGates: 1,
        },
        start: blankWorkspace(['A'], ['Q']),
        showTable: true,
        toolboxGates: ['NAND'],
      };
    case 'nandAnd':
      return {
        title: 'AND from NAND',
        description: ['Build an AND gate. Only NAND gates are allowed.'],
        requirement: {
          inputs: ['A', 'B'],
          outputs: ['Q'],
          fn: ([a, b]) => [a! && b!],
          allowedGates: ['NAND'],
          minGates: 1,
        },
        start: blankWorkspace(['A', 'B'], ['Q']),
        showTable: true,
        toolboxGates: ['NAND'],
      };
    case 'nandOr':
      return {
        title: 'OR from NAND',
        description: ['Build an OR gate. Only NAND gates are allowed.'],
        requirement: {
          inputs: ['A', 'B'],
          outputs: ['Q'],
          fn: ([a, b]) => [a! || b!],
          allowedGates: ['NAND'],
          minGates: 1,
        },
        start: blankWorkspace(['A', 'B'], ['Q']),
        showTable: true,
        toolboxGates: ['NAND'],
      };
    case 'halfAdder':
      return {
        title: 'Half-adder',
        description: [
          'Add two single bits A and B.',
          'Sum is the right-hand digit of A + B. Carry is the left-hand digit.',
        ],
        requirement: {
          inputs: ['A', 'B'],
          outputs: ['Sum', 'Carry'],
          fn: ([a, b]) => [Number(a) + Number(b) === 1, a! && b!],
        },
        start: blankWorkspace(['A', 'B'], ['Sum', 'Carry']),
        showTable: true,
        toolboxGates: [...ALL_GATES],
      };
    case 'fullAdder':
      return {
        title: 'Full adder',
        description: [
          'Add three bits: A, B and Carry In.',
          'Sum is the right-hand digit; Carry Out is the left-hand digit.',
        ],
        requirement: {
          inputs: ['A', 'B', 'Cin'],
          outputs: ['Sum', 'Cout'],
          fn: ([a, b, c]) => {
            const s = Number(a) + Number(b) + Number(c);
            return [s % 2 === 1, s >= 2];
          },
        },
        start: blankWorkspace(['A', 'B', 'Cin'], ['Sum', 'Cout']),
        showTable: true,
        toolboxGates: [...ALL_GATES],
      };
    case 'truthTable': {
      const table = generateTruthTable(rng);
      return {
        title: 'Mystery chip',
        description: ['Build a circuit that matches this truth table for inputs A, B and C.'],
        requirement: {
          inputs: ['A', 'B', 'C'],
          outputs: ['Q'],
          fn: (bits) => [table[(Number(bits[0]) << 2) | (Number(bits[1]) << 1) | Number(bits[2])] === 1],
        },
        start: blankWorkspace(['A', 'B', 'C'], ['Q']),
        showTable: true,
        toolboxGates: [...ALL_GATES],
      };
    }
    case 'optimise': {
      const def = rng.pick(OPTIMISE_DEFS);
      const start = buildFromTemplate(def.template, true);
      const inputs = def.template.inputs;
      const outputs = def.template.outputs.map((o) => o.label);
      const gates = def.template.gates.length;
      return {
        title: 'Circuit optimisation',
        description: [
          `The loaded circuit implements ${def.name}.`,
          `Reproduce exactly the same behaviour using fewer than ${gates} gates.`,
        ],
        requirement: { inputs, outputs, fn: circuitFunction(start, inputs, outputs), maxGates: gates - 1 },
        start,
        showTable: true,
        toolboxGates: [...ALL_GATES],
        originalGates: gates,
        par: def.par,
      };
    }
  }
}

/** Random truth table from a small random expression: guaranteed solvable with few gates. */
export function generateTruthTable(rng: Rng): number[] {
  const ops = [
    (a: boolean, b: boolean) => a && b,
    (a: boolean, b: boolean) => a || b,
    (a: boolean, b: boolean) => a !== b,
    (a: boolean, b: boolean) => !(a && b),
    (a: boolean, b: boolean) => !(a || b),
  ];
  for (let guard = 0; guard < 500; guard++) {
    const order = rng.shuffle([0, 1, 2]);
    const neg = [rng.chance(), rng.chance(), rng.chance()];
    const op1 = rng.pick(ops);
    const op2 = rng.pick(ops);
    const fn = (bits: boolean[]) => {
      const l = (i: number) => bits[order[i]!]! !== neg[i]!;
      return op2(op1(l(0), l(1)), l(2));
    };
    const table = allInputRows(3).map((r) => (fn(r.map((x) => x === 1)) ? 1 : 0));
    const ones = table.filter((x) => x === 1).length;
    if (ones < 3 || ones > 5) continue;
    // must depend on all three inputs
    const depends = [0, 1, 2].every((bit) => table.some((v, i) => v !== table[i ^ (4 >> bit)]));
    if (!depends) continue;
    return table;
  }
  return [0, 0, 0, 1, 0, 1, 1, 1];
}

// ------------------------------------------------------------------ gate detective

export interface IdentifyRound {
  gate: GateType;
  /** Observed rows: input tuple -> output. */
  observed: { inputs: (0 | 1)[]; output: 0 | 1 }[];
}

export function generateIdentify(seed: string, rounds: number, pool: GateType[]): IdentifyRound[] {
  const rng = new Rng(seed);
  const chosen = rng.shuffle(pool).slice(0, rounds);
  return chosen.map((gate) => {
    const arity = inputArity(gate);
    const rows = allInputRows(arity);
    let subset: (0 | 1)[][];
    if (arity === 1) subset = rows;
    else {
      // Always include (1,1) and one mixed row so the 3 two-input candidates are distinguishable, plus one more.
      const mixed = rng.pick([rows[1]!, rows[2]!]);
      const rest = rng.pick([rows[0]!, rows[1]!, rows[2]!].filter((r) => r !== mixed));
      subset = rng.shuffle([rows[3]!, mixed, rest]);
    }
    return {
      gate,
      observed: subset.map((r) => ({ inputs: r, output: evalGate(gate, r[0]!, r[1] ?? 0) })),
    };
  });
}

/** Is `candidate` consistent with every observed row? */
export function consistentWith(candidate: GateType, round: IdentifyRound): boolean {
  if (inputArity(candidate) !== round.observed[0]!.inputs.length) return false;
  return round.observed.every((o) => evalGate(candidate, o.inputs[0]!, o.inputs[1] ?? 0) === o.output);
}
