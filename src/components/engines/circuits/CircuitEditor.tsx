import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, Redo2, Trash2, Undo2 } from 'lucide-react';
import {
  type Circuit,
  type CircuitNode,
  type GateType,
  type Signal,
  ALL_GATES,
  GATE_INFO,
  inputArity,
  isGate,
  newId,
} from '@/engines/circuits/model';
import { type SimResult, simulate } from '@/engines/circuits/simulate';
import {
  type Pt,
  bodyEndX,
  bubbleX,
  gateBodyPath,
  gateExtraPath,
  hasBubble,
  inPortPos,
  outPortPos,
  portLayout,
  wirePath,
} from './geometry';

type PortRef = { node: string; side: 'out' } | { node: string; side: 'in'; port: number };

export interface CircuitEditorProps {
  circuit: Circuit;
  commit: (c: Circuit) => void;
  undo?: () => void;
  redo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  inputs: Record<string, 0 | 1>;
  setInput: (id: string, v: 0 | 1) => void;
  /** Gates the student may place. Empty = no toolbox. */
  toolbox?: GateType[];
  /** Allow changing the type of an existing (unlocked) gate. */
  canRetype?: boolean;
  /** Structure cannot be edited (switches still work). */
  readOnly?: boolean;
  /** Let the student add and remove inputs and outputs (lab mode). */
  freeIO?: boolean;
  /** Override simulation (used for placeholder components). */
  sim?: SimResult;
  /** Nodes drawn as unknown "?" boxes. */
  placeholders?: ReadonlySet<string>;
  /** Nodes to flag (e.g. failing component). */
  flagged?: ReadonlySet<string>;
  height?: number;
}

const MIN_W = 760;
const MIN_H = 380;
const nodeSize = (n: CircuitNode) => portLayout(n.kind);

function sigClass(s: Signal): string {
  return s === 1 ? 'sig1' : s === 0 ? 'sig0' : 'sigx';
}

function samePort(a: PortRef, b: PortRef): boolean {
  if (a.node !== b.node || a.side !== b.side) return false;
  return a.side === 'out' || (b.side === 'in' && a.port === b.port);
}

export function CircuitEditor(props: CircuitEditorProps) {
  const {
    circuit,
    commit,
    inputs,
    setInput,
    toolbox = [],
    canRetype,
    readOnly,
    freeIO,
    placeholders,
    flagged,
  } = props;
  const svgRef = useRef<SVGSVGElement>(null);
  const [selected, setSelected] = useState<{ type: 'node' | 'wire'; id: string } | null>(null);
  const [pending, setPending] = useState<PortRef | null>(null);
  const [cursor, setCursor] = useState<Pt | null>(null);
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number; pos: Pt; moved: boolean } | null>(
    null,
  );
  const [wiring, setWiring] = useState<{ from: PortRef; start: Pt; moved: boolean } | null>(null);
  const [status, setStatus] = useState('');

  const sim = useMemo(() => props.sim ?? simulate(circuit, inputs), [props.sim, circuit, inputs]);

  // Node positions with in-progress drag applied.
  const posOf = useCallback(
    (n: CircuitNode): Pt => (drag && drag.id === n.id ? drag.pos : { x: n.x, y: n.y }),
    [drag],
  );
  const byId = useMemo(() => new Map(circuit.nodes.map((n) => [n.id, n])), [circuit.nodes]);

  const world = useMemo(() => {
    let w = MIN_W;
    let h = MIN_H;
    for (const n of circuit.nodes) {
      w = Math.max(w, n.x + 160);
      h = Math.max(h, n.y + 120);
    }
    return { w, h };
  }, [circuit.nodes]);

  const toWorld = (e: { clientX: number; clientY: number }): Pt => {
    const svg = svgRef.current!;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  };

  // -------------------------------------------------------------- edits
  const connect = useCallback(
    (a: PortRef, b: PortRef) => {
      if (readOnly) return;
      const out = a.side === 'out' ? a : b.side === 'out' ? b : null;
      const inp = a.side === 'in' ? a : b.side === 'in' ? b : null;
      if (!out || !inp || inp.side !== 'in' || out.node === inp.node) {
        setStatus('Connect an output (right side) to an input (left side).');
        return;
      }
      const wires = circuit.wires.filter((w) => !(w.to === inp.node && w.port === inp.port));
      wires.push({ id: newId('w'), from: out.node, to: inp.node, port: inp.port });
      commit({ ...circuit, wires });
      setStatus('Wire connected.');
    },
    [circuit, commit, readOnly],
  );

  const activate = useCallback(
    (ref: PortRef) => {
      if (readOnly) return;
      setSelected(null);
      if (!pending) {
        setPending(ref);
        setStatus('Now choose the other end of the wire.');
        return;
      }
      if (samePort(pending, ref)) {
        setPending(null);
        return;
      }
      connect(pending, ref);
      setPending(null);
    },
    [pending, connect, readOnly],
  );

  const removeNode = useCallback(
    (id: string) => {
      const n = byId.get(id);
      if (!n || n.locked || readOnly) return;
      commit({
        nodes: circuit.nodes.filter((x) => x.id !== id),
        wires: circuit.wires.filter((w) => w.from !== id && w.to !== id),
      });
      setSelected(null);
      setStatus('Component removed.');
    },
    [byId, circuit, commit, readOnly],
  );

  const removeWire = useCallback(
    (id: string) => {
      if (readOnly) return;
      commit({ ...circuit, wires: circuit.wires.filter((w) => w.id !== id) });
      setSelected(null);
      setStatus('Wire removed.');
    },
    [circuit, commit, readOnly],
  );

  const deleteSelected = useCallback(() => {
    if (!selected) return;
    if (selected.type === 'node') removeNode(selected.id);
    else removeWire(selected.id);
  }, [selected, removeNode, removeWire]);

  const addGate = (kind: GateType) => {
    if (readOnly) return;
    const taken = circuit.nodes.map((n) => ({ x: n.x, y: n.y }));
    let at: Pt = { x: 200, y: 40 };
    outer: for (let y = 30; y < 560; y += 90) {
      for (let x = 170; x < 560; x += 120) {
        if (taken.every((t) => Math.abs(t.x - x) > 90 || Math.abs(t.y - y) > 62)) {
          at = { x, y };
          break outer;
        }
      }
    }
    const node: CircuitNode = { id: newId('g'), kind, x: at.x, y: at.y };
    commit({ ...circuit, nodes: [...circuit.nodes, node] });
    setSelected({ type: 'node', id: node.id });
    setStatus(`${kind} gate added. Drag it where you like.`);
  };

  const addIO = (kind: 'INPUT' | 'OUTPUT') => {
    const existing = circuit.nodes.filter((n) => n.kind === kind);
    const labels = kind === 'INPUT' ? 'ABCDEF' : 'QRSTUV';
    const label = [...labels].find((l) => !circuit.nodes.some((n) => n.kind === kind && n.label === l));
    if (!label || existing.length >= 6) return;
    const node: CircuitNode = {
      id: newId(kind === 'INPUT' ? 'i' : 'o'),
      kind,
      label,
      x: kind === 'INPUT' ? 20 : 640,
      y: 40 + existing.length * 90,
    };
    commit({ ...circuit, nodes: [...circuit.nodes, node] });
  };

  const retype = (id: string, kind: GateType) => {
    const n = byId.get(id);
    if (!n || readOnly || n.locked) return;
    const arity = inputArity(kind);
    commit({
      nodes: circuit.nodes.map((x) => (x.id === id ? { ...x, kind } : x)),
      wires: circuit.wires.filter((w) => !(w.to === id && w.port >= arity)),
    });
  };

  // -------------------------------------------------------------- pointer handling
  const onNodePointerDown = (e: React.PointerEvent, n: CircuitNode) => {
    if (e.button !== 0) return;
    const p = toWorld(e);
    e.stopPropagation();
    setSelected({ type: 'node', id: n.id });
    setPending(null);
    if (readOnly) return;
    svgRef.current?.setPointerCapture(e.pointerId);
    setDrag({ id: n.id, dx: p.x - n.x, dy: p.y - n.y, pos: { x: n.x, y: n.y }, moved: false });
  };

  const onPortPointerDown = (e: React.PointerEvent, ref: PortRef) => {
    if (e.button !== 0 || readOnly) return;
    e.stopPropagation();
    svgRef.current?.setPointerCapture(e.pointerId);
    const start = toWorld(e);
    setWiring({ from: ref, start, moved: false });
    setCursor(start);
  };

  const onMove = (e: React.PointerEvent) => {
    const p = toWorld(e);
    if (drag) {
      const nx = Math.min(world.w - 90, Math.max(0, p.x - drag.dx));
      const ny = Math.min(world.h - 70, Math.max(0, p.y - drag.dy));
      const moved = drag.moved || Math.hypot(nx - drag.pos.x, ny - drag.pos.y) > 1.5;
      setDrag({ ...drag, pos: { x: Math.round(nx), y: Math.round(ny) }, moved });
    }
    if (wiring) {
      setCursor(p);
      if (!wiring.moved && Math.hypot(p.x - wiring.start.x, p.y - wiring.start.y) > 8)
        setWiring({ ...wiring, moved: true });
    } else if (pending) setCursor(p);
  };

  const onUp = (e: React.PointerEvent) => {
    if (drag) {
      if (drag.moved && !readOnly) {
        commit({
          ...circuit,
          nodes: circuit.nodes.map((n) => (n.id === drag.id ? { ...n, x: drag.pos.x, y: drag.pos.y } : n)),
        });
      }
      setDrag(null);
    }
    if (wiring) {
      const from = wiring.from;
      const moved = wiring.moved;
      setWiring(null);
      if (moved) {
        const el = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest('[data-port]') as SVGElement | null;
        if (el) {
          const node = el.dataset.node!;
          const side = el.dataset.side;
          const target: PortRef =
            side === 'out' ? { node, side: 'out' } : { node, side: 'in', port: Number(el.dataset.port) };
          if (!samePort(from, target)) connect(from, target);
        }
        setPending(null);
      } else {
        activate(from);
      }
    }
  };

  const onBackgroundDown = () => {
    setSelected(null);
    setPending(null);
    setCursor(null);
  };

  // keyboard on the whole editor
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setPending(null);
      setWiring(null);
      return;
    }
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) props.redo?.();
      else props.undo?.();
    } else if (mod && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      props.redo?.();
    } else if (
      (e.key === 'Delete' || e.key === 'Backspace') &&
      selected &&
      !(e.target instanceof HTMLSelectElement)
    ) {
      e.preventDefault();
      deleteSelected();
    }
  };

  useEffect(() => {
    if (selected?.type === 'node' && !byId.has(selected.id)) setSelected(null);
  }, [byId, selected]);

  const moveByKey = (e: React.KeyboardEvent, n: CircuitNode) => {
    const step = e.shiftKey ? 30 : 10;
    const d: Record<string, Pt> = {
      ArrowLeft: { x: -step, y: 0 },
      ArrowRight: { x: step, y: 0 },
      ArrowUp: { x: 0, y: -step },
      ArrowDown: { x: 0, y: step },
    };
    const m = d[e.key];
    if (m && !readOnly) {
      e.preventDefault();
      commit({
        ...circuit,
        nodes: circuit.nodes.map((x) =>
          x.id === n.id ? { ...x, x: Math.max(0, x.x + m.x), y: Math.max(0, x.y + m.y) } : x,
        ),
      });
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (e.target === e.currentTarget) {
        e.preventDefault();
        if (n.kind === 'INPUT') setInput(n.id, inputs[n.id] === 1 ? 0 : 1);
        else setSelected({ type: 'node', id: n.id });
      }
    }
  };

  const selectedNode = selected?.type === 'node' ? byId.get(selected.id) : undefined;
  const issueByNode = new Map(sim.issues.filter((i) => i.nodeId).map((i) => [i.nodeId!, i.message]));

  // -------------------------------------------------------------- render helpers
  const portEl = (n: CircuitNode, ref: PortRef, p: Pt, name: string, hasWire: boolean, problem: boolean) => {
    const active = pending && samePort(pending, ref);
    const compatible = pending && pending.side !== ref.side && pending.node !== ref.node;
    return (
      <g
        key={`${n.id}-${ref.side}-${'port' in ref ? ref.port : 0}`}
        className={`port${active ? ' port--active' : ''}${compatible ? ' port--compatible' : ''}${problem ? ' port--problem' : ''}${hasWire ? ' port--wired' : ''}`}
        data-port={'port' in ref ? ref.port : 0}
        data-node={n.id}
        data-side={ref.side}
        role="button"
        tabIndex={readOnly ? -1 : 0}
        aria-label={name}
        aria-pressed={!!active}
        onPointerDown={(e) => onPortPointerDown(e, ref)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            activate(ref);
          } else if ((e.key === 'Delete' || e.key === 'Backspace') && ref.side === 'in') {
            e.preventDefault();
            e.stopPropagation();
            const w = circuit.wires.find((x) => x.to === ref.node && x.port === ref.port);
            if (w) removeWire(w.id);
          }
        }}
      >
        <circle className="port-hit" cx={p.x} cy={p.y} r={13} />
        <circle className="port-dot" cx={p.x} cy={p.y} r={5.5} />
      </g>
    );
  };

  const nodeEl = (n: CircuitNode) => {
    const at = posOf(n);
    const lay = nodeSize(n);
    const isSel = selected?.type === 'node' && selected.id === n.id;
    const val = sim.values[n.id];
    const isPlaceholder = placeholders?.has(n.id);
    const label = n.label ?? n.kind;
    const cls = `cnode cnode--${n.kind === 'INPUT' ? 'input' : n.kind === 'OUTPUT' ? 'output' : 'gate'}${isSel ? ' cnode--selected' : ''}${flagged?.has(n.id) ? ' cnode--flagged' : ''}${
      n.locked ? ' cnode--locked' : ''
    }`;
    return (
      <g
        key={n.id}
        className={cls}
        transform={`translate(${at.x} ${at.y})`}
        tabIndex={0}
        role="group"
        aria-label={
          n.kind === 'INPUT'
            ? `Input switch ${label}, currently ${inputs[n.id] ?? 0}. Press Enter to toggle.`
            : n.kind === 'OUTPUT'
              ? `Output bulb ${label}, currently ${val === undefined ? 'unknown' : val === 1 ? 'on' : 'off'}`
              : isPlaceholder
                ? 'Unknown component'
                : `${n.kind} gate. Arrow keys move it.`
        }
        onPointerDown={(e) => onNodePointerDown(e, n)}
        onKeyDown={(e) => moveByKey(e, n)}
      >
        {n.kind === 'INPUT' && (
          <g
            className={`switch-svg ${inputs[n.id] === 1 ? 'switch-svg--on' : ''}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setInput(n.id, inputs[n.id] === 1 ? 0 : 1)}
            role="switch"
            aria-checked={inputs[n.id] === 1}
            aria-label={`Switch ${label}`}
            tabIndex={-1}
          >
            <rect x="2" y="8" width="52" height="40" rx="6" className="sw-body" />
            <rect x={inputs[n.id] === 1 ? 28 : 6} y="12" width="22" height="32" rx="4" className="sw-knob" />
            <text x={inputs[n.id] === 1 ? 17 : 39} y="33" textAnchor="middle" className="sw-val">
              {inputs[n.id] === 1 ? '1' : '0'}
            </text>
            <line x1="54" y1="28" x2="64" y2="28" className="lead" />
          </g>
        )}
        {n.kind === 'OUTPUT' && (
          <g>
            <line x1="0" y1="28" x2="12" y2="28" className="lead" />
            <circle
              cx="36"
              cy="28"
              r="22"
              className={`bulb-svg ${val === 1 ? 'bulb-svg--on' : val === 0 ? 'bulb-svg--off' : 'bulb-svg--x'}`}
            />
            <text x="36" y="33" textAnchor="middle" className="bulb-val">
              {val === undefined ? '?' : val}
            </text>
          </g>
        )}
        {isGate(n.kind) &&
          (isPlaceholder ? (
            <g>
              <rect x="6" y="4" width="62" height="48" rx="6" className="gate-body gate-body--unknown" />
              <text x="37" y="38" textAnchor="middle" className="unknown-q">
                ?
              </text>
              <line x1="0" y1="17" x2="6" y2="17" className="lead" />
              {inputArity(n.kind) === 2 && <line x1="0" y1="39" x2="6" y2="39" className="lead" />}
              <line x1="68" y1="28" x2="82" y2="28" className="lead" />
            </g>
          ) : (
            <g>
              {inputArity(n.kind) === 2 ? (
                <>
                  <line x1="0" y1="17" x2="14" y2="17" className="lead" />
                  <line x1="0" y1="39" x2="14" y2="39" className="lead" />
                </>
              ) : (
                <line x1="0" y1="28" x2="8" y2="28" className="lead" />
              )}
              <path d={gateBodyPath(n.kind)} className="gate-body" />
              {gateExtraPath(n.kind) && <path d={gateExtraPath(n.kind)!} className="gate-extra" />}
              {hasBubble(n.kind) && <circle cx={bubbleX(n.kind)} cy="28" r="5" className="gate-bubble" />}
              <line x1={bodyEndX(n.kind)} y1="28" x2="82" y2="28" className={`lead ${sigClass(val)}`} />
            </g>
          ))}
        <text x={lay.width / 2} y={lay.height + 12} textAnchor="middle" className="node-label">
          {n.kind === 'INPUT' || n.kind === 'OUTPUT' ? label : isPlaceholder ? (n.label ?? '') : n.kind}
        </text>
        {lay.ins.map((p, i) =>
          portEl(
            n,
            { node: n.id, side: 'in', port: i },
            p,
            `${n.kind === 'OUTPUT' ? 'Bulb ' + label : n.kind + ' gate'} input ${i + 1}`,
            circuit.wires.some((w) => w.to === n.id && w.port === i),
            !!issueByNode.get(n.id) && !circuit.wires.some((w) => w.to === n.id && w.port === i),
          ),
        )}
        {lay.out &&
          portEl(
            n,
            { node: n.id, side: 'out' },
            lay.out,
            `${n.kind === 'INPUT' ? 'Switch ' + label : n.kind + ' gate'} output`,
            circuit.wires.some((w) => w.from === n.id),
            false,
          )}
      </g>
    );
  };

  const wiresEl = circuit.wires.map((w) => {
    const a = byId.get(w.from);
    const b = byId.get(w.to);
    if (!a || !b) return null;
    const p1 = outPortPos(a.kind, posOf(a));
    const p2 = inPortPos(b.kind, w.port, posOf(b));
    const d = wirePath(p1, p2);
    const sig = sim.wireValues[w.id];
    const isSel = selected?.type === 'wire' && selected.id === w.id;
    return (
      <g key={w.id} className={`wire ${sigClass(sig)}${isSel ? ' wire--selected' : ''}`}>
        <path d={d} className="wire-line" />
        {sig === 1 && <path d={d} className="wire-flow" />}
        <path
          d={d}
          className="wire-hit"
          onPointerDown={(e) => {
            e.stopPropagation();
            setSelected({ type: 'wire', id: w.id });
            setPending(null);
          }}
        />
      </g>
    );
  });

  // rubber band
  let rubber: React.ReactNode = null;
  const src = wiring?.from ?? pending;
  if (src && cursor) {
    const n = byId.get(src.node);
    if (n) {
      const p = src.side === 'out' ? outPortPos(n.kind, posOf(n)) : inPortPos(n.kind, src.port, posOf(n));
      rubber = (
        <path d={src.side === 'out' ? wirePath(p, cursor) : wirePath(cursor, p)} className="wire-rubber" />
      );
    }
  }

  const gateButtons = toolbox.length ? toolbox : [];

  return (
    <div className="circuit-editor" onKeyDown={onKeyDown}>
      {(!readOnly || freeIO) && (
        <div className="engine-toolbar" role="toolbar" aria-label="Circuit tools">
          {gateButtons.map((g) => (
            <button key={g} className="btn btn--sm" onClick={() => addGate(g)} title={GATE_INFO[g].rule}>
              <Plus size={14} /> {g}
            </button>
          ))}
          {freeIO && (
            <>
              <button className="btn btn--sm" onClick={() => addIO('INPUT')}>
                <Plus size={14} /> Switch
              </button>
              <button className="btn btn--sm" onClick={() => addIO('OUTPUT')}>
                <Plus size={14} /> Bulb
              </button>
            </>
          )}
          <span className="spacer" />
          {props.undo && (
            <>
              <button
                className="btn btn--sm btn--icon"
                onClick={props.undo}
                disabled={!props.canUndo}
                aria-label="Undo"
              >
                <Undo2 size={16} />
              </button>
              <button
                className="btn btn--sm btn--icon"
                onClick={props.redo}
                disabled={!props.canRedo}
                aria-label="Redo"
              >
                <Redo2 size={16} />
              </button>
            </>
          )}
          <button
            className="btn btn--sm btn--danger"
            onClick={deleteSelected}
            disabled={!selected || (selected.type === 'node' && !!selectedNode?.locked)}
            aria-label="Delete selected"
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      )}
      {selectedNode &&
        isGate(selectedNode.kind) &&
        canRetype &&
        !selectedNode.locked &&
        !readOnly &&
        !placeholders?.has(selectedNode.id) && (
          <div className="row" style={{ marginBottom: 8 }}>
            <label htmlFor="retype" style={{ margin: 0 }}>
              Change selected gate to
            </label>
            <select
              id="retype"
              style={{ width: 'auto' }}
              value={selectedNode.kind}
              onChange={(e) => retype(selectedNode.id, e.target.value as GateType)}
            >
              {ALL_GATES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        )}
      <svg
        ref={svgRef}
        className="circuit-svg"
        viewBox={`0 0 ${world.w} ${world.h}`}
        style={{ minHeight: props.height }}
        role="application"
        aria-label="Circuit workspace. Tab to a port and press Enter, then Tab to another port and press Enter to connect them."
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          setDrag(null);
          setWiring(null);
        }}
        onPointerDown={onBackgroundDown}
      >
        <defs>
          <pattern id="cgrid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M30 0H0V30" fill="none" stroke="rgba(43,227,255,0.07)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={world.w} height={world.h} fill="url(#cgrid)" />
        {wiresEl}
        {rubber}
        {circuit.nodes.map(nodeEl)}
      </svg>
      <div className="sr-only" aria-live="polite">
        {status}
      </div>
      {(pending || status) && (
        <p className="small muted" style={{ margin: '6px 0 0' }} aria-hidden="true">
          {pending ? 'Wiring: click the other end, or press Escape to cancel.' : status}
        </p>
      )}
      <p className="small muted" style={{ margin: '4px 0 0' }}>
        <Minus size={12} style={{ verticalAlign: '-2px' }} /> Drag from one port to another (or click one then
        the other) to wire. Click a wire or gate, then Delete.
      </p>
    </div>
  );
}
