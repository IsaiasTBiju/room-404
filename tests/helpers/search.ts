/**
 * TEST-ONLY: exhaustive search for the smallest circuit implementing a function.
 * Used to prove optimisation challenges are solvable without a stored answer.
 */
import { ALL_GATES, type GateType, evalGate, inputArity } from '@/engines/circuits/model';
import { allInputRows } from '@/engines/circuits/validate';

export function minimalGateCount(
  inputs: number,
  target: (bits: boolean[]) => boolean,
  maxGates: number,
  allowed: readonly GateType[] = ALL_GATES,
): number | null {
  const rows = allInputRows(inputs);
  const mask = (1 << rows.length) - 1;
  const inputSigs = Array.from({ length: inputs }, (_, i) => {
    let v = 0;
    rows.forEach((r, ri) => {
      if (r[i] === 1) v |= 1 << ri;
    });
    return v;
  });
  let want = 0;
  rows.forEach((r, ri) => {
    if (target(r.map((x) => x === 1))) want |= 1 << ri;
  });
  if (inputSigs.includes(want)) return 0;
  const apply = (g: GateType, a: number, b: number): number => {
    let out = 0;
    for (let ri = 0; ri < rows.length; ri++) {
      const x = ((a >> ri) & 1) as 0 | 1;
      const y = ((b >> ri) & 1) as 0 | 1;
      if (evalGate(g, x, y)) out |= 1 << ri;
    }
    return out & mask;
  };
  const rec = (sigs: number[], used: number): boolean => {
    if (sigs.includes(want)) return true;
    if (used === maxGates) return false;
    for (const g of allowed) {
      if (inputArity(g) === 1) {
        for (const a of sigs) if (rec([...sigs, apply(g, a, 0)], used + 1)) return true;
      } else {
        for (let i = 0; i < sigs.length; i++)
          for (let j = i; j < sigs.length; j++)
            if (rec([...sigs, apply(g, sigs[i]!, sigs[j]!)], used + 1)) return true;
      }
    }
    return false;
  };
  for (let k = 1; k <= maxGates; k++) {
    // iterative deepening: find the smallest k
    const recK = (sigs: number[], used: number): boolean => {
      if (used === k) return sigs[sigs.length - 1] === want || sigs.includes(want);
      for (const g of allowed) {
        if (inputArity(g) === 1) {
          for (const a of sigs) if (recK([...sigs, apply(g, a, 0)], used + 1)) return true;
        } else {
          for (let i = 0; i < sigs.length; i++)
            for (let j = i; j < sigs.length; j++)
              if (recK([...sigs, apply(g, sigs[i]!, sigs[j]!)], used + 1)) return true;
        }
      }
      return false;
    };
    if (recK(inputSigs, 0)) return k;
  }
  void rec;
  return null;
}
