import { useId } from 'react';
import type { GEdge, Graph } from '@/engines/graphs/graph';

export type EdgeMark = 'route' | 'a' | 'b' | 'prev';

interface Props {
  graph: Graph;
  start: string;
  end: string;
  /** Nodes on the current route (in order). */
  route?: string[];
  marks?: Map<string, EdgeMark>;
  onNode?: (id: string) => void;
  label: string;
}

const R = 22;

function edgeGeometry(graph: Graph, e: GEdge, pos: Map<string, { x: number; y: number }>) {
  const a = pos.get(e.a)!;
  const b = pos.get(e.b)!;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  // spread reciprocal directed edges so both stay visible
  const reciprocal = graph.directed && graph.edges.some((o) => o.a === e.b && o.b === e.a);
  const off = reciprocal ? 7 : 0;
  const x1 = a.x + ux * R + px * off;
  const y1 = a.y + uy * R + py * off;
  const x2 = b.x - ux * (R + (graph.directed ? 4 : 0)) + px * off;
  const y2 = b.y - uy * (R + (graph.directed ? 4 : 0)) + py * off;
  // weight label: midpoint nudged off the line
  const lx = (a.x + b.x) / 2 + px * (reciprocal ? (off > 0 ? 18 : -18) : 12);
  const ly = (a.y + b.y) / 2 + py * (reciprocal ? (off > 0 ? 18 : -18) : 12);
  return { x1, y1, x2, y2, lx, ly };
}

export function GraphView({ graph, start, end, route = [], marks, onNode, label }: Props) {
  const uid = useId().replace(/:/g, '');
  const pos = new Map(graph.nodes.map((n) => [n.id, { x: n.x, y: n.y }]));
  const inRoute = new Set(route);
  const current = route[route.length - 1];

  return (
    <svg className="graph-view" viewBox="-10 -10 620 320" role="group" aria-label={label}>
      <defs>
        {(['route', 'a', 'b', 'prev', 'plain', 'failed'] as const).map((k) => (
          <marker key={k} id={`${uid}-ar-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" className={`garrow garrow--${k}`} />
          </marker>
        ))}
      </defs>
      {graph.edges.map((e) => {
        const g = edgeGeometry(graph, e, pos);
        const mark = e.failed ? 'failed' : (marks?.get(e.id) ?? 'plain');
        return (
          <g key={e.id} className={`gedge gedge--${mark}`}>
            <line x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} markerEnd={graph.directed ? `url(#${uid}-ar-${mark})` : undefined} />
            {e.failed && (
              <text x={(g.x1 + g.x2) / 2} y={(g.y1 + g.y2) / 2 + 4} textAnchor="middle" className="gedge-x" aria-hidden="true">
                ✕
              </text>
            )}
            {graph.weighted && (
              <text x={g.lx} y={g.ly + 4} textAnchor="middle" className="gweight">
                {e.w}
              </text>
            )}
            <title>{`${nodeLabel(graph, e.a)} to ${nodeLabel(graph, e.b)}${graph.weighted ? `, cost ${e.w}` : ''}${e.failed ? ', failed' : ''}`}</title>
          </g>
        );
      })}
      {graph.nodes.map((n) => {
        const role = n.id === start ? 'start' : n.id === end ? 'end' : 'mid';
        const cls = `gnode gnode--${role}${inRoute.has(n.id) ? ' gnode--route' : ''}${n.id === current ? ' gnode--current' : ''}`;
        const name = `Computer ${n.label}${role === 'start' ? ', start' : role === 'end' ? ', destination' : ''}${inRoute.has(n.id) ? ', on your route' : ''}`;
        return (
          <g
            key={n.id}
            className={cls}
            transform={`translate(${n.x} ${n.y})`}
            role={onNode ? 'button' : 'img'}
            tabIndex={onNode ? 0 : undefined}
            aria-label={name}
            data-node={n.id}
            onClick={() => onNode?.(n.id)}
            onKeyDown={(e) => {
              if (onNode && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onNode(n.id);
              }
            }}
          >
            <circle r={R} />
            <text textAnchor="middle" y={5} className="gnode-label">
              {n.label}
            </text>
            {role !== 'mid' && (
              <text textAnchor="middle" y={-R - 7} className="gnode-tag">
                {role === 'start' ? 'START' : 'DESTINATION'}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function nodeLabel(graph: Graph, id: string): string {
  return graph.nodes.find((n) => n.id === id)?.label ?? id;
}
