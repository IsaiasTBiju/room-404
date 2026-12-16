import { useEffect, useMemo, useState } from 'react';
import type { RunnerProps } from '@/components/game/runnerTypes';
import type { GraphSpec } from '@/types/challenge';
import {
  type Graph,
  type RouteGoal,
  bestRoute,
  checkRoute,
  findEdge,
  inspectRoute,
  outgoing,
} from '@/engines/graphs/graph';
import { type GraphGenOptions, generateDisruption, generateGraph } from '@/generators/graph';
import { Rng } from '@/utils/rng';
import { sfx } from '@/services/audio';
import { Feedback } from '../common';
import { type EdgeMark, GraphView, nodeLabel } from './GraphView';

export default function GraphRunner(props: RunnerProps<GraphSpec>) {
  const spec = props.challenge.spec;
  if (spec.kind === 'costQuiz') return <CostQuiz {...props} gen={spec.gen} />;
  if (spec.kind === 'disruption') return <Route {...props} gen={spec.gen} goal="cheapest" disrupted />;
  return <Route {...props} gen={spec.gen} goal={spec.goal} />;
}

const routeText = (g: Graph, r: string[]) => r.map((id) => nodeLabel(g, id)).join(' → ');

function restoreRoute(draft: unknown, g: Graph, start: string): string[] {
  const ids = new Set(g.nodes.map((n) => n.id));
  if (draft && typeof draft === 'object' && Array.isArray((draft as { route?: unknown }).route)) {
    const r = (draft as { route: unknown[] }).route.filter((x): x is string => typeof x === 'string' && ids.has(x));
    if (r[0] === start && new Set(r).size === r.length && inspectRoute(g, r).valid) return r;
  }
  return [start];
}

/* ============================================================ route builder */

const GOAL_TEXT: Record<RouteGoal, string> = {
  any: 'Any valid route works.',
  fewest: 'Use as few connections as possible.',
  cheapest: 'Use the lowest total cost.',
};

function Route({ seed, draft, saveDraft, onComplete, gen, goal, disrupted }: RunnerProps<GraphSpec> & { gen: GraphGenOptions; goal: RouteGoal; disrupted?: boolean }) {
  const inst = useMemo(() => (disrupted ? generateDisruption(seed, gen) : generateGraph(seed, gen)), [seed, gen, disrupted]);
  const { graph, start, end } = inst;
  const previous = disrupted ? (inst as ReturnType<typeof generateDisruption>).previousRoute : null;
  const [route, setRoute] = useState<string[]>(() => restoreRoute(draft, graph, start));
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad' | 'warn'; text: string } | null>(null);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    saveDraft({ route });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  const info = inspectRoute(graph, route);
  const current = route[route.length - 1]!;

  const marks = useMemo(() => {
    const m = new Map<string, EdgeMark>();
    if (previous) {
      for (let i = 1; i < previous.length; i++) {
        const e = graph.edges.find((x) => (x.a === previous[i - 1] && x.b === previous[i]) || (!graph.directed && x.b === previous[i - 1] && x.a === previous[i]));
        if (e) m.set(e.id, 'prev');
      }
    }
    for (const e of info.edges) m.set(e.id, 'route');
    return m;
  }, [graph, previous, info.edges]);

  const step = (id: string) => {
    if (finished) return;
    setMsg(null);
    const at = route.indexOf(id);
    if (at === route.length - 1 && route.length > 1) {
      setRoute(route.slice(0, -1));
      return;
    }
    if (at >= 0) {
      setRoute(route.slice(0, at + 1));
      return;
    }
    if (findEdge(graph, current, id)) {
      sfx.click();
      setRoute([...route, id]);
      return;
    }
    sfx.error();
    const why = inspectRoute(graph, [current, id]).reason ?? 'You cannot go there from here.';
    const failed = graph.edges.some((e) => e.failed && ((e.a === current && e.b === id) || (!graph.directed && e.a === id && e.b === current)));
    setMsg({ kind: 'warn', text: failed ? 'That connection has failed and cannot be used.' : why });
  };

  const submit = () => {
    const v = checkRoute(graph, route, start, end, goal);
    if (v.ok) {
      sfx.success();
      setFinished(true);
      setMsg({ kind: 'ok', text: `Route confirmed: ${routeText(graph, route)}${graph.weighted ? ` (cost ${v.cost})` : ` (${v.hops} connections)`}.` });
      onComplete({ efficient: true });
    } else {
      sfx.error();
      setMsg({ kind: 'bad', text: v.message });
    }
  };

  const options = outgoing(graph, current).filter((o) => !route.includes(o.to));

  return (
    <div className="stack">
      <p style={{ margin: 0 }} className="muted">
        {GOAL_TEXT[goal]}
        {graph.directed && ' Arrows show the direction traffic may flow.'}
        {disrupted && ' The red dashed connection has failed.'}
      </p>
      <GraphView graph={graph} start={start} end={end} route={route} marks={marks} onNode={step} label="Network map. Select computers to extend your route." />
      <div className="route-hud" aria-live="polite">
        <span>
          <span className="hud-label">Route</span> <strong className="mono">{routeText(graph, route)}</strong>
        </span>
        <span>
          <span className="hud-label">Connections</span> <strong className="mono">{info.hops}</strong>
        </span>
        {graph.weighted && (
          <span>
            <span className="hud-label">Total cost</span> <strong className="mono">{info.cost}</strong>
          </span>
        )}
      </div>
      {!finished && (
        <div className="row" role="group" aria-label={`Connections from computer ${nodeLabel(graph, current)}`} style={{ flexWrap: 'wrap' }}>
          <span className="muted">From {nodeLabel(graph, current)}:</span>
          {options.length === 0 && <span className="muted">no unused connections</span>}
          {options.map((o) => (
            <button key={o.edge.id} className="btn btn--sm" onClick={() => step(o.to)}>
              Go to {nodeLabel(graph, o.to)}
              {graph.weighted ? ` (cost ${o.edge.w})` : ''}
            </button>
          ))}
        </div>
      )}
      <div className="row">
        <button className="btn btn--primary" onClick={submit} disabled={finished || current !== end}>
          Send message along this route
        </button>
        <button className="btn" onClick={() => { setRoute([start]); setMsg(null); }} disabled={finished || route.length < 2}>
          Start the route again
        </button>
        <button className="btn" onClick={() => { setRoute(route.slice(0, -1)); setMsg(null); }} disabled={finished || route.length < 2}>
          Undo last step
        </button>
      </div>
      {previous && <p className="muted" style={{ margin: 0 }}>Previous route (grey, now broken): {routeText(graph, previous)}</p>}
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
      {current === end && !finished && !msg && <Feedback kind="info">You have reached the destination. Send the message when you are happy with the route.</Feedback>}
    </div>
  );
}

/* ============================================================ cost quiz (c29) */

function CostQuiz({ seed, onComplete, gen }: RunnerProps<GraphSpec> & { gen: GraphGenOptions }) {
  const inst = useMemo(() => {
    const g = generateGraph(seed, gen);
    const cheap = bestRoute(g.graph, g.start, g.end, 'cheapest')!;
    let few = bestRoute(g.graph, g.start, g.end, 'fewest')!;
    if (few.join() === cheap.join()) few = cheap;
    const swap = new Rng(`${seed}|order`).int(0, 1) === 1;
    const routes = swap ? [few, cheap] : [cheap, few];
    return { ...g, routes, infos: routes.map((r) => inspectRoute(g.graph, r)) };
  }, [seed, gen]);
  const [costs, setCosts] = useState(['', '']);
  const [choice, setChoice] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const [show, setShow] = useState<0 | 1>(0);
  const names = ['A', 'B'];

  const marks = new Map<string, EdgeMark>();
  inst.infos[show]!.edges.forEach((e) => marks.set(e.id, show === 0 ? 'a' : 'b'));

  const check = () => {
    const wrong = [0, 1].filter((i) => costs[i] === '' || Number(costs[i]) !== inst.infos[i]!.cost);
    if (wrong.length) {
      sfx.error();
      setMsg({ kind: 'bad', text: `Check the total for route${wrong.length > 1 ? 's' : ''} ${wrong.map((i) => names[i]).join(' and ')}. Add the cost written on every connection the route uses.` });
      return;
    }
    const better = inst.infos[0]!.cost <= inst.infos[1]!.cost ? 0 : 1;
    if (choice !== better) {
      sfx.error();
      setMsg({ kind: 'bad', text: choice === null ? 'Choose which route is cheaper.' : 'Your totals are right, but compare them again. The cheaper route is the one with the lower total, not necessarily the shorter one.' });
      return;
    }
    sfx.success();
    setFinished(true);
    setMsg({ kind: 'ok', text: `Route ${names[better]} is cheaper. The route with fewer connections is not always the cheapest.` });
    onComplete();
  };

  return (
    <div className="stack">
      <p className="muted" style={{ margin: 0 }}>Numbers on the connections are costs. Two possible routes are listed below. Choose a route to highlight it on the map.</p>
      <GraphView graph={inst.graph} start={inst.start} end={inst.end} route={inst.routes[show]} marks={marks} label={`Network map showing route ${names[show]}`} />
      <div className="quiz-routes">
        {inst.routes.map((r, i) => (
          <div key={i} className={`quiz-route${show === i ? ' is-shown' : ''}`}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <strong>Route {names[i]}</strong>
              <button className="btn btn--sm" aria-pressed={show === i} onClick={() => setShow(i as 0 | 1)}>
                Show on map
              </button>
            </div>
            <p className="mono" style={{ margin: '4px 0' }}>{routeText(inst.graph, r)}</p>
            <p className="muted" style={{ margin: '0 0 6px' }}>{inst.infos[i]!.hops} connections</p>
            <label htmlFor={`cost-${i}`}>Total cost of route {names[i]}</label>
            <input id={`cost-${i}`} className="mono" type="text" inputMode="numeric" value={costs[i]} disabled={finished} onChange={(e) => setCosts(costs.map((c, j) => (j === i ? e.target.value.replace(/[^\d]/g, '').slice(0, 3) : c)))} style={{ width: 120 }} />
          </div>
        ))}
      </div>
      <div className="row" role="group" aria-label="Which route is cheaper?">
        <span>The cheaper route is</span>
        {[0, 1].map((i) => (
          <button key={i} className="btn btn--sm" aria-pressed={choice === i} disabled={finished} onClick={() => setChoice(i)}>
            Route {names[i]}
          </button>
        ))}
      </div>
      <div>
        <button className="btn btn--primary" onClick={check} disabled={finished}>
          Check answers
        </button>
      </div>
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}
