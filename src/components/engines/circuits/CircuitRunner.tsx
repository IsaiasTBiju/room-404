import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RunnerProps } from '@/components/game/runnerTypes';
import type { CircuitSpec } from '@/types/challenge';
import { type Circuit, type GateType, GATE_INFO, evalGate, inputArity } from '@/engines/circuits/model';
import { type SimResult, simulate } from '@/engines/circuits/simulate';
import {
  type CircuitCheck,
  allInputRows,
  checkCircuit,
  describeRow,
  requiredTable,
} from '@/engines/circuits/validate';
import {
  type BuildInstance,
  type DebugInstance,
  consistentWith,
  circuitWith,
  generateBuild,
  generateDebug,
  generateIdentify,
  generateMissingRounds,
  slotIds,
  type MissingRound,
} from '@/generators/circuits';
import { Rng } from '@/utils/rng';
import { sfx } from '@/services/audio';
import { CircuitEditor } from './CircuitEditor';
import { Checklist, Feedback, GateGlyph, Stepper, TruthTable, type TableRow } from '../common';
import { ioMatches, sanitizeCircuit } from './circuitDraft';
import { useHistory } from './useHistory';

export default function CircuitRunner(props: RunnerProps<CircuitSpec>) {
  const spec = props.challenge.spec;
  switch (spec.kind) {
    case 'explore':
      return <Explore {...props} spec={spec} />;
    case 'identify':
      return <Identify {...props} spec={spec} />;
    case 'missing':
      return <Missing {...props} spec={spec} />;
    case 'debug':
      return <Debug {...props} />;
    case 'build':
      return <Build {...props} spec={spec} />;
  }
}

type Sub<K extends CircuitSpec['kind']> = RunnerProps<CircuitSpec> & {
  spec: Extract<CircuitSpec, { kind: K }>;
};

/* ============================================================ explore */

function readDraft<T>(draft: unknown, guard: (d: unknown) => d is T): T | undefined {
  return guard(draft) ? draft : undefined;
}

interface ExploreDraft {
  seen: string[];
  stage: 'experiment' | 'predict' | 'goal';
  round: number;
}
const isExploreDraft = (d: unknown): d is ExploreDraft => {
  if (!d || typeof d !== 'object') return false;
  const o = d as Record<string, unknown>;
  return (
    Array.isArray(o.seen) &&
    o.seen.length <= 8 &&
    o.seen.every((s) => typeof s === 'string' && /^[01]{1,2}$/.test(s)) &&
    (o.stage === 'experiment' || o.stage === 'predict' || o.stage === 'goal') &&
    typeof o.round === 'number' &&
    Number.isInteger(o.round) &&
    o.round >= 0 &&
    o.round < 20
  );
};

function Explore({ challenge, seed, draft, saveDraft, onComplete, spec }: Sub<'explore'>) {
  const arity = inputArity(spec.gate);
  const initial = readDraft(draft, isExploreDraft);
  const [vals, setVals] = useState<(0 | 1)[]>(() => Array<0 | 1>(arity).fill(0));
  const [seen, setSeen] = useState<string[]>(() => {
    const start = '0'.repeat(arity);
    const s = (initial?.seen ?? []).filter((x) => x.length === arity);
    return s.includes(start) ? s : [start, ...s];
  });
  const [stage, setStage] = useState<ExploreDraft['stage']>(initial?.stage ?? 'experiment');
  const [round, setRound] = useState(initial?.round ?? 0);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad' | 'info'; text: string } | null>(null);
  const [done, setDone] = useState(false);

  const rows = useMemo(() => allInputRows(arity), [arity]);
  const need = Math.min(3, rows.length);
  const out = evalGate(spec.gate, vals[0]!, vals[1] ?? 0);
  const key = vals.join('');
  const names = spec.inputNames;

  // predictions use a seeded order of rows
  const order = useMemo(() => new Rng(`${seed}.predict`).shuffle(rows.map((_, i) => i)), [seed, rows]);
  const rounds = spec.predictRounds;
  const predictRow = rows[order[round % order.length]!]!;

  useEffect(() => {
    saveDraft({ seen, stage, round } satisfies ExploreDraft);
  }, [seen, stage, round, saveDraft]);

  const setSwitch = (i: number) => {
    if (stage === 'predict' || done) return;
    const next = vals.map((v, j) => (j === i ? ((v ^ 1) as 0 | 1) : v)) as (0 | 1)[];
    setVals(next);
    const k = next.join('');
    setSeen((s) => (s.includes(k) ? s : [...s, k]));
    sfx.click();
  };
  const seenAll = seen;

  const tableRows: TableRow[] = rows.map((r) => {
    const k = r.join('');
    const known = seenAll.includes(k);
    return {
      inputs: r,
      actual: [evalGate(spec.gate, r[0]!, r[1] ?? 0)],
      hidden: !known,
      active: stage !== 'predict' && k === key,
    };
  });

  const canContinue = seenAll.length >= need;
  const steps = rounds > 0 ? ['Experiment', 'Predict', 'Goal'] : ['Experiment', 'Goal'];
  const stepIndex = stage === 'experiment' ? 0 : stage === 'predict' ? 1 : steps.length - 1;

  const predict = (guess: 0 | 1) => {
    const truth = evalGate(spec.gate, predictRow[0]!, predictRow[1] ?? 0);
    if (guess === truth) {
      sfx.success();
      if (round + 1 >= rounds) {
        setStage('goal');
        setRound(0);
        setMsg({ kind: 'ok', text: 'All predictions correct. You understand this component.' });
      } else {
        setRound(round + 1);
        setMsg({ kind: 'ok', text: 'Correct! Next one.' });
      }
    } else {
      sfx.error();
      const known = seenAll.includes(predictRow.join(''));
      setMsg({
        kind: 'bad',
        text: known
          ? 'Not quite. You already saw this combination in the table. Look it up.'
          : 'Not quite. You have not tried this combination yet. Go back and test it, then return.',
      });
    }
  };

  const confirm = () => {
    if (out !== spec.goal) return;
    setDone(true);
    sfx.success();
    onComplete();
  };

  return (
    <div className="stack">
      <Stepper steps={steps} current={done ? steps.length : stepIndex} />
      <div className="explore-box" aria-label="Component under test">
        <div className="stack" style={{ alignItems: 'center' }}>
          {Array.from({ length: arity }, (_, i) => {
            const v = stage === 'predict' ? predictRow[i]! : vals[i]!;
            return (
              <button
                key={i}
                className="switch"
                aria-pressed={v === 1}
                disabled={stage === 'predict' || done}
                onClick={() => setSwitch(i)}
              >
                {v}
                <small>{names[i] ?? `Input ${i + 1}`}</small>
              </button>
            );
          })}
        </div>
        <div className="wire-h" aria-hidden="true" />
        {done ? (
          <div className="stack" style={{ alignItems: 'center', gap: 4 }}>
            <GateGlyph kind={spec.gate} size={90} />
            <strong className="mono">{spec.gate}</strong>
          </div>
        ) : (
          <div className="mystery-gate" aria-label="Unknown component">
            ?
          </div>
        )}
        <div
          className={`wire-h${stage !== 'predict' && out === 1 ? ' wire-h--on' : ''}`}
          aria-hidden="true"
        />
        <div className="stack" style={{ alignItems: 'center', gap: 4 }}>
          <div
            className={`bulb ${stage !== 'predict' && out === 1 ? 'bulb--on' : ''} ${stage === 'predict' ? 'bulb--unknown' : ''}`}
            role="img"
            aria-label={`${spec.outputName}: ${stage === 'predict' ? 'unknown' : out === 1 ? 'on' : 'off'}`}
          >
            {stage === 'predict' ? '?' : out}
          </div>
          <small className="muted">{spec.outputName}</small>
        </div>
      </div>

      {stage === 'experiment' && (
        <>
          <p className="muted" style={{ margin: 0 }}>
            Flip the switches and watch the output. Every combination you try is recorded below. Try at least{' '}
            {need} different ones.
          </p>
          <TruthTable
            inputs={names.slice(0, arity)}
            outputs={[spec.outputName]}
            rows={tableRows}
            caption="Observed behaviour"
          />
          <div className="row">
            <button
              className="btn btn--primary"
              disabled={!canContinue}
              onClick={() => {
                setMsg(null);
                setStage(rounds > 0 ? 'predict' : 'goal');
              }}
            >
              {rounds > 0 ? 'I am ready to predict' : 'I understand how it works'}
            </button>
            {!canContinue && (
              <span className="small muted">
                {seenAll.length} of {need} combinations tried
              </span>
            )}
          </div>
        </>
      )}

      {stage === 'predict' && (
        <div className="stack">
          <p style={{ margin: 0 }}>
            <strong>
              Prediction {round + 1} of {rounds}.
            </strong>{' '}
            With the inputs set as shown (
            {names
              .slice(0, arity)
              .map((n, i) => `${n} = ${predictRow[i]}`)
              .join(', ')}
            ), will {spec.outputName} be on?
          </p>
          <div className="row">
            <button className="btn btn--lg" onClick={() => predict(1)}>
              ON (1)
            </button>
            <button className="btn btn--lg" onClick={() => predict(0)}>
              OFF (0)
            </button>
            <button className="btn btn--ghost" onClick={() => setStage('experiment')}>
              Back to experimenting
            </button>
          </div>
          <TruthTable
            inputs={names.slice(0, arity)}
            outputs={[spec.outputName]}
            rows={tableRows}
            caption="Your observations"
          />
        </div>
      )}

      {stage === 'goal' && !done && (
        <div className="stack">
          <p style={{ margin: 0 }}>
            <strong>Goal:</strong> set the switches so {spec.outputName} is{' '}
            <strong>{spec.goal === 1 ? 'ON' : 'OFF'}</strong>, then confirm.
          </p>
          <div className="row">
            <button className="btn btn--primary" disabled={out !== spec.goal} onClick={confirm}>
              Confirm
            </button>
            <button className="btn btn--ghost" onClick={() => setStage('experiment')}>
              Back to experimenting
            </button>
          </div>
          <TruthTable
            inputs={names.slice(0, arity)}
            outputs={[spec.outputName]}
            rows={tableRows}
            caption="Your observations"
          />
        </div>
      )}

      {done && (
        <Feedback kind="ok">
          The hidden component was a {spec.gate} gate. {GATE_INFO[spec.gate].rule}
        </Feedback>
      )}
      {msg && !done && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
      <span className="sr-only">{challenge.title}</span>
    </div>
  );
}

/* ============================================================ identify */

function Identify({ seed, onComplete, spec }: Sub<'identify'>) {
  const rounds = useMemo(
    () => generateIdentify(seed, spec.rounds, spec.pool),
    [seed, spec.rounds, spec.pool],
  );
  const [idx, setIdx] = useState(0);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const round = rounds[idx]!;
  const arity = round.observed[0]!.inputs.length;
  const inputLabels = arity === 1 ? ['A'] : ['A', 'B'];

  const guess = (g: GateType) => {
    if (inputArity(g) !== arity) {
      sfx.error();
      setMsg({
        kind: 'bad',
        text: `A ${g} gate has ${inputArity(g)} input${inputArity(g) === 1 ? '' : 's'}, but this component has ${arity}.`,
      });
      return;
    }
    if (consistentWith(g, round)) {
      sfx.success();
      if (idx + 1 >= rounds.length) {
        setFinished(true);
        onComplete();
      } else {
        setIdx(idx + 1);
        setMsg({ kind: 'ok', text: `Correct, that was ${round.gate}. Next component.` });
      }
      return;
    }
    sfx.error();
    const bad = round.observed.find((o) => evalGate(g, o.inputs[0]!, o.inputs[1] ?? 0) !== o.output)!;
    const exp = evalGate(g, bad.inputs[0]!, bad.inputs[1] ?? 0);
    setMsg({
      kind: 'bad',
      text: `Not ${g}. Check the row ${bad.inputs.join(', ')}: the component gave ${bad.output}, but a ${g} gate would give ${exp}.`,
    });
  };

  const candidates = spec.pool;

  const all = allInputRows(arity);
  const rows: TableRow[] = all.map((r) => {
    const o = round.observed.find((x) => x.inputs.join('') === r.join(''));
    return { inputs: r, actual: [o ? o.output : undefined], hidden: !o };
  });

  return (
    <div className="stack">
      <Stepper steps={rounds.map((_, i) => `Component ${i + 1}`)} current={finished ? rounds.length : idx} />
      <p className="muted" style={{ margin: 0 }}>
        This sealed component has been tested. Some combinations are unknown (?). Work out which gate it must
        be.
      </p>
      <TruthTable inputs={inputLabels} outputs={['Output']} rows={rows} caption="Observed test results" />
      <div className="option-row" role="group" aria-label="Which gate is it?">
        {candidates.map((g) => (
          <button key={g} className="btn" onClick={() => guess(g)} disabled={finished}>
            <GateGlyph kind={g} size={36} /> {g}
          </button>
        ))}
      </div>
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}

/* ============================================================ missing component */

interface MissingDraft {
  round: number;
  choices: Record<string, string>[];
}

function Missing({ seed, draft, saveDraft, onComplete, spec }: Sub<'missing'>) {
  const rounds = useMemo(
    () => generateMissingRounds(seed, spec.family, spec.rounds),
    [seed, spec.family, spec.rounds],
  );
  const initial = useMemo(() => {
    const d = draft as Partial<MissingDraft> | undefined;
    if (!d || typeof d.round !== 'number' || !Array.isArray(d.choices))
      return { round: 0, choices: rounds.map(() => ({}) as Record<string, string>) };
    return {
      round: Math.min(Math.max(0, Math.floor(d.round)), rounds.length - 1),
      choices: rounds.map((_, i) => {
        const c = d.choices?.[i];
        return c && typeof c === 'object'
          ? (Object.fromEntries(Object.entries(c).filter(([, v]) => typeof v === 'string')) as Record<
              string,
              string
            >)
          : {};
      }),
    };
  }, [draft, rounds]);
  const [round, setRound] = useState(initial.round);
  const [choices, setChoices] = useState(initial.choices);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [inputs, setInputs] = useState<Record<string, 0 | 1>>({});
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    saveDraft({ round, choices } satisfies MissingDraft);
  }, [round, choices, saveDraft]);

  const r: MissingRound = rounds[round]!;
  const slots = slotIds(r.template);
  const choice = choices[round]!;
  const valid = (id: string): GateType | undefined => {
    const g = r.template.gates.find((x) => x.id === id);
    const v = choice[id] as GateType | undefined;
    return v && g?.options?.includes(v) ? v : undefined;
  };
  const chosen: Record<string, GateType | undefined> = Object.fromEntries(slots.map((s) => [s, valid(s)]));
  const unset = new Set(slots.filter((s) => !chosen[s]));
  const full: Record<string, GateType> = Object.fromEntries(
    slots.map((s) => [s, chosen[s] ?? r.template.gates.find((g) => g.id === s)!.options![0]!]),
  );
  const circuit = circuitWith(r.template, full)!;
  // label unknown parts and drop them for simulation
  const display: Circuit = {
    ...circuit,
    nodes: circuit.nodes.map((n) =>
      unset.has(n.id) ? { ...n, label: `Part ${slots.indexOf(n.id) + 1}` } : n,
    ),
  };
  const switchedInputs: Record<string, 0 | 1> = {};
  for (const n of display.nodes) if (n.kind === 'INPUT') switchedInputs[n.id] = inputs[n.id] ?? 0;
  let sim: SimResult | undefined;
  if (unset.size > 0) {
    const pruned: Circuit = {
      nodes: display.nodes.filter((n) => !unset.has(n.id)),
      wires: display.wires.filter((w) => !unset.has(w.from) && !unset.has(w.to)),
    };
    const s = simulate(pruned, switchedInputs);
    sim = {
      ...s,
      values: Object.fromEntries(display.nodes.map((n) => [n.id, s.values[n.id]])),
      wireValues: Object.fromEntries(display.wires.map((w) => [w.id, s.wireValues[w.id]])),
      issues: [],
    };
  }

  const examples = requiredTable(r.requirement).filter((_, i) => r.exampleRows.includes(i));
  const exRows: TableRow[] = examples.map((e) => ({ inputs: e.inputs, actual: e.outputs }));

  const test = () => {
    if (unset.size) {
      setMsg({ kind: 'bad', text: 'Choose a gate for every unknown part first.' });
      return;
    }
    const res = checkCircuit(circuit, r.requirement);
    if (res.ok) {
      sfx.success();
      if (round + 1 >= rounds.length) {
        setFinished(true);
        onComplete();
      } else {
        setRound(round + 1);
        setInputs({});
        setMsg({ kind: 'ok', text: 'Working! Next circuit.' });
      }
    } else {
      sfx.error();
      const cx = res.counterexample;
      setMsg({
        kind: 'bad',
        text: cx
          ? `Not quite. ${describeRow(cx, r.requirement.inputs, r.requirement.outputs)}`
          : res.messages.join(' '),
      });
    }
  };

  return (
    <div className="stack">
      <Stepper steps={rounds.map((x) => x.title)} current={finished ? rounds.length : round} />
      <p style={{ margin: 0 }}>{r.text}</p>
      <CircuitEditor
        circuit={display}
        commit={() => undefined}
        inputs={switchedInputs}
        setInput={(id, v) => setInputs((cur) => ({ ...cur, [id]: v }))}
        readOnly
        placeholders={unset}
        sim={sim}
        height={220}
      />
      <div className="stack">
        <div className="panel-title">Choose the missing parts</div>
        {slots.map((s, i) => {
          const g = r.template.gates.find((x) => x.id === s)!;
          return (
            <div className="row" key={s} role="group" aria-label={`Part ${i + 1}`}>
              <strong style={{ minWidth: 60 }}>Part {i + 1}</strong>
              {g.options!.map((o) => (
                <button
                  key={o}
                  className="btn btn--sm"
                  aria-pressed={chosen[s] === o}
                  onClick={() => setChoices((c) => c.map((x, k) => (k === round ? { ...x, [s]: o } : x)))}
                >
                  {o}
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <div>
        <div className="small muted" style={{ marginBottom: 4 }}>
          Known behaviour (some rows are not shown):
        </div>
        <TruthTable
          inputs={r.requirement.inputs}
          outputs={r.requirement.outputs}
          rows={exRows}
          caption="Known behaviour"
        />
      </div>
      <div className="row">
        <button className="btn btn--primary" onClick={test} disabled={finished}>
          Test the circuit
        </button>
      </div>
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}

/* ============================================================ shared builder pieces */

function useCircuitWorkspace(
  initial: Circuit,
  draft: unknown,
  saveDraft: (d: unknown) => void,
  io: { inputs: string[]; outputs: string[] },
) {
  const restored = useMemo(() => {
    const c = sanitizeCircuit(draft);
    return c && ioMatches(c, io.inputs, io.outputs) ? c : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const h = useHistory<Circuit>(restored ?? initial);
  const [inputs, setInputs] = useState<Record<string, 0 | 1>>({});
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    saveDraft(h.value);
  }, [h.value, saveDraft]);
  const setInput = useCallback((id: string, v: 0 | 1) => setInputs((cur) => ({ ...cur, [id]: v })), []);
  const inputValues = useMemo(() => {
    const m: Record<string, 0 | 1> = {};
    for (const n of h.value.nodes) if (n.kind === 'INPUT') m[n.id] = inputs[n.id] ?? 0;
    return m;
  }, [h.value.nodes, inputs]);
  return { ...h, inputs: inputValues, setInput, restored: restored !== null };
}

function resultRows(check: CircuitCheck): TableRow[] {
  return check.rows.map((r) => ({ inputs: r.inputs, expected: r.expected, actual: r.actual, pass: r.pass }));
}

/* ============================================================ debug */

function Debug({ seed, draft, saveDraft, onComplete }: RunnerProps<CircuitSpec>) {
  const inst: DebugInstance = useMemo(() => generateDebug(seed), [seed]);
  const req = inst.requirement;
  const ws = useCircuitWorkspace(inst.start, draft, saveDraft, req);
  const [check, setCheck] = useState<CircuitCheck | null>(null);
  const [finished, setFinished] = useState(false);

  const run = () => {
    const c = checkCircuit(ws.value, req);
    setCheck(c);
    if (c.ok) {
      sfx.success();
      setFinished(true);
      onComplete();
    } else sfx.error();
  };

  return (
    <div className="stack">
      <p style={{ margin: 0 }}>{inst.text}</p>
      <p className="muted small" style={{ margin: 0 }}>
        The circuit below has exactly one fault: a wrong gate or a wrong connection. Test inputs with the
        switches, find where the signal goes wrong, and fix it.
      </p>
      <CircuitEditor
        circuit={ws.value}
        commit={ws.commit}
        undo={ws.undo}
        redo={ws.redo}
        canUndo={ws.canUndo}
        canRedo={ws.canRedo}
        inputs={ws.inputs}
        setInput={ws.setInput}
        canRetype
        height={300}
        readOnly={finished}
      />
      <div className="row">
        <button className="btn btn--primary" onClick={run} disabled={finished}>
          Run all tests
        </button>
        <button
          className="btn btn--ghost"
          onClick={() => {
            ws.reset(inst.start);
            setCheck(null);
          }}
          disabled={finished}
        >
          Restore the faulty circuit
        </button>
      </div>
      {check && (
        <div className="stack">
          <Feedback kind={check.ok ? 'ok' : 'bad'}>
            {check.ok ? 'All tests pass. The circuit is repaired.' : check.messages.join(' ')}
          </Feedback>
          {check.rows.length > 0 && (
            <TruthTable
              inputs={req.inputs}
              outputs={req.outputs}
              rows={resultRows(check)}
              showExpected
              caption="Test results"
            />
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================ build */

function Build({ seed, draft, saveDraft, onComplete, spec }: Sub<'build'>) {
  const inst: BuildInstance = useMemo(() => generateBuild(seed, spec.requirement), [seed, spec.requirement]);
  const req = inst.requirement;
  const ws = useCircuitWorkspace(inst.start, draft, saveDraft, req);
  const [check, setCheck] = useState<CircuitCheck | null>(null);
  const [finished, setFinished] = useState(false);
  const gateCount = ws.value.nodes.filter((n) => n.kind !== 'INPUT' && n.kind !== 'OUTPUT').length;

  const run = () => {
    const c = checkCircuit(ws.value, req);
    setCheck(c);
    if (c.ok) {
      sfx.success();
      setFinished(true);
      onComplete({ efficient: inst.par !== undefined && c.gateCount <= inst.par });
    } else sfx.error();
  };

  const wired = ws.value.wires.length;
  const outputWired = ws.value.wires.some(
    (w) => ws.value.nodes.find((n) => n.id === w.to)?.kind === 'OUTPUT',
  );
  const inputWired = ws.value.wires.some(
    (w) => ws.value.nodes.find((n) => n.id === w.from)?.kind === 'INPUT',
  );
  const tutorial = spec.tutorial
    ? [
        { text: 'Place a gate from the toolbox', done: gateCount > 0 },
        { text: 'Drag a wire from an input switch to the gate', done: inputWired },
        { text: 'Connect the gate to the output bulb', done: outputWired },
        { text: 'Flip the switches and watch the bulb', done: wired >= 3 },
        { text: 'Press "Test the circuit"', done: !!check },
      ]
    : null;

  const reqRows: TableRow[] = check
    ? requiredTable(req).map((r, i) => ({
        inputs: r.inputs,
        expected: r.outputs,
        actual: check.rows[i]?.actual,
        pass: check.rows[i]?.pass,
      }))
    : requiredTable(req).map((r) => ({ inputs: r.inputs, actual: r.outputs }));

  return (
    <div className="stack">
      {inst.description.map((d, i) => (
        <p key={i} style={{ margin: 0 }}>
          {d}
        </p>
      ))}
      {tutorial && (
        <div className="panel">
          <div className="panel-title">Workstation tutorial</div>
          <Checklist items={tutorial} />
          <p className="small muted" style={{ margin: '8px 0 0' }}>
            Tip: click an output port (right side of a switch or gate) and then an input port (left side) to
            draw a wire. Or drag between them.
          </p>
        </div>
      )}
      <CircuitEditor
        circuit={ws.value}
        commit={ws.commit}
        undo={ws.undo}
        redo={ws.redo}
        canUndo={ws.canUndo}
        canRedo={ws.canRedo}
        inputs={ws.inputs}
        setInput={ws.setInput}
        toolbox={inst.toolboxGates}
        canRetype={false}
        height={320}
        readOnly={finished}
      />
      <div className="row small muted">
        <span>
          Gates used: <strong>{gateCount}</strong>
          {req.maxGates !== undefined && <> (limit {req.maxGates})</>}
        </span>
        {inst.originalGates !== undefined && <span>Original circuit: {inst.originalGates} gates</span>}
        {req.allowedGates && <span>Allowed: {req.allowedGates.join(', ')}</span>}
      </div>
      <div className="row">
        <button className="btn btn--primary" onClick={run} disabled={finished}>
          Test the circuit
        </button>
      </div>
      {check && (
        <Feedback kind={check.ok ? 'ok' : 'bad'}>
          {check.ok
            ? `All ${check.rows.length} input combinations pass${inst.par !== undefined && check.gateCount <= inst.par ? ', and you used the fewest gates possible!' : '.'}`
            : check.messages.join(' ')}
        </Feedback>
      )}
      {check && !check.ok && check.counterexample && (
        <Feedback kind="info">{describeRow(check.counterexample, req.inputs, req.outputs)}</Feedback>
      )}
      {inst.showTable && (
        <div>
          <div className="small muted" style={{ marginBottom: 4 }}>
            Required behaviour {check ? '(wanted vs yours after the last test)' : ''}:
          </div>
          <TruthTable
            inputs={req.inputs}
            outputs={req.outputs}
            rows={reqRows}
            showExpected={!!check}
            caption="Required truth table"
          />
        </div>
      )}
    </div>
  );
}
