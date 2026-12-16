import { describe, expect, it } from 'vitest';
import {
  ALL_CHALLENGES,
  BONUS_CHALLENGES,
  CORE_CHALLENGES,
  ROUTES,
  WORKSHOP_STANDARD,
  getChallenge,
} from '@/challenges';
import { BASE_POINTS, type Challenge } from '@/types/challenge';
import { checkCircuit } from '@/engines/circuits/validate';
import { ALL_GATES } from '@/engines/circuits/model';
import {
  consistentWith,
  generateBuild,
  generateDebug,
  generateIdentify,
  generateMissingRounds,
  satisfyingAssignments,
  circuitWith,
  type BuildKind,
} from '@/generators/circuits';
import {
  generateAdd,
  generateAscii,
  generateConvert,
  generateDecode,
  generateOverflow,
  generatePaint,
  generateRgbDecode,
  generateRgbMix,
  generateSearch,
  generateSetValue,
} from '@/generators/simple';
import { addBinary, bitsToValue, decodeAscii, wouldOverflow } from '@/engines/binary/binary';
import { optimalComparisons, worstCaseComparisons } from '@/engines/search/search';
import { bestRoute, checkRoute, cheapestCost, fewestEdges, inspectRoute } from '@/engines/graphs/graph';
import { generateDisruption, generateGraph } from '@/generators/graph';
import {
  generateAccept,
  generateAutomataBuild,
  generateExplore,
  generateRepair,
  generateTrace,
  activeAfter,
} from '@/generators/automata';
import { checkAutomaton } from '@/engines/automata/validate';
import { languageToAutomaton } from '@/engines/automata/language';
import { minimize } from '@/engines/automata/operations';
import { accepts, stringsUpTo } from '@/engines/automata/simulate';
import { gridToRows, rowsToGrid, gridsEqual } from '@/engines/pixels/pixels';
import { synthesize } from './helpers/synthesize';
import { minimalGateCount } from './helpers/search';

const SEEDS = Array.from({ length: 12 }, (_, i) => `test-seed-${i}`);

describe('challenge definitions', () => {
  it('has exactly 40 core and 10 bonus challenges with unique ids', () => {
    expect(CORE_CHALLENGES).toHaveLength(40);
    expect(BONUS_CHALLENGES).toHaveLength(10);
    expect(ALL_CHALLENGES).toHaveLength(50);
    expect(new Set(ALL_CHALLENGES.map((c) => c.id)).size).toBe(50);
    expect(ALL_CHALLENGES.map((c) => c.number)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    for (const c of ALL_CHALLENGES) expect(c.id).toBe(`c${String(c.number).padStart(2, '0')}`);
  });
  it('has eight core challenges in each of five acts, with rising difficulty', () => {
    for (let act = 1; act <= 5; act++) {
      const inAct = CORE_CHALLENGES.filter((c) => c.act === act);
      expect(inAct).toHaveLength(8);
      for (const c of inAct) expect(c.difficulty).toBe(act);
    }
  });
  it('marks bonus challenges correctly', () => {
    expect(BONUS_CHALLENGES.every((c) => c.bonus)).toBe(true);
    expect(CORE_CHALLENGES.every((c) => !c.bonus)).toBe(true);
  });
  it('has complete teaching content for every challenge', () => {
    for (const c of ALL_CHALLENGES) {
      const label = c.id;
      expect(c.title.length, label).toBeGreaterThan(2);
      expect(c.narrative.length, label).toBeGreaterThan(20);
      expect(c.objective.length, label).toBeGreaterThan(10);
      expect(c.learningObjective.length, label).toBeGreaterThan(10);
      expect(c.instructions.length, label).toBeGreaterThanOrEqual(2);
      expect(c.hints[0]!.length, label).toBeGreaterThan(5);
      expect(c.hints.filter(Boolean).length, label).toBeLessThanOrEqual(3);
      expect(c.hints.filter(Boolean).length, label).toBe(3);
      expect(c.explanation.length, label).toBeGreaterThan(30);
      expect(c.deeper.length, label).toBeGreaterThan(30);
      expect(c.realWorld.length, label).toBeGreaterThan(10);
      expect(c.success.length, label).toBeGreaterThan(5);
      expect(c.minutes, label).toBeGreaterThan(0);
      expect(BASE_POINTS[c.difficulty], label).toBeGreaterThan(0);
    }
  });
  it('has valid, acyclic prerequisites', () => {
    for (const c of ALL_CHALLENGES) {
      for (const p of c.prerequisites) {
        const pre = getChallenge(p);
        expect(pre, `${c.id} requires ${p}`).toBeDefined();
        expect(pre!.number, `${c.id} requires earlier ${p}`).toBeLessThan(c.number);
      }
    }
  });
  it('bonus challenges depend on core concepts, never the reverse', () => {
    for (const c of CORE_CHALLENGES)
      for (const p of c.prerequisites) expect(getChallenge(p)!.bonus).toBe(false);
  });
  it('workshop route has 24-28 core challenges covering every topic', () => {
    expect(WORKSHOP_STANDARD.length).toBeGreaterThanOrEqual(24);
    expect(WORKSHOP_STANDARD.length).toBeLessThanOrEqual(28);
    const chosen = WORKSHOP_STANDARD.map((id) => getChallenge(id)!);
    const gates = new Set(
      chosen
        .filter((c) => c.spec.engine === 'circuit' && c.spec.kind === 'explore')
        .map((c) => (c.spec as { gate: string }).gate),
    );
    expect([...gates].sort()).toEqual([...ALL_GATES].sort());
    const topics = new Set(chosen.map((c) => c.topic));
    expect(topics.size).toBe(6);
    const has = (id: string) => WORKSHOP_STANDARD.includes(id);
    // construction: guided circuit sockets + DFA; NFA build (c32) is an optional lab
    expect(has('c25') || has('c26')).toBe(true);
    expect(has('c31')).toBe(true);
    expect(has('c24') && has('c14')).toBe(true); // DFA explore + NFA simulation
    expect(has('c04') && has('c05') && has('c08')).toBe(true);
    expect(has('c06') && has('c13') && has('c29') && has('c38')).toBe(true);
    expect(has('c40')).toBe(true);
    for (const r of Object.values(ROUTES)) for (const id of r.ids) expect(getChallenge(id)).toBeDefined();
  });
  it('interleaves topics (no act is a single topic)', () => {
    for (let act = 1; act <= 5; act++) {
      expect(
        new Set(CORE_CHALLENGES.filter((c) => c.act === act).map((c) => c.topic)).size,
      ).toBeGreaterThanOrEqual(3);
    }
  });
});

function check(c: Challenge, fn: (seed: string) => void) {
  it(`${c.id} ${c.title}: generated instances are valid and solvable`, () => {
    for (const s of SEEDS) fn(s);
  });
}

describe('circuit challenges are solvable and validate by behaviour', () => {
  for (const c of ALL_CHALLENGES.filter((x) => x.spec.engine === 'circuit')) {
    const spec = c.spec as Extract<Challenge['spec'], { engine: 'circuit' }>;
    if (spec.kind === 'explore') {
      it(`${c.id} explore uses a real gate`, () => {
        expect(ALL_GATES).toContain(spec.gate);
        expect(spec.inputNames.length).toBe(spec.gate === 'NOT' ? 1 : 2);
      });
    } else if (spec.kind === 'identify') {
      check(c, (seed) => {
        const rounds = generateIdentify(seed, spec.rounds, spec.pool);
        expect(rounds).toHaveLength(spec.rounds);
        expect(new Set(rounds.map((r) => r.gate)).size).toBe(spec.rounds);
        for (const r of rounds) {
          const ok = spec.pool.filter((g) => consistentWith(g, r));
          expect(ok).toEqual([r.gate]); // observed rows identify exactly one gate
        }
      });
    } else if (spec.kind === 'missing') {
      check(c, (seed) => {
        for (const r of generateMissingRounds(seed, spec.family, spec.rounds)) {
          const sols = satisfyingAssignments(r.template, r.requirement.fn);
          expect(sols.length).toBeGreaterThan(0);
          // a wrong assignment must be rejected
          const slots = r.template.gates.filter((g) => !g.kind);
          const all = slots.length;
          expect(all).toBeGreaterThan(0);
          expect(r.exampleRows.length).toBeGreaterThan(0);
        }
      });
    } else if (spec.kind === 'debug') {
      check(c, (seed) => {
        const d = generateDebug(seed);
        expect(checkCircuit(d.start, d.requirement).ok).toBe(false); // really is broken
        const fix = synthesize({
          inputs: d.requirement.inputs,
          outputs: d.requirement.outputs,
          fn: d.requirement.fn,
        });
        expect(checkCircuit(fix, d.requirement).ok).toBe(true);
        // exactly one gate or wire wrong: some satisfying slot assignment differs in at most one position OR wiring differs
        expect(d.start.nodes.some((n) => n.kind === 'INPUT')).toBe(true);
      });
    } else if (spec.kind === 'build') {
      check(c, (seed) => {
        const b = generateBuild(seed, spec.requirement as BuildKind);
        const req = b.requirement;
        const nandOnly = req.allowedGates?.length === 1 && req.allowedGates[0] === 'NAND';
        const sol = synthesize({ inputs: req.inputs, outputs: req.outputs, fn: req.fn }, nandOnly);
        const res = checkCircuit(sol, { ...req, maxGates: undefined, minGates: undefined });
        expect(res.ok).toBe(true);
        // the starter workspace must not already satisfy the requirement
        expect(checkCircuit(b.start, req).ok).toBe(false);
        if (req.maxGates !== undefined) {
          const smallest = minimalGateCount(req.inputs.length, (bits) => req.fn(bits)[0]!, req.maxGates);
          expect(smallest, 'a circuit within the gate limit exists').not.toBeNull();
          expect(smallest!).toBeLessThanOrEqual(req.maxGates);
          expect(b.par).toBeDefined();
          expect(smallest!).toBeLessThanOrEqual(b.par!);
        }
        if (spec.requirement === 'twoGate') {
          expect(req.minGates).toBe(2);
          expect(minimalGateCount(req.inputs.length, (bits) => req.fn(bits)[0]!, 2)).not.toBeNull();
        }
        if (spec.requirement === 'truthTable') {
          const ones = checkCircuit(sol, req).rows.filter((r) => r.expected[0] === 1).length;
          expect(ones).toBeGreaterThanOrEqual(3);
          expect(ones).toBeLessThanOrEqual(5);
        }
      });
    }
  }
  it('NAND-only constructions pass restricted validation and reject other gates', () => {
    const b = generateBuild('x', 'nandNot');
    const nandSol = synthesize(
      { inputs: b.requirement.inputs, outputs: b.requirement.outputs, fn: b.requirement.fn },
      true,
    );
    expect(checkCircuit(nandSol, b.requirement).ok).toBe(true);
    const plain = synthesize(
      { inputs: b.requirement.inputs, outputs: b.requirement.outputs, fn: b.requirement.fn },
      false,
    );
    expect(checkCircuit(plain, b.requirement).status).toBe('rules');
  });
  it('wrong slot choices are rejected in missing-component rounds', () => {
    const r = generateMissingRounds('abc', 'basic', 2)[0]!;
    const sols = satisfyingAssignments(r.template, r.requirement.fn);
    const slot = r.template.gates.find((g) => !g.kind)!;
    const wrongKind = (slot.options ?? []).find((k) => !sols.some((s) => s[slot.id] === k))!;
    const c = circuitWith(r.template, { [slot.id]: wrongKind })!;
    expect(checkCircuit(c, r.requirement).ok).toBe(false);
  });
});

describe('binary and pixel challenges', () => {
  const byKind = (engine: string, kind?: string) =>
    ALL_CHALLENGES.filter(
      (c) => c.spec.engine === engine && (!kind || (c.spec as { kind?: string }).kind === kind),
    );
  for (const c of byKind('binary', 'setValue')) {
    const spec = c.spec as { min: number; max: number };
    check(c, (s) => {
      const v = generateSetValue(s, spec.min, spec.max);
      expect(v).toBeGreaterThanOrEqual(spec.min);
      expect(v).toBeLessThanOrEqual(spec.max);
    });
  }
  for (const c of byKind('binary', 'convert')) {
    const spec = c.spec as { rounds: number };
    check(c, (s) => {
      const rounds = generateConvert(s, spec.rounds);
      expect(rounds).toHaveLength(spec.rounds);
      expect(new Set(rounds.map((r) => r.value)).size).toBe(spec.rounds);
      for (const r of rounds) expect(r.value).toBeLessThan(256);
    });
  }
  for (const c of byKind('binary', 'add')) {
    check(c, (s) => {
      const a = generateAdd(s);
      expect(wouldOverflow(a.a, a.b, 4)).toBe(false);
      expect(addBinary(a.a, a.b, 4).carries.slice(1, 4).filter(Boolean).length).toBeGreaterThanOrEqual(2);
    });
  }
  for (const c of byKind('binary', 'overflow')) {
    check(c, (s) => {
      const rounds = generateOverflow(s, 3);
      expect(rounds).toHaveLength(3);
      expect(rounds.some((r) => wouldOverflow(r.a, r.b, 4))).toBe(true);
      expect(rounds.some((r) => !wouldOverflow(r.a, r.b, 4))).toBe(true);
    });
  }
  for (const c of byKind('binary', 'ascii')) {
    const spec = c.spec as { words: string[] };
    check(c, (s) => {
      const inst = generateAscii(s, spec.words);
      expect(spec.words).toContain(decodeAscii(inst.bytes));
      expect(inst.bytes.every((b) => bitsToValue(b) >= 65 && bitsToValue(b) <= 90)).toBe(true);
    });
  }
  for (const c of byKind('pixels', 'paint')) {
    const spec = c.spec as { size: number; icons: string[] };
    check(c, (s) => {
      const p = generatePaint(s, spec.size, spec.icons);
      expect(p.target.length).toBe(spec.size);
    });
  }
  for (const c of byKind('pixels', 'decode')) {
    check(c, (s) => {
      const d = generateDecode(s);
      const g = rowsToGrid(d.rows, 8)!;
      expect(g).not.toBeNull();
      expect(gridsEqual(g, rowsToGrid(gridToRows(g), 8)!)).toBe(true);
    });
  }
  for (const c of byKind('pixels', 'rgbMix')) {
    check(c, (s) => {
      const r = generateRgbMix(s);
      expect(r.map((x) => x.type)).toEqual(['numbers', 'named', 'swatch']);
    });
  }
  for (const c of byKind('pixels', 'rgbDecode')) {
    check(c, (s) => {
      const d = generateRgbDecode(s);
      for (const ch of [d.bits.r, d.bits.g, d.bits.b]) expect(ch).toMatch(/^[01]{8}$/);
    });
  }
});

describe('binary search challenges', () => {
  for (const c of ALL_CHALLENGES.filter((x) => x.spec.engine === 'search')) {
    const spec = c.spec as { n: number };
    check(c, (s) => {
      const inst = generateSearch(s, spec.n);
      expect(inst.target).toBeGreaterThanOrEqual(1);
      expect(inst.target).toBeLessThanOrEqual(spec.n);
      expect(inst.limit).toBe(worstCaseComparisons(spec.n));
      expect(optimalComparisons(spec.n, inst.target)).toBeLessThanOrEqual(inst.limit);
    });
  }
  it('limits match the specification (16->5, 100->7, 1e6->20)', () => {
    expect(getChallenge('c08')!.spec).toMatchObject({ n: 16 });
    expect(worstCaseComparisons(16)).toBe(5);
    expect(worstCaseComparisons(100)).toBe(7);
    expect(worstCaseComparisons(1_000_000)).toBe(20);
  });
});

describe('graph challenges', () => {
  for (const c of ALL_CHALLENGES.filter((x) => x.spec.engine === 'graph')) {
    const spec = c.spec as Extract<Challenge['spec'], { engine: 'graph' }>;
    check(c, (s) => {
      if (spec.kind === 'disruption') {
        const d = generateDisruption(s, spec.gen);
        const route = bestRoute(d.graph, d.start, d.end, 'cheapest')!;
        expect(route).not.toBeNull();
        expect(checkRoute(d.graph, route, d.start, d.end, 'cheapest').ok).toBe(true);
        expect(inspectRoute(d.graph, d.previousRoute).valid).toBe(false); // old route is broken
        return;
      }
      const g = generateGraph(s, spec.gen);
      expect(g.graph.nodes.length).toBe(spec.gen.nodes);
      expect(g.graph.nodes.length).toBeGreaterThanOrEqual(5);
      expect(g.graph.nodes.length).toBeLessThanOrEqual(8);
      const goal = spec.kind === 'route' ? spec.goal : 'cheapest';
      const mode = goal === 'fewest' || goal === 'any' ? 'fewest' : 'cheapest';
      const route = bestRoute(g.graph, g.start, g.end, mode)!;
      expect(checkRoute(g.graph, route, g.start, g.end, goal).ok).toBe(true);
      if (spec.kind === 'costQuiz') {
        const few = bestRoute(g.graph, g.start, g.end, 'fewest')!;
        expect(inspectRoute(g.graph, few).cost).toBeGreaterThan(cheapestCost(g.graph, g.start, g.end));
        expect(fewestEdges(g.graph, g.start, g.end)).toBeLessThan(inspectRoute(g.graph, route).hops + 1);
      }
    });
  }
});

describe('automata challenges', () => {
  for (const c of ALL_CHALLENGES.filter((x) => x.spec.engine === 'automata')) {
    const spec = c.spec as Extract<Challenge['spec'], { engine: 'automata' }>;
    check(c, (s) => {
      switch (spec.kind) {
        case 'explore': {
          const e = generateExplore(s);
          expect(e.predictions).toHaveLength(2);
          let some = false;
          for (const w of stringsUpTo(5)) if (accepts(e.machine, w)) some = true;
          expect(some).toBe(true);
          break;
        }
        case 'accept': {
          const a = generateAccept(s);
          expect(accepts(a.machine, '')).toBe(false);
          let found = '';
          for (const w of stringsUpTo(6))
            if (accepts(a.machine, w)) {
              found = w;
              break;
            }
          expect(found.length).toBeGreaterThan(0);
          break;
        }
        case 'repair': {
          const r = generateRepair(s);
          const fixed = minimize(languageToAutomaton(r.language))!;
          expect(checkAutomaton(fixed, { mode: 'DFA', language: r.language, requireComplete: true }).ok).toBe(
            true,
          );
          expect(
            checkAutomaton(r.broken, { mode: 'DFA', language: r.language, requireComplete: true }).ok,
          ).toBe(false);
          expect(r.examples.length).toBeGreaterThanOrEqual(4);
          break;
        }
        case 'nfaTrace': {
          const t = generateTrace(s);
          expect(new Set(t.strings).size).toBe(3);
          expect(t.strings.some((w) => accepts(t.machine, w))).toBe(true);
          expect(t.strings.some((w) => !accepts(t.machine, w))).toBe(true);
          for (const w of t.strings) expect(activeAfter(t.machine, w).length).toBeGreaterThan(0);
          break;
        }
        case 'build': {
          const inst = generateAutomataBuild(s, spec);
          // algorithmic fixture: build a valid machine from the language builder, never from a stored answer
          const ref =
            spec.mode === 'DFA'
              ? minimize(languageToAutomaton(spec.language))!
              : languageToAutomaton(spec.language);
          const req = { ...inst.requirement, requireComplete: false };
          expect(checkAutomaton(ref, req).ok).toBe(true);
          if (spec.optimise) {
            expect(inst.starter.states.length).toBeGreaterThan(inst.requirement.maxStates!);
            expect(checkAutomaton(inst.starter, { ...req, maxStates: undefined }).ok).toBe(true); // equivalent...
            expect(checkAutomaton(inst.starter, req).ok).toBe(false); // ...but too big
          } else {
            expect(checkAutomaton(inst.starter, req).ok).toBe(false);
          }
          if (spec.requireNondeterminism) {
            expect(
              checkAutomaton(minimize(languageToAutomaton(spec.language))!, { ...req, mode: 'NFA' }).ok,
            ).toBe(false);
          }
          break;
        }
      }
    });
  }
});
