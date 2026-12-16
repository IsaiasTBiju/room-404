import { useMemo, useState } from 'react';
import { ChevronRight, Delete, FastForward, RotateCcw } from 'lucide-react';
import type { Automaton } from '@/engines/automata/model';
import { run } from '@/engines/automata/simulate';

export interface SimView {
  input: string;
  step: number;
  active: ReadonlySet<string>;
  lastEdges: ReadonlySet<string>;
  /** Set only once every symbol has been consumed. */
  verdict: 'accept' | 'reject' | null;
}

/** Input-string simulator state (works for DFAs and NFAs). */
export function useSim(machine: Automaton) {
  const [input, setInputRaw] = useState('');
  const [step, setStep] = useState(0);
  const trace = useMemo(() => run(machine, input), [machine, input]);
  const s = Math.min(step, input.length);
  const active = trace.active[s]!;
  const lastEdges = useMemo(() => {
    const out = new Set<string>();
    if (s === 0) return out;
    const prev = trace.active[s - 1]!;
    const sym = input[s - 1];
    for (const t of machine.transitions)
      if (t.symbol === sym && prev.has(t.from) && active.has(t.to)) out.add(t.id);
    return out;
  }, [s, trace, input, machine.transitions, active]);
  const view: SimView = {
    input,
    step: s,
    active,
    lastEdges,
    verdict: s === input.length && input.length > 0 ? (trace.accepted ? 'accept' : 'reject') : null,
  };
  return {
    view,
    accepted: trace.accepted,
    setInput: (v: string) => {
      setInputRaw(v.replace(/[^01]/g, '').slice(0, 24));
      setStep(0);
    },
    append: (c: '0' | '1') => {
      setInputRaw((cur) => (cur.length < 24 ? cur + c : cur));
    },
    back: () => {
      setInputRaw((cur) => cur.slice(0, -1));
      setStep(0);
    },
    next: () => setStep((x) => Math.min(input.length, x + 1)),
    runAll: () => setStep(input.length),
    reset: () => setStep(0),
    clear: () => {
      setInputRaw('');
      setStep(0);
    },
  };
}

export type Sim = ReturnType<typeof useSim>;

export function SimPanel({ sim, hideActive }: { sim: Sim; hideActive?: boolean }) {
  const { view } = sim;
  return (
    <div className="stack sim-panel" style={{ gap: 8 }}>
      <div className="panel-title">Try an input</div>
      <div className="sim-tape" role="group" aria-label="Input tape">
        {view.input.length === 0 && <span className="muted small">Empty input. Add some 0s and 1s.</span>}
        {[...view.input].map((c, i) => (
          <span
            key={i}
            className={`tape-cell${i < view.step ? ' tape-cell--read' : ''}${i === view.step ? ' tape-cell--next' : ''}`}
          >
            {c}
          </span>
        ))}
      </div>
      <div className="row">
        <button className="btn btn--sm" onClick={() => sim.append('0')}>
          + 0
        </button>
        <button className="btn btn--sm" onClick={() => sim.append('1')}>
          + 1
        </button>
        <button className="btn btn--sm btn--icon" onClick={sim.back} aria-label="Delete last symbol">
          <Delete size={16} />
        </button>
        <input
          type="text"
          inputMode="numeric"
          className="mono"
          style={{ width: 160 }}
          aria-label="Input string"
          placeholder="or type 0110…"
          value={view.input}
          onChange={(e) => sim.setInput(e.target.value)}
        />
      </div>
      <div className="row">
        <button className="btn btn--sm" onClick={sim.next} disabled={view.step >= view.input.length}>
          <ChevronRight size={14} /> Next symbol
        </button>
        <button
          className="btn btn--sm"
          onClick={sim.runAll}
          disabled={view.input.length === 0 || view.step >= view.input.length}
        >
          <FastForward size={14} /> Run all
        </button>
        <button className="btn btn--sm btn--ghost" onClick={sim.reset} disabled={view.step === 0}>
          <RotateCcw size={14} /> Restart
        </button>
        <button className="btn btn--sm btn--ghost" onClick={sim.clear} disabled={view.input.length === 0}>
          Clear
        </button>
      </div>
      {!hideActive && (
        <p className="small" style={{ margin: 0 }} aria-live="polite">
          Read {view.step} of {view.input.length} symbols. Active:{' '}
          <strong className="mono">{view.active.size ? [...view.active].sort().join(', ') : 'none'}</strong>.{' '}
          {view.verdict && (
            <strong style={{ color: view.verdict === 'accept' ? 'var(--green)' : 'var(--red)' }}>
              {view.verdict === 'accept' ? 'ACCEPTED' : 'REJECTED'}
            </strong>
          )}
        </p>
      )}
    </div>
  );
}
