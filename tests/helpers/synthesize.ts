/**
 * TEST-ONLY helpers. They synthesise circuits algorithmically from a Boolean
 * function (sum-of-products, optionally NAND-only) so that tests never need a
 * stored answer bank.
 */
import type { Circuit, GateType } from '@/engines/circuits/model';
import { type CircuitTemplate, type TemplateGate, buildFromTemplate } from '@/engines/circuits/template';
import { allInputRows } from '@/engines/circuits/validate';

export interface SynthSpec {
  inputs: string[];
  outputs: string[];
  fn: (inputs: boolean[]) => boolean[];
}

class Builder {
  gates: TemplateGate[] = [];
  n = 0;
  constructor(private nandOnly: boolean) {}
  g(kind: GateType, ...src: string[]): string {
    const id = `g${this.n++}`;
    this.gates.push({ id, kind, in: src });
    return id;
  }
  not(a: string) {
    return this.nandOnly ? this.g('NAND', a, a) : this.g('NOT', a);
  }
  and(a: string, b: string) {
    return this.nandOnly ? this.not(this.g('NAND', a, b)) : this.g('AND', a, b);
  }
  or(a: string, b: string) {
    return this.nandOnly ? this.g('NAND', this.not(a), this.not(b)) : this.g('OR', a, b);
  }
}

/** Sum-of-products synthesis. Always produces a correct circuit for any function. */
export function synthesize(spec: SynthSpec, nandOnly = false): Circuit {
  const b = new Builder(nandOnly);
  const nots = new Map<string, string>();
  const lit = (name: string, positive: boolean) => {
    if (positive) return name;
    if (!nots.has(name)) nots.set(name, b.not(name));
    return nots.get(name)!;
  };
  const rows = allInputRows(spec.inputs.length);
  const outputs: { label: string; src: string }[] = [];
  spec.outputs.forEach((label, oi) => {
    const terms: string[] = [];
    for (const row of rows) {
      if (!spec.fn(row.map((x) => x === 1))[oi]) continue;
      let term = lit(spec.inputs[0]!, row[0] === 1);
      for (let i = 1; i < row.length; i++) term = b.and(term, lit(spec.inputs[i]!, row[i] === 1));
      terms.push(term);
    }
    if (terms.length === 0) {
      // constant 0: A AND NOT A
      const a = spec.inputs[0]!;
      terms.push(b.and(a, lit(a, false)));
    }
    let acc = terms[0]!;
    for (let i = 1; i < terms.length; i++) acc = b.or(acc, terms[i]!);
    outputs.push({ label, src: acc });
  });
  const t: CircuitTemplate = { inputs: spec.inputs, outputs, gates: b.gates };
  return buildFromTemplate(t, true);
}
