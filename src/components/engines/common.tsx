import type { ReactNode } from 'react';
import type { GateType, NodeKind } from '@/engines/circuits/model';
import { bodyEndX, bubbleX, gateBodyPath, gateExtraPath, hasBubble, portLayout } from './circuits/geometry';

export function Feedback({
  kind,
  children,
  role = 'status',
}: {
  kind: 'ok' | 'bad' | 'warn' | 'info';
  children: ReactNode;
  role?: 'status' | 'alert';
}) {
  return (
    <div
      className={`notice notice--${kind}`}
      role={role}
      aria-live={role === 'alert' ? 'assertive' : 'polite'}
    >
      {children}
    </div>
  );
}

/** Small standalone drawing of a logic gate. */
export function GateGlyph({ kind, size = 64 }: { kind: GateType | NodeKind; size?: number }) {
  const lay = portLayout(kind);
  return (
    <svg
      viewBox="-4 0 90 56"
      width={size * 1.5}
      height={size * 0.62}
      role="img"
      aria-label={`${kind} gate symbol`}
      className="gate-glyph"
    >
      {lay.ins.map((p, i) => (
        <line key={i} x1={0} y1={p.y} x2={14} y2={p.y} className="lead" />
      ))}
      <path d={gateBodyPath(kind)} className="gate-body" />
      {gateExtraPath(kind) && <path d={gateExtraPath(kind)!} className="gate-extra" />}
      {hasBubble(kind) && <circle cx={bubbleX(kind)} cy={28} r={5} className="gate-bubble" />}
      <line x1={bodyEndX(kind)} y1={28} x2={82} y2={28} className="lead" />
    </svg>
  );
}

export interface TableRow {
  inputs: (0 | 1)[];
  expected?: (0 | 1)[];
  actual?: (0 | 1 | undefined)[];
  pass?: boolean;
  /** Mark as the row currently selected on the switches. */
  active?: boolean;
  /** Replace the actual cells with question marks (not yet observed). */
  hidden?: boolean;
}

export function TruthTable({
  inputs,
  outputs,
  rows,
  showExpected = false,
  showActual = true,
  caption,
}: {
  inputs: string[];
  outputs: string[];
  rows: TableRow[];
  showExpected?: boolean;
  showActual?: boolean;
  caption?: string;
}) {
  const judged = rows.some((r) => r.pass !== undefined);
  return (
    <div className="truth-wrap">
      <table className="data" aria-label={caption ?? 'Truth table'}>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {inputs.map((l) => (
              <th key={l} scope="col">
                {l}
              </th>
            ))}
            {showExpected && outputs.map((l) => <th key={`e${l}`} scope="col">{`${l} wanted`}</th>)}
            {showActual &&
              outputs.map((l) => (
                <th key={`a${l}`} scope="col">
                  {showExpected ? `${l} yours` : l}
                </th>
              ))}
            {judged && <th scope="col">Result</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              className={`${r.pass === true ? 'row-ok' : r.pass === false ? 'row-bad' : ''}${r.active ? ' row-active' : ''}`}
            >
              {r.inputs.map((b, j) => (
                <td key={j}>{b}</td>
              ))}
              {showExpected && r.expected?.map((b, j) => <td key={`e${j}`}>{b}</td>)}
              {showActual &&
                outputs.map((_, j) => (
                  <td key={`a${j}`} className={r.hidden ? 'unseen' : undefined}>
                    {r.hidden ? '?' : (r.actual?.[j] ?? '?')}
                  </td>
                ))}
              {judged && <td>{r.pass === undefined ? '' : r.pass ? 'pass' : 'FAIL'}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="stage-steps" aria-label="Steps">
      {steps.map((s, i) => (
        <li
          key={s}
          className={i < current ? 'is-done' : undefined}
          aria-current={i === current ? 'step' : undefined}
        >
          {i + 1}. {s}
        </li>
      ))}
    </ol>
  );
}

export function Checklist({ items }: { items: { text: string; done: boolean }[] }) {
  return (
    <ul className="checklist" aria-label="Checklist">
      {items.map((it) => (
        <li key={it.text} className={it.done ? 'is-done' : undefined}>
          {it.text}
          <span className="sr-only">{it.done ? ' (done)' : ' (to do)'}</span>
        </li>
      ))}
    </ul>
  );
}
