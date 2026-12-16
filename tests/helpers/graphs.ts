import type { Graph } from '@/engines/graphs/graph';

export function makeGraph(
  edges: [string, string, number?][],
  opts: { directed?: boolean; weighted?: boolean } = {},
): Graph {
  const ids = [...new Set(edges.flatMap(([a, b]) => [a, b]))];
  return {
    directed: opts.directed ?? false,
    weighted: opts.weighted ?? false,
    nodes: ids.map((id, i) => ({ id, label: id, x: i * 50, y: 0 })),
    edges: edges.map(([a, b, w], i) => ({ id: `e${i}`, a, b, w: w ?? 1 })),
  };
}
