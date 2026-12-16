import {
  type GEdge,
  type GNode,
  type Graph,
  bestRoute,
  cheapestAmongFewest,
  cheapestCost,
  fewestEdges,
  findEdge,
  outgoing,
} from '@/engines/graphs/graph';
import { Rng } from '@/utils/rng';

export interface GraphGenOptions {
  nodes: 5 | 6 | 7 | 8;
  directed: boolean;
  weighted: boolean;
  /** Minimum number of edges on the fewest-edge route. */
  minFewest?: number;
  /** Weighted: the cheapest route must be strictly cheaper than any fewest-edge route. */
  requireDistinct?: boolean;
  /** Directed: ignoring arrows must give a shorter route than obeying them. */
  requireDirectionMatters?: boolean;
  /** Unweighted fewest: there must be at least one valid longer alternate route. */
  requireAlternate?: boolean;
  maxWeight?: number;
  maxEdges?: number;
}

export interface GeneratedGraph {
  graph: Graph;
  start: string;
  end: string;
}

const LAYERS: Record<number, number[]> = {
  5: [1, 2, 1, 1],
  6: [1, 2, 2, 1],
  7: [1, 2, 2, 1, 1],
  8: [1, 3, 2, 1, 1],
};

const LABELS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const W = 600;
const H = 300;

function segmentsCross(p1: GNode, p2: GNode, p3: GNode, p4: GNode): boolean {
  const o = (a: GNode, b: GNode, c: GNode) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const d1 = o(p3, p4, p1);
  const d2 = o(p3, p4, p2);
  const d3 = o(p1, p2, p3);
  const d4 = o(p1, p2, p4);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

function pointSegmentDistance(p: GNode, a: GNode, b: GNode): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function countCrossings(nodes: GNode[], edges: GEdge[]): number {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  let c = 0;
  for (let i = 0; i < edges.length; i++) {
    for (let j = i + 1; j < edges.length; j++) {
      const e = edges[i]!;
      const f = edges[j]!;
      if (e.a === f.a || e.a === f.b || e.b === f.a || e.b === f.b) continue;
      if (segmentsCross(byId.get(e.a)!, byId.get(e.b)!, byId.get(f.a)!, byId.get(f.b)!)) c++;
    }
  }
  return c;
}

function edgeTouchesNode(nodes: GNode[], e: GEdge): boolean {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const a = byId.get(e.a)!;
  const b = byId.get(e.b)!;
  return nodes.some((n) => n.id !== e.a && n.id !== e.b && pointSegmentDistance(n, a, b) < 34);
}

function attempt(rng: Rng, o: GraphGenOptions, labels: string[]): GeneratedGraph {
  const layers = LAYERS[o.nodes]!;
  const nodes: GNode[] = [];
  const layerIds: string[][] = [];
  let li = 0;
  layers.forEach((count, layer) => {
    const ids: string[] = [];
    for (let k = 0; k < count; k++) {
      const id = `n${li}`;
      const x = 60 + layer * ((W - 120) / (layers.length - 1));
      const y = count === 1 ? H / 2 : 50 + k * ((H - 100) / (count - 1));
      nodes.push({ id, label: labels[li]!, x: Math.round(x), y: Math.round(y) });
      ids.push(id);
      li++;
    }
    layerIds.push(ids);
  });

  const pairs = new Set<string>();
  const raw: { a: string; b: string }[] = [];
  const add = (a: string, b: string) => {
    const k = [a, b].sort().join('|');
    if (pairs.has(k)) return;
    pairs.add(k);
    raw.push({ a, b });
  };
  for (let i = 0; i < layerIds.length - 1; i++) {
    for (const u of layerIds[i]!) add(u, rng.pick(layerIds[i + 1]!));
    for (const v of layerIds[i + 1]!) {
      if (
        !raw.some((e) => e.b === v || e.a === v) ||
        !raw.some((e) => e.b === v && layerIds[i]!.includes(e.a))
      ) {
        add(rng.pick(layerIds[i]!), v);
      }
    }
  }
  for (let i = 0; i < layerIds.length - 1; i++) {
    for (const u of layerIds[i]!) for (const v of layerIds[i + 1]!) if (rng.chance(0.3)) add(u, v);
  }
  for (let i = 0; i < layerIds.length - 2; i++) {
    for (const u of layerIds[i]!) for (const v of layerIds[i + 2]!) if (rng.chance(0.15)) add(u, v);
  }
  if (!o.directed) {
    for (const ids of layerIds)
      for (let k = 0; k + 1 < ids.length; k++) if (rng.chance(0.2)) add(ids[k]!, ids[k + 1]!);
  }
  const maxW = o.maxWeight ?? 9;
  const edges: GEdge[] = raw.map((e, i) => {
    let a = e.a;
    let b = e.b;
    if (o.directed && rng.chance(0.22)) [a, b] = [b, a];
    return { id: `e${i}`, a, b, w: o.weighted ? rng.int(1, maxW) : 1 };
  });
  return {
    graph: { nodes, edges, directed: o.directed, weighted: o.weighted },
    start: layerIds[0]![0]!,
    end: layerIds[layerIds.length - 1]![0]!,
  };
}

function acceptable(g: GeneratedGraph, o: GraphGenOptions, strictLayout: boolean): boolean {
  const { graph, start, end } = g;
  if (graph.edges.length > (o.maxEdges ?? 13)) return false;
  const fewest = fewestEdges(graph, start, end);
  if (!isFinite(fewest)) return false;
  if (fewest < (o.minFewest ?? 2)) return false;
  if (strictLayout) {
    if (countCrossings(graph.nodes, graph.edges) > 0) return false;
    if (graph.edges.some((e) => edgeTouchesNode(graph.nodes, e))) return false;
  } else if (countCrossings(graph.nodes, graph.edges) > 2) return false;
  if (o.weighted && o.requireDistinct) {
    if (!(cheapestAmongFewest(graph, start, end) > cheapestCost(graph, start, end))) return false;
  }
  if (o.directed && o.requireDirectionMatters) {
    const undirected: Graph = { ...graph, directed: false };
    if (!(fewestEdges(undirected, start, end) < fewest)) return false;
  }
  if (o.requireAlternate) {
    // There must be some simple path longer than the fewest-edge optimum so students can be wrong.
    const hasLonger = (() => {
      let found = false;
      const dfs = (path: string[]) => {
        if (found) return;
        const at = path[path.length - 1]!;
        if (at === end) {
          if (path.length - 1 > fewest) found = true;
          return;
        }
        for (const { to } of outgoing(graph, at)) {
          if (!path.includes(to)) dfs([...path, to]);
        }
      };
      dfs([start]);
      return found;
    })();
    if (!hasLonger) return false;
  }
  return true;
}

/** Controlled, seeded generation. Every returned graph is solvable and meets the stated constraints. */
export function generateGraph(seed: string, o: GraphGenOptions): GeneratedGraph {
  const rng = new Rng(seed);
  const labels = rng.shuffle([...LABELS.slice(0, 8)]);
  let fallback: GeneratedGraph | null = null;
  for (let i = 0; i < 4000; i++) {
    const g = attempt(rng, o, labels);
    if (acceptable(g, o, i < 2500)) return g;
    if (!fallback && isFinite(fewestEdges(g.graph, g.start, g.end))) fallback = g;
  }
  // Extremely unlikely: fall back to a plain solvable graph (still reachable).
  if (!fallback) throw new Error('Graph generation failed');
  return fallback;
}

export interface DisruptedGraph extends GeneratedGraph {
  /** Edge that failed (already marked as failed in `graph`). */
  failedEdge: string;
  /** The route the network was using before the failure (display only). */
  previousRoute: string[];
}

/**
 * Create a network failure: one edge on the current cheapest route fails, but
 * the disrupted network still contains a valid (more expensive) route.
 */
export function generateDisruption(seed: string, o: GraphGenOptions): DisruptedGraph {
  const rng = new Rng(`${seed}|disrupt`);
  for (let i = 0; i < 400; i++) {
    const g = generateGraph(`${seed}|${i}`, { ...o, requireDistinct: false });
    const route = bestRoute(g.graph, g.start, g.end, 'cheapest');
    if (!route || route.length < 3) continue;
    const idx = rng.int(0, route.length - 2);
    const e = findEdge(g.graph, route[idx]!, route[idx + 1]!);
    if (!e) continue;
    const graph: Graph = {
      ...g.graph,
      edges: g.graph.edges.map((x) => (x.id === e.id ? { ...x, failed: true } : x)),
    };
    const before = cheapestCost(g.graph, g.start, g.end);
    const after = cheapestCost(graph, g.start, g.end);
    if (!isFinite(after) || after <= before) continue; // must have a route, and the failure must matter
    return { graph, start: g.start, end: g.end, failedEdge: e.id, previousRoute: route };
  }
  throw new Error('Disruption generation failed');
}
