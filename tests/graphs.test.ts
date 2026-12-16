import { describe, expect, it } from 'vitest';
import {
  bestRoute,
  cheapestAmongFewest,
  cheapestCost,
  checkRoute,
  fewestEdges,
  inspectRoute,
} from '@/engines/graphs/graph';
import { generateDisruption, generateGraph, type GraphGenOptions } from '@/generators/graph';
import { makeGraph } from './helpers/graphs';

describe('route inspection', () => {
  const g = makeGraph([
    ['S', 'A'],
    ['A', 'T'],
    ['S', 'B'],
    ['B', 'C'],
    ['C', 'T'],
  ]);
  it('accepts valid paths', () => {
    expect(inspectRoute(g, ['S', 'A', 'T']).valid).toBe(true);
    expect(inspectRoute(g, ['S', 'B', 'C', 'T']).hops).toBe(3);
  });
  it('rejects missing connections and revisits', () => {
    expect(inspectRoute(g, ['S', 'T']).valid).toBe(false);
    expect(inspectRoute(g, ['S', 'A', 'S']).valid).toBe(false);
  });
  it('undirected edges work both ways', () => {
    expect(inspectRoute(g, ['T', 'A', 'S']).valid).toBe(true);
  });
});

describe('directed edges', () => {
  const g = makeGraph(
    [
      ['S', 'A'],
      ['B', 'A'],
      ['B', 'T'],
      ['A', 'C'],
      ['C', 'T'],
    ],
    { directed: true },
  );
  it('prevents travelling against an arrow', () => {
    const bad = inspectRoute(g, ['S', 'A', 'B']);
    expect(bad.valid).toBe(false);
    expect(bad.reason).toMatch(/opposite direction/);
  });
  it('finds the legal route only', () => {
    expect(checkRoute(g, ['S', 'A', 'C', 'T'], 'S', 'T', 'any').ok).toBe(true);
    expect(fewestEdges(g, 'S', 'T')).toBe(3);
  });
  it('reports disconnected graphs as unreachable', () => {
    const d = makeGraph([
      ['S', 'A'],
      ['B', 'T'],
    ]);
    expect(fewestEdges(d, 'S', 'T')).toBe(Infinity);
    expect(bestRoute(d, 'S', 'T', 'fewest')).toBeNull();
  });
});

describe('shortest paths', () => {
  const g = makeGraph(
    [
      ['S', 'T', 10],
      ['S', 'A', 2],
      ['A', 'B', 2],
      ['B', 'T', 2],
      ['S', 'C', 3],
      ['C', 'T', 3],
    ],
    { weighted: true },
  );
  it('fewest edges is not necessarily cheapest', () => {
    expect(fewestEdges(g, 'S', 'T')).toBe(1);
    expect(cheapestCost(g, 'S', 'T')).toBe(6);
    expect(cheapestAmongFewest(g, 'S', 'T')).toBe(10);
  });
  it('accepts every equally optimal route', () => {
    // S-A-B-T (6) and S-C-T (6) are both optimal
    expect(checkRoute(g, ['S', 'A', 'B', 'T'], 'S', 'T', 'cheapest').ok).toBe(true);
    expect(checkRoute(g, ['S', 'C', 'T'], 'S', 'T', 'cheapest').ok).toBe(true);
    const direct = checkRoute(g, ['S', 'T'], 'S', 'T', 'cheapest');
    expect(direct.ok).toBe(false);
    expect(direct.cost).toBe(10);
  });
  it('validates the submitted route, not just its endpoints', () => {
    expect(checkRoute(g, ['S', 'A'], 'S', 'T', 'any').ok).toBe(false);
    expect(checkRoute(g, ['A', 'B', 'T'], 'S', 'T', 'any').ok).toBe(false);
  });
  it('fewest-edges goal accepts all shortest routes', () => {
    const u = makeGraph([
      ['S', 'A'],
      ['S', 'B'],
      ['A', 'T'],
      ['B', 'T'],
      ['S', 'C'],
      ['C', 'D'],
      ['D', 'T'],
    ]);
    expect(checkRoute(u, ['S', 'A', 'T'], 'S', 'T', 'fewest').ok).toBe(true);
    expect(checkRoute(u, ['S', 'B', 'T'], 'S', 'T', 'fewest').ok).toBe(true);
    expect(checkRoute(u, ['S', 'C', 'D', 'T'], 'S', 'T', 'fewest').ok).toBe(false);
  });
  it('failed edges are unusable', () => {
    const f = { ...g, edges: g.edges.map((e) => (e.a === 'S' && e.b === 'C' ? { ...e, failed: true } : e)) };
    expect(checkRoute(f, ['S', 'C', 'T'], 'S', 'T', 'any').ok).toBe(false);
  });
});

describe('generated graphs are solvable and meet constraints', () => {
  const cases: { name: string; o: GraphGenOptions }[] = [
    { name: 'small undirected', o: { nodes: 5, directed: false, weighted: false, minFewest: 2 } },
    { name: 'unweighted shortest', o: { nodes: 6, directed: false, weighted: false, minFewest: 3 } },
    {
      name: 'directed',
      o: { nodes: 6, directed: true, weighted: false, minFewest: 3, requireDirectionMatters: true },
    },
    {
      name: 'weighted distinct',
      o: { nodes: 6, directed: false, weighted: true, minFewest: 2, requireDistinct: true },
    },
    {
      name: 'weighted directed',
      o: { nodes: 8, directed: true, weighted: true, minFewest: 3, requireDistinct: true },
    },
  ];
  for (const { name, o } of cases) {
    it(name, () => {
      for (let i = 0; i < 25; i++) {
        const { graph, start, end } = generateGraph(`seed-${name}-${i}`, o);
        const fewest = fewestEdges(graph, start, end);
        expect(isFinite(fewest)).toBe(true);
        expect(fewest).toBeGreaterThanOrEqual(o.minFewest ?? 2);
        expect(graph.nodes.length).toBe(o.nodes);
        const route = bestRoute(graph, start, end, o.weighted ? 'cheapest' : 'fewest')!;
        expect(checkRoute(graph, route, start, end, o.weighted ? 'cheapest' : 'fewest').ok).toBe(true);
        if (o.requireDistinct)
          expect(cheapestAmongFewest(graph, start, end)).toBeGreaterThan(cheapestCost(graph, start, end));
        if (o.requireDirectionMatters) {
          expect(fewestEdges({ ...graph, directed: false }, start, end)).toBeLessThan(fewest);
        }
      }
    });
  }
  it('is deterministic for a seed', () => {
    const o: GraphGenOptions = { nodes: 7, directed: true, weighted: true, minFewest: 3 };
    expect(generateGraph('abc', o)).toEqual(generateGraph('abc', o));
    expect(generateGraph('abc', o)).not.toEqual(generateGraph('abd', o));
  });
  it('disrupted graphs still contain a valid, costlier route', () => {
    for (let i = 0; i < 15; i++) {
      const d = generateDisruption(`dis-${i}`, { nodes: 7, directed: true, weighted: true, minFewest: 3 });
      const after = cheapestCost(d.graph, d.start, d.end);
      expect(isFinite(after)).toBe(true);
      const failed = d.graph.edges.find((e) => e.id === d.failedEdge)!;
      expect(failed.failed).toBe(true);
      const prev = { ...d.graph, edges: d.graph.edges.map((e) => ({ ...e, failed: false })) };
      expect(after).toBeGreaterThan(cheapestCost(prev, d.start, d.end));
    }
  });
});
