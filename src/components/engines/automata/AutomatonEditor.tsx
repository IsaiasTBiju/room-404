import { useMemo, useRef, useState } from 'react';
import { Circle, CircleDot, Flag, Plus, Redo2, Trash2, Undo2 } from 'lucide-react';
import { type Automaton, type Sym, ALPHABET, newAutomatonId } from '@/engines/automata/model';
import { MAX_EDITOR_STATES } from '@/engines/automata/validate';

interface Pt {
  x: number;
  y: number;
}

export interface AutomatonEditorProps {
  automaton: Automaton;
  commit: (a: Automaton) => void;
  undo?: () => void;
  redo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  /** States cannot be added, removed or have flags changed (repair challenges). */
  lockStates?: boolean;
  /** Transitions cannot be edited either (pure viewer). */
  readOnly?: boolean;
  /** Currently active states (simulation). */
  active?: ReadonlySet<string>;
  /** Tint active states as accepted / rejected once a run has finished. */
  verdict?: 'accept' | 'reject' | null;
  /** Transitions just taken (highlight). */
  lastEdges?: ReadonlySet<string>;
  maxStates?: number;
  height?: number;
  /** Show the alternative transition-table editor. */
  showTable?: boolean;
}

const R = 22;
/** Self-loop curves rise this far above a state centre — viewBox must include it. */
const LOOP_PAD = 86;
const START_PAD = 56;
const MIN_W_EDIT = 480;
const MIN_H_EDIT = 220;

function dirTo(a: Pt, b: Pt): Pt {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
}

interface EdgeGroup {
  key: string;
  from: string;
  to: string;
  symbols: Sym[];
  ids: string[];
}

function groupEdges(a: Automaton): EdgeGroup[] {
  const map = new Map<string, EdgeGroup>();
  for (const t of a.transitions) {
    const key = `${t.from}>${t.to}`;
    let g = map.get(key);
    if (!g) {
      g = { key, from: t.from, to: t.to, symbols: [], ids: [] };
      map.set(key, g);
    }
    if (!g.symbols.includes(t.symbol)) g.symbols.push(t.symbol);
    g.ids.push(t.id);
  }
  for (const g of map.values()) g.symbols.sort();
  return [...map.values()];
}

export function AutomatonEditor(props: AutomatonEditorProps) {
  const { automaton: a, commit, lockStates, readOnly, active, verdict, lastEdges, showTable = true } = props;
  const maxStates = props.maxStates ?? MAX_EDITOR_STATES;
  const svgRef = useRef<SVGSVGElement>(null);
  const [selected, setSelected] = useState<{ type: 'state' | 'edge'; id: string } | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [cursor, setCursor] = useState<Pt | null>(null);
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number; pos: Pt; moved: boolean } | null>(
    null,
  );
  const [wiring, setWiring] = useState<{ from: string; start: Pt; moved: boolean } | null>(null);
  const [labels, setLabels] = useState<Sym[]>(['0']);
  const [status, setStatus] = useState('');

  const byId = useMemo(() => new Map(a.states.map((s) => [s.id, s])), [a.states]);
  const pos = (id: string): Pt => {
    if (drag && drag.id === id) return drag.pos;
    const s = byId.get(id)!;
    return { x: s.x, y: s.y };
  };
  const groups = useMemo(() => groupEdges(a), [a]);
  const world = useMemo(() => {
    if (a.states.length === 0) {
      return { minX: 0, minY: 0, w: MIN_W_EDIT, h: MIN_H_EDIT };
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const s of a.states) {
      const startExtra = a.start === s.id ? START_PAD : 0;
      minX = Math.min(minX, s.x - R - 16 - startExtra);
      minY = Math.min(minY, s.y - LOOP_PAD);
      maxX = Math.max(maxX, s.x + R + 28);
      maxY = Math.max(maxY, s.y + R + 20);
    }
    const pad = 12;
    minX -= pad;
    minY -= pad;
    maxX += pad;
    maxY += pad;
    let w = maxX - minX;
    let h = maxY - minY;
    if (!readOnly) {
      w = Math.max(w, MIN_W_EDIT);
      h = Math.max(h, MIN_H_EDIT);
    }
    return { minX, minY, w, h };
  }, [a.states, a.start, readOnly]);

  const toWorld = (e: { clientX: number; clientY: number }): Pt => {
    const ctm = svgRef.current?.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  };

  // ------------------------------------------------------------ edits
  const nextName = (): string => {
    let i = 0;
    while (a.states.some((s) => s.id === `q${i}`)) i++;
    return `q${i}`;
  };

  const addState = () => {
    if (lockStates || readOnly) return;
    if (a.states.length >= maxStates) {
      setStatus(`The editor allows at most ${maxStates} states.`);
      return;
    }
    let at: Pt = { x: 120, y: 90 };
    outer: for (let y = 80; y < 520; y += 110) {
      for (let x = 100; x < 700; x += 130) {
        if (a.states.every((s) => Math.hypot(s.x - x, s.y - y) > 80)) {
          at = { x, y };
          break outer;
        }
      }
    }
    const id = nextName();
    commit({
      ...a,
      states: [...a.states, { id, name: id, x: at.x, y: at.y, accepting: false }],
      start: a.start ?? id,
    });
    setSelected({ type: 'state', id });
    setStatus(`State ${id} added.`);
  };

  const patchState = (id: string, patch: Partial<{ accepting: boolean }>) => {
    if (lockStates || readOnly) return;
    commit({ ...a, states: a.states.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  };

  const removeState = (id: string) => {
    const s = byId.get(id);
    if (!s || s.locked || lockStates || readOnly) return;
    commit({
      states: a.states.filter((x) => x.id !== id),
      start: a.start === id ? null : a.start,
      transitions: a.transitions.filter((t) => t.from !== id && t.to !== id),
    });
    setSelected(null);
  };

  const addTransitions = (from: string, to: string, symbols: Sym[]) => {
    if (readOnly) return;
    const add = symbols.filter(
      (sym) => !a.transitions.some((t) => t.from === from && t.to === to && t.symbol === sym),
    );
    if (add.length === 0) {
      setStatus('That transition already exists.');
      return;
    }
    commit({
      ...a,
      transitions: [
        ...a.transitions,
        ...add.map((symbol) => ({ id: newAutomatonId('t'), from, to, symbol })),
      ],
    });
    setStatus(`Transition ${from} to ${to} on ${add.join(', ')} added.`);
  };

  const toggleSymbol = (g: EdgeGroup, sym: Sym) => {
    if (readOnly) return;
    if (g.symbols.includes(sym)) {
      commit({
        ...a,
        transitions: a.transitions.filter((t) => !(t.from === g.from && t.to === g.to && t.symbol === sym)),
      });
    } else addTransitions(g.from, g.to, [sym]);
  };

  const removeGroup = (g: EdgeGroup) => {
    if (readOnly) return;
    commit({ ...a, transitions: a.transitions.filter((t) => !g.ids.includes(t.id)) });
    setSelected(null);
  };

  const deleteSelected = () => {
    if (!selected) return;
    if (selected.type === 'state') removeState(selected.id);
    else {
      const g = groups.find((x) => x.key === selected.id);
      if (g) removeGroup(g);
    }
  };

  const connect = (from: string, to: string) => {
    if (labels.length === 0) {
      setStatus('Choose 0 and/or 1 as the label first.');
      return;
    }
    addTransitions(from, to, labels);
    setSelected({ type: 'edge', id: `${from}>${to}` });
  };

  const activate = (id: string) => {
    if (readOnly) return;
    if (!pending) {
      setPending(id);
      setStatus('Now choose the state the arrow should lead to.');
    } else {
      connect(pending, id);
      setPending(null);
    }
  };

  // ------------------------------------------------------------ pointer
  const onStateDown = (e: React.PointerEvent, id: string) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    if (pending && !readOnly) {
      connect(pending, id);
      setPending(null);
      return;
    }
    setSelected({ type: 'state', id });
    if (readOnly) return;
    const s = byId.get(id)!;
    const p = toWorld(e);
    svgRef.current?.setPointerCapture(e.pointerId);
    setDrag({ id, dx: p.x - s.x, dy: p.y - s.y, pos: { x: s.x, y: s.y }, moved: false });
  };

  const onConnectorDown = (e: React.PointerEvent, id: string) => {
    if (e.button !== 0 || readOnly) return;
    e.stopPropagation();
    svgRef.current?.setPointerCapture(e.pointerId);
    const start = toWorld(e);
    setWiring({ from: id, start, moved: false });
    setCursor(start);
  };

  const onMove = (e: React.PointerEvent) => {
    const p = toWorld(e);
    if (drag) {
      const x = Math.min(world.w - 60, Math.max(40, p.x - drag.dx));
      const y = Math.min(world.h - 50, Math.max(50, p.y - drag.dy));
      setDrag({
        ...drag,
        pos: { x: Math.round(x), y: Math.round(y) },
        moved: drag.moved || Math.hypot(x - drag.pos.x, y - drag.pos.y) > 1.5,
      });
    }
    if (wiring) {
      setCursor(p);
      if (!wiring.moved && Math.hypot(p.x - wiring.start.x, p.y - wiring.start.y) > 8)
        setWiring({ ...wiring, moved: true });
    } else if (pending) setCursor(p);
  };

  const onUp = (e: React.PointerEvent) => {
    if (drag) {
      if (drag.moved)
        commit({
          ...a,
          states: a.states.map((s) => (s.id === drag.id ? { ...s, x: drag.pos.x, y: drag.pos.y } : s)),
        });
      setDrag(null);
    }
    if (wiring) {
      const { from, moved } = wiring;
      setWiring(null);
      if (moved) {
        const el = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest('[data-state]') as SVGElement | null;
        if (el?.dataset.state) connect(from, el.dataset.state);
        setPending(null);
      } else activate(from);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setPending(null);
      setWiring(null);
    }
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) props.redo?.();
      else props.undo?.();
    } else if (
      (e.key === 'Delete' || e.key === 'Backspace') &&
      selected &&
      !(e.target instanceof HTMLInputElement) &&
      !(e.target instanceof HTMLSelectElement)
    ) {
      e.preventDefault();
      deleteSelected();
    }
  };

  const selState = selected?.type === 'state' ? byId.get(selected.id) : undefined;
  const selGroup = selected?.type === 'edge' ? groups.find((g) => g.key === selected.id) : undefined;
  const hasReverse = (g: EdgeGroup) => groups.some((x) => x.from === g.to && x.to === g.from);

  // ------------------------------------------------------------ geometry
  const edge = (g: EdgeGroup) => {
    const pa = pos(g.from);
    const pb = pos(g.to);
    const label = g.symbols.join(',');
    const isSel = selGroup?.key === g.key;
    const taken = g.ids.some((id) => lastEdges?.has(id));
    let d: string;
    let lx: number;
    let ly: number;
    let end: Pt;
    let tangent: Pt;
    if (g.from === g.to) {
      d = `M${pa.x - 14} ${pa.y - 23} C${pa.x - 40} ${pa.y - 78}, ${pa.x + 40} ${pa.y - 78}, ${pa.x + 14} ${pa.y - 23}`;
      lx = pa.x;
      ly = pa.y - 66;
      end = { x: pa.x + 14, y: pa.y - 23 };
      tangent = { x: -0.45, y: 0.9 };
    } else {
      const u = dirTo(pa, pb);
      const n = { x: -u.y, y: u.x };
      const off = hasReverse(g) ? 26 : 0;
      const s0 = { x: pa.x + u.x * R + n.x * off * 0.5, y: pa.y + u.y * R + n.y * off * 0.5 };
      const e0 = { x: pb.x - u.x * (R + 3) + n.x * off * 0.5, y: pb.y - u.y * (R + 3) + n.y * off * 0.5 };
      const c = { x: (pa.x + pb.x) / 2 + n.x * off * 2, y: (pa.y + pb.y) / 2 + n.y * off * 2 };
      d = off ? `M${s0.x} ${s0.y} Q${c.x} ${c.y} ${e0.x} ${e0.y}` : `M${s0.x} ${s0.y} L${e0.x} ${e0.y}`;
      lx = off ? 0.25 * s0.x + 0.5 * c.x + 0.25 * e0.x + n.x * 10 : (s0.x + e0.x) / 2 + n.x * 12;
      ly = off ? 0.25 * s0.y + 0.5 * c.y + 0.25 * e0.y + n.y * 10 : (s0.y + e0.y) / 2 + n.y * 12;
      end = e0;
      tangent = off ? dirTo(c, e0) : u;
    }
    const head = `M${end.x} ${end.y} l${-tangent.x * 11 - tangent.y * 6} ${-tangent.y * 11 + tangent.x * 6} M${end.x} ${end.y} l${-tangent.x * 11 + tangent.y * 6} ${-tangent.y * 11 - tangent.x * 6}`;
    return (
      <g key={g.key} className={`aedge${isSel ? ' aedge--selected' : ''}${taken ? ' aedge--taken' : ''}`}>
        <path d={d} className="aedge-line" />
        <path d={head} className="aedge-head" />
        <text x={lx} y={ly + 4} textAnchor="middle" className="aedge-label">
          {label}
        </text>
        <path
          d={d}
          className="aedge-hit"
          onPointerDown={(e) => {
            e.stopPropagation();
            setSelected({ type: 'edge', id: g.key });
            setPending(null);
          }}
        />
      </g>
    );
  };

  let rubber: React.ReactNode = null;
  const src = wiring?.from ?? pending;
  if (src && cursor && byId.has(src)) {
    const p = pos(src);
    rubber = <path d={`M${p.x + R} ${p.y} L${cursor.x} ${cursor.y}`} className="aedge-rubber" />;
  }

  return (
    <div className="automaton-editor" onKeyDown={onKeyDown}>
      {!readOnly && (
        <div className="engine-toolbar" role="toolbar" aria-label="Automaton tools">
          {!lockStates && (
            <button className="btn btn--sm" onClick={addState} disabled={a.states.length >= maxStates}>
              <Plus size={14} /> State
            </button>
          )}
          {!lockStates && (
            <>
              <button
                className="btn btn--sm"
                disabled={!selState}
                onClick={() => selState && commit({ ...a, start: selState.id })}
                aria-label="Make selected state the start state"
              >
                <Flag size={14} /> Start
              </button>
              <button
                className="btn btn--sm"
                disabled={!selState}
                onClick={() => selState && patchState(selState.id, { accepting: !selState.accepting })}
                aria-label="Toggle accepting for selected state"
              >
                {selState?.accepting ? <CircleDot size={14} /> : <Circle size={14} />} Accepting
              </button>
            </>
          )}
          <span className="small muted" style={{ marginLeft: 6 }}>
            New arrow label:
          </span>
          {ALPHABET.map((sym) => (
            <button
              key={sym}
              className="btn btn--sm"
              aria-pressed={labels.includes(sym)}
              onClick={() =>
                setLabels((l) =>
                  l.includes(sym) ? l.filter((x) => x !== sym) : ([...l, sym].sort() as Sym[]),
                )
              }
            >
              {sym}
            </button>
          ))}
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
            disabled={!selected || (selected.type === 'state' && (!!selState?.locked || !!lockStates))}
            aria-label="Delete selected"
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      )}
      {selGroup && !readOnly && (
        <div
          className="row"
          style={{ marginBottom: 8 }}
          role="group"
          aria-label={`Arrow ${selGroup.from} to ${selGroup.to}`}
        >
          <span className="small">
            Arrow {selGroup.from} → {selGroup.to}, reads:
          </span>
          {ALPHABET.map((sym) => (
            <button
              key={sym}
              className="btn btn--sm"
              aria-pressed={selGroup.symbols.includes(sym)}
              onClick={() => toggleSymbol(selGroup, sym)}
            >
              {sym}
            </button>
          ))}
        </div>
      )}
      <svg
        ref={svgRef}
        className="automaton-svg"
        viewBox={`${world.minX} ${world.minY} ${world.w} ${world.h}`}
        preserveAspectRatio="xMidYMid meet"
        style={{
          height: props.height ?? (readOnly ? 170 : 220),
          maxHeight: readOnly ? '22vh' : '36vh',
        }}
        role="application"
        aria-label="State machine workspace"
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          setDrag(null);
          setWiring(null);
        }}
        onPointerDown={() => {
          setSelected(null);
          setPending(null);
        }}
      >
        <defs>
          <pattern id="agrid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M30 0H0V30" fill="none" stroke="rgba(43,227,255,0.07)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect x={world.minX} y={world.minY} width={world.w} height={world.h} fill="url(#agrid)" />
        {groups.map(edge)}
        {rubber}
        {a.states.map((s) => {
          const p = pos(s.id);
          const isActive = active?.has(s.id);
          const isSel = selected?.type === 'state' && selected.id === s.id;
          return (
            <g
              key={s.id}
              className={`astate${isActive ? ' astate--active' : ''}${isActive && verdict ? ` astate--${verdict}` : ''}${isSel ? ' astate--selected' : ''}${pending === s.id ? ' astate--pending' : ''}`}
              transform={`translate(${p.x} ${p.y})`}
              data-state={s.id}
              role="button"
              tabIndex={0}
              aria-label={`State ${s.name}${a.start === s.id ? ', start' : ''}${s.accepting ? ', accepting' : ''}${isActive ? ', active' : ''}`}
              aria-pressed={isSel}
              onPointerDown={(e) => onStateDown(e, s.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (pending) {
                    connect(pending, s.id);
                    setPending(null);
                  } else setSelected({ type: 'state', id: s.id });
                } else if (e.key.toLowerCase() === 'c' && !readOnly) {
                  e.preventDefault();
                  activate(s.id);
                } else if (!readOnly && e.key.startsWith('Arrow')) {
                  e.preventDefault();
                  const d = e.shiftKey ? 30 : 10;
                  const dx = e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0;
                  const dy = e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0;
                  commit({
                    ...a,
                    states: a.states.map((x) =>
                      x.id === s.id ? { ...x, x: Math.max(40, x.x + dx), y: Math.max(50, x.y + dy) } : x,
                    ),
                  });
                }
              }}
            >
              {a.start === s.id && (
                <g className="astart">
                  <path d={`M${-R - 36} 0 H${-R - 4}`} />
                  <path d={`M${-R - 4} 0 l-9 -5 M${-R - 4} 0 l-9 5`} />
                </g>
              )}
              <circle r={R} className="astate-body" />
              {s.accepting && <circle r={R - 5} className="astate-inner" />}
              <text y={5} textAnchor="middle" className="astate-name">
                {s.name}
              </text>
              {!readOnly && (
                <g className="aconnector" data-state={s.id} onPointerDown={(e) => onConnectorDown(e, s.id)}>
                  <circle cx={R + 2} cy={0} r={12} className="aconn-hit" />
                  <circle cx={R + 2} cy={0} r={5} className="aconn-dot" />
                </g>
              )}
            </g>
          );
        })}
        {a.states.length === 0 && (
          <text x={world.w / 2} y={world.h / 2} textAnchor="middle" className="aempty">
            No states yet. Use “State” to add one.
          </text>
        )}
      </svg>
      <div className="sr-only" aria-live="polite">
        {status}
      </div>
      {!readOnly && (
        <p className="small muted" style={{ margin: '4px 0 0' }}>
          {pending
            ? `Drawing an arrow from ${pending}: choose the destination state (Escape cancels).`
            : 'Drag the dot on a state onto another state to draw an arrow. Drag states to move them.'}
          {status && !pending ? ` ${status}` : ''}
        </p>
      )}
      {showTable && !readOnly && a.states.length > 0 && (
        <TransitionTable a={a} addTransitions={addTransitions} commit={commit} />
      )}
    </div>
  );
}

/** Keyboard- and screen-reader-friendly alternative to drawing arrows. */
function TransitionTable({
  a,
  addTransitions,
  commit,
}: {
  a: Automaton;
  addTransitions: (from: string, to: string, symbols: Sym[]) => void;
  commit: (a: Automaton) => void;
}) {
  return (
    <details style={{ marginTop: 8 }}>
      <summary>Transition table (type it instead of drawing)</summary>
      <div className="truth-wrap" style={{ marginTop: 8 }}>
        <table className="data" aria-label="Transition table">
          <thead>
            <tr>
              <th scope="col">State</th>
              <th scope="col">On 0 go to</th>
              <th scope="col">On 1 go to</th>
            </tr>
          </thead>
          <tbody>
            {a.states.map((s) => (
              <tr key={s.id}>
                <th scope="row">
                  {s.name}
                  {a.start === s.id ? ' (start)' : ''}
                  {s.accepting ? ' (accepting)' : ''}
                </th>
                {ALPHABET.map((sym) => {
                  const targets = a.transitions.filter((t) => t.from === s.id && t.symbol === sym);
                  return (
                    <td key={sym} style={{ textAlign: 'left' }}>
                      <div className="row" style={{ gap: 4 }}>
                        {targets.map((t) => (
                          <button
                            key={t.id}
                            className="chip"
                            onClick={() =>
                              commit({ ...a, transitions: a.transitions.filter((x) => x.id !== t.id) })
                            }
                            aria-label={`Remove transition from ${s.name} on ${sym} to ${t.to}`}
                          >
                            {t.to} ×
                          </button>
                        ))}
                        <select
                          style={{ width: 'auto', minHeight: 32, padding: '2px 6px' }}
                          value=""
                          aria-label={`Add transition from ${s.name} on ${sym}`}
                          onChange={(e) => {
                            if (e.target.value) addTransitions(s.id, e.target.value, [sym]);
                          }}
                        >
                          <option value="">add…</option>
                          {a.states.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
