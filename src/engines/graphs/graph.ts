/** Graph engine: model, route validation and shortest-path algorithms (pure TypeScript). */

export interface GNode {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface GEdge {
  id: string;
  /** For directed graphs the edge goes a -> b. */
  a: string;
  b: string;
  /** Weight (1 for unweighted graphs). */
  w: number;
  /** Failed edges are removed from the usable network (network disruption). */
  failed?: boolean;
}

export interface Graph {
  nodes: GNode[];
  edges: GEdge[];
  directed: boolean;
  weighted: boolean;
}

export type RouteGoal = 'any' | 'fewest' | 'cheapest';

/** Usable edge going from `from` to `to` (respecting direction and failures). */
export function findEdge(g: Graph, from: string, to: string): GEdge | undefined {
  return g.edges.find(
    (e) => !e.failed && ((e.a === from && e.b === to) || (!g.directed && e.a === to && e.b === from)),
  );
}

export function outgoing(g: Graph, from: string): { edge: GEdge; to: string }[] {
  const out: { edge: GEdge; to: string }[] = [];
  for (const e of g.edges) {
    if (e.failed) continue;
    if (e.a === from) out.push({ edge: e, to: e.b });
    else if (!g.directed && e.b === from) out.push({ edge: e, to: e.a });
  }
  return out;
}

export interface RouteInfo {
  valid: boolean;
  reason?: string;
  edges: GEdge[];
  cost: number;
  hops: number;
  /** Index of the first invalid step, if any. */
  badStep?: number;
}

/** Check that consecutive nodes are joined by usable edges and that no node repeats. */
export function inspectRoute(g: Graph, route: string[]): RouteInfo {
  const edges: GEdge[] = [];
  const seen = new Set<string>();
  let cost = 0;
  if (route.length === 0) return { valid: false, reason: 'Choose a route first.', edges, cost, hops: 0 };
  seen.add(route[0]!);
  for (let i = 1; i < route.length; i++) {
    const from = route[i - 1]!;
    const to = route[i]!;
    const e = findEdge(g, from, to);
    if (!e) {
      const reverse = g.directed && g.edges.some((x) => !x.failed && x.a === to && x.b === from);
      return {
        valid: false,
        reason: reverse
          ? 'That connection only works in the opposite direction.'
          : 'Those two computers are not connected.',
        edges,
        cost,
        hops: edges.length,
        badStep: i,
      };
    }
    if (seen.has(to)) {
      return {
        valid: false,
        reason: 'A route cannot visit the same computer twice.',
        edges,
        cost,
        hops: edges.length,
        badStep: i,
      };
    }
    seen.add(to);
    edges.push(e);
    cost += e.w;
  }
  return { valid: true, edges, cost, hops: edges.length };
}

/** Fewest number of edges from s to t (BFS). Infinity when unreachable. */
export function fewestEdges(g: Graph, s: string, t: string): number {
  if (s === t) return 0;
  const dist = new Map<string, number>([[s, 0]]);
  const q = [s];
  while (q.length) {
    const cur = q.shift()!;
    for (const { to } of outgoing(g, cur)) {
      if (!dist.has(to)) {
        dist.set(to, dist.get(cur)! + 1);
        if (to === t) return dist.get(to)!;
        q.push(to);
      }
    }
  }
  return Infinity;
}

/** Minimum total cost from s to t for non-negative weights (Dijkstra). Infinity when unreachable. */
export function cheapestCost(g: Graph, s: string, t: string): number {
  return dijkstra(g, s).cost.get(t) ?? Infinity;
}

/** Dijkstra with lexicographic (cost, hops) so we can also learn the fewest hops among cheapest routes. */
export function dijkstra(g: Graph, s: string): { cost: Map<string, number>; hops: Map<string, number> } {
  const cost = new Map<string, number>([[s, 0]]);
  const hops = new Map<string, number>([[s, 0]]);
  const done = new Set<string>();
  for (;;) {
    let best: string | undefined;
    for (const [id, c] of cost) {
      if (done.has(id)) continue;
      if (best === undefined || c < cost.get(best)!) best = id;
    }
    if (best === undefined) break;
    done.add(best);
    for (const { edge, to } of outgoing(g, best)) {
      const nc = cost.get(best)! + edge.w;
      const nh = hops.get(best)! + 1;
      if (!cost.has(to) || nc < cost.get(to)! || (nc === cost.get(to)! && nh < hops.get(to)!)) {
        if (!done.has(to)) {
          cost.set(to, nc);
          hops.set(to, nh);
        }
      }
    }
  }
  return { cost, hops };
}

/** Cheapest cost among routes that use the fewest possible edges. */
export function cheapestAmongFewest(g: Graph, s: string, t: string): number {
  const fewest = fewestEdges(g, s, t);
  if (!isFinite(fewest)) return Infinity;
  // DP over layers: best cost to reach node using exactly k edges.
  let layer = new Map<string, number>([[s, 0]]);
  for (let k = 0; k < fewest; k++) {
    const next = new Map<string, number>();
    for (const [id, c] of layer) {
      for (const { edge, to } of outgoing(g, id)) {
        const nc = c + edge.w;
        if (!next.has(to) || nc < next.get(to)!) next.set(to, nc);
      }
    }
    layer = next;
  }
  return layer.get(t) ?? Infinity;
}

export interface RouteVerdict {
  ok: boolean;
  message: string;
  cost: number;
  hops: number;
}

/** Validate an actually-submitted route against a goal. Optimality is computed from the graph here. */
export function checkRoute(
  g: Graph,
  route: string[],
  start: string,
  end: string,
  goal: RouteGoal,
): RouteVerdict {
  if (route[0] !== start)
    return { ok: false, message: 'The route must begin at the start computer.', cost: 0, hops: 0 };
  const info = inspectRoute(g, route);
  if (!info.valid)
    return { ok: false, message: info.reason ?? 'Invalid route.', cost: info.cost, hops: info.hops };
  if (route[route.length - 1] !== end) {
    return {
      ok: false,
      message: 'The route has not reached the destination yet.',
      cost: info.cost,
      hops: info.hops,
    };
  }
  if (goal === 'fewest') {
    const best = fewestEdges(g, start, end);
    if (info.hops > best) {
      return {
        ok: false,
        message: `This route works, but it uses ${info.hops} connections. A shorter route exists.`,
        cost: info.cost,
        hops: info.hops,
      };
    }
  }
  if (goal === 'cheapest') {
    const best = cheapestCost(g, start, end);
    if (info.cost > best) {
      return {
        ok: false,
        message: `This route works, but it costs ${info.cost}. A cheaper route exists.`,
        cost: info.cost,
        hops: info.hops,
      };
    }
  }
  return { ok: true, message: 'Route confirmed.', cost: info.cost, hops: info.hops };
}

export function totalReachable(g: Graph, s: string, t: string): boolean {
  return isFinite(fewestEdges(g, s, t));
}

/**
 * Reconstruct one optimal route (computed at runtime from the graph).
 * Used to build disruption scenarios and by tests; never stored in challenge data.
 */
export function bestRoute(g: Graph, s: string, t: string, mode: 'fewest' | 'cheapest'): string[] | null {
  const key = (e: GEdge) => (mode === 'fewest' ? 1 : e.w);
  const dist = new Map<string, number>([[s, 0]]);
  const prev = new Map<string, string>();
  const done = new Set<string>();
  for (;;) {
    let best: string | undefined;
    for (const [id, c] of dist) if (!done.has(id) && (best === undefined || c < dist.get(best)!)) best = id;
    if (best === undefined) break;
    done.add(best);
    for (const { edge, to } of outgoing(g, best)) {
      const nc = dist.get(best)! + key(edge);
      if (!done.has(to) && (!dist.has(to) || nc < dist.get(to)!)) {
        dist.set(to, nc);
        prev.set(to, best);
      }
    }
  }
  if (!dist.has(t)) return null;
  const route = [t];
  while (route[0] !== s) route.unshift(prev.get(route[0]!)!);
  return route;
}
