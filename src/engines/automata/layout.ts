import { type Automaton } from './model';

/** Simple layered layout: BFS depth -> x, index in layer -> y. Mutates nothing. */
export function autoLayout(a: Automaton, xStep = 150, yStep = 120, x0 = 80, y0 = 90): Automaton {
  const depth = new Map<string, number>();
  const order: string[] = [];
  if (a.start) {
    depth.set(a.start, 0);
    const q = [a.start];
    while (q.length) {
      const cur = q.shift()!;
      order.push(cur);
      for (const t of a.transitions) {
        if (t.from === cur && !depth.has(t.to)) {
          depth.set(t.to, depth.get(cur)! + 1);
          q.push(t.to);
        }
      }
    }
  }
  let extra = Math.max(-1, ...[...depth.values()]) + 1;
  for (const s of a.states) if (!depth.has(s.id)) depth.set(s.id, extra++);
  const layers = new Map<number, string[]>();
  for (const s of a.states) {
    const d = depth.get(s.id)!;
    if (!layers.has(d)) layers.set(d, []);
    layers.get(d)!.push(s.id);
  }
  const maxLayer = Math.max(...[...layers.values()].map((l) => l.length));
  return {
    ...a,
    states: a.states.map((s) => {
      const d = depth.get(s.id)!;
      const layer = layers.get(d)!;
      const i = layer.indexOf(s.id);
      const offset = ((maxLayer - layer.length) * yStep) / 2;
      return { ...s, x: x0 + d * xStep, y: y0 + offset + i * yStep };
    }),
  };
}
