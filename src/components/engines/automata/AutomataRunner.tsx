import { useEffect, useMemo, useRef, useState } from 'react';
import type { RunnerProps } from '@/components/game/runnerTypes';
import type { AutomataSpec } from '@/types/challenge';
import type { Automaton } from '@/engines/automata/model';
import { accepts, run, stringsUpTo } from '@/engines/automata/simulate';
import { type AutomatonCheck, checkAutomaton } from '@/engines/automata/validate';
import { describeLanguage, matches } from '@/engines/automata/language';
import {
  generateAccept,
  generateAutomataBuild,
  generateExplore,
  generateRepair,
  generateTrace,
  scaffoldStates,
} from '@/generators/automata';
import { sfx } from '@/services/audio';
import { Checklist, Feedback, Stepper } from '../common';
import { useHistory } from '../circuits/useHistory';
import { AutomatonEditor } from './AutomatonEditor';
import { SimPanel, useSim } from './SimPanel';
import { sameStates, sanitizeAutomaton } from './automataDraft';

type Sub<K extends AutomataSpec['kind']> = RunnerProps<AutomataSpec> & {
  spec: Extract<AutomataSpec, { kind: K }>;
};

export default function AutomataRunner(props: RunnerProps<AutomataSpec>) {
  const spec = props.challenge.spec;
  switch (spec.kind) {
    case 'explore':
      return <Explore {...props} />;
    case 'accept':
      return <Accept {...props} />;
    case 'repair':
      return <Repair {...props} />;
    case 'nfaTrace':
      return <NfaTrace {...props} />;
    case 'build':
      return <Build {...props} spec={spec} />;
  }
}

function useAutosave(value: unknown, saveDraft: (d: unknown) => void) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    saveDraft(value);
  }, [value, saveDraft]);
}

/* ============================================================ explore (c14) */

function Explore({ seed, onComplete }: RunnerProps<AutomataSpec>) {
  const inst = useMemo(() => generateExplore(seed), [seed]);
  const m = inst.machine;
  const [stage, setStage] = useState<'play' | 'predict'>('play');
  const [presses, setPresses] = useState('');
  const [round, setRound] = useState(0);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [revealed, setRevealed] = useState<string>('');
  const [finished, setFinished] = useState(false);

  const shown = stage === 'play' ? presses : revealed;
  const trace = useMemo(() => run(m, shown), [m, shown]);
  const active = trace.active[trace.active.length - 1]!;
  const last = useMemo(() => {
    const out = new Set<string>();
    if (shown.length === 0) return out;
    const prev = trace.active[shown.length - 1]!;
    const sym = shown[shown.length - 1];
    for (const t of m.transitions)
      if (t.symbol === sym && prev.has(t.from) && active.has(t.to)) out.add(t.id);
    return out;
  }, [shown, trace, m.transitions, active]);

  const visited = useMemo(() => new Set(trace.active.flatMap((s) => [...s])), [trace]);
  const playedEnough =
    presses.length >= 3 && new Set(run(m, presses).active.flatMap((s) => [...s])).size >= 2;

  const pred = inst.predictions[round];
  useEffect(() => {
    if (stage === 'predict' && pred) setRevealed(pred.prefix);
  }, [stage, round, pred]);

  const answer = (stateId: string) => {
    if (!pred) return;
    const after = run(m, pred.prefix + pred.symbol);
    const truth = [...after.active[after.active.length - 1]!][0];
    if (stateId === truth) {
      sfx.success();
      setRevealed(pred.prefix + pred.symbol);
      if (round + 1 >= inst.predictions.length) {
        setFinished(true);
        setMsg({ kind: 'ok', text: 'Correct! You can predict the machine.' });
        onComplete();
      } else {
        setMsg({ kind: 'ok', text: 'Correct. Next prediction.' });
        setRound(round + 1);
      }
    } else {
      sfx.error();
      setMsg({
        kind: 'bad',
        text: 'Not that state. From the highlighted state, follow the arrow labelled with the next input.',
      });
    }
  };

  const acceptingNow = m.states.some((s) => s.accepting && active.has(s.id));
  const rule = describeLanguage(inst.language);

  return (
    <div className="stack" style={{ gap: 8 }}>
      <p className="challenge-mission" style={{ margin: 0 }}>
        This machine accepts binary strings that <strong>{rule}</strong>.
      </p>
      <Stepper steps={['Play', 'Predict']} current={finished ? 2 : stage === 'play' ? 0 : 1} />
      <AutomatonEditor
        automaton={m}
        commit={() => undefined}
        readOnly
        active={active}
        lastEdges={last}
        verdict={null}
        height={168}
        showTable={false}
      />
      {stage === 'play' ? (
        <div className="stack" style={{ gap: 6 }}>
          <p style={{ margin: 0 }}>
            Press 0 or 1 and watch the highlighted state move. Start = arrow from nowhere. Accepting = double
            circle.
          </p>
          <div className="row">
            <button
              className="btn btn--lg"
              onClick={() => setPresses((p) => p + '0')}
              disabled={presses.length >= 12}
            >
              Press 0
            </button>
            <button
              className="btn btn--lg"
              onClick={() => setPresses((p) => p + '1')}
              disabled={presses.length >= 12}
            >
              Press 1
            </button>
            <button className="btn btn--ghost" onClick={() => setPresses('')}>
              Restart
            </button>
          </div>
          <p className="small" style={{ margin: 0 }} aria-live="polite">
            Inputs: <span className="mono">{presses || '(none)'}</span> · state{' '}
            <strong className="mono">{[...active].join(', ')}</strong>
            {acceptingNow ? ' (accepting)' : ''} · visited {visited.size}
          </p>
          <div className="row">
            <button className="btn btn--primary" disabled={!playedEnough} onClick={() => setStage('predict')}>
              Ready to predict
            </button>
            {!playedEnough && (
              <span className="small muted">Press at least three inputs and visit two states.</span>
            )}
          </div>
        </div>
      ) : (
        <div className="stack" style={{ gap: 6 }}>
          {pred && !finished && (
            <>
              <p style={{ margin: 0 }}>
                <strong>
                  Prediction {round + 1} of {inst.predictions.length}.
                </strong>{' '}
                After <span className="mono">{pred.prefix || '(nothing)'}</span> the machine is in{' '}
                <strong className="mono">{[...active].join(', ')}</strong>. Press{' '}
                <strong className="mono">{pred.symbol}</strong> — which state next?
              </p>
              <div className="option-row" role="group" aria-label="Choose the next state">
                {m.states.map((s) => (
                  <button key={s.id} className="btn" onClick={() => answer(s.id)}>
                    {s.name}
                    {s.accepting ? ' (accepting)' : ''}
                  </button>
                ))}
              </div>
              <button
                className="btn btn--ghost btn--sm"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => setStage('play')}
              >
                Back to playing
              </button>
            </>
          )}
        </div>
      )}
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}

/* ============================================================ accept (c15) */

function Accept({ seed, onComplete }: RunnerProps<AutomataSpec>) {
  const inst = useMemo(() => generateAccept(seed), [seed]);
  const sim = useSim(inst.machine);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [finished, setFinished] = useState(false);

  const submit = () => {
    const w = sim.view.input;
    if (w.length === 0) {
      setMsg({ kind: 'bad', text: 'Enter at least one symbol first.' });
      return;
    }
    sim.runAll();
    if (accepts(inst.machine, w)) {
      sfx.success();
      setFinished(true);
      setMsg({ kind: 'ok', text: `The machine accepts ${w}.` });
      onComplete();
    } else {
      sfx.error();
      const tr = run(inst.machine, w);
      const end = [...tr.active[tr.active.length - 1]!].join(', ');
      setMsg({
        kind: 'bad',
        text: `Rejected. After reading all of ${w} the machine ended in ${end || 'no state'}, which is not accepting. Try another sequence.`,
      });
    }
  };

  return (
    <div className="stack">
      <AutomatonEditor
        automaton={inst.machine}
        commit={() => undefined}
        readOnly
        active={sim.view.active}
        lastEdges={sim.view.lastEdges}
        verdict={sim.view.verdict}
        height={168}
        showTable={false}
      />
      <SimPanel sim={sim} />
      <div className="row">
        <button className="btn btn--primary" onClick={submit} disabled={finished}>
          Submit this password
        </button>
      </div>
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}

/* ============================================================ repair (c23) */

function Repair({ seed, draft, saveDraft, onComplete }: RunnerProps<AutomataSpec>) {
  const inst = useMemo(() => generateRepair(seed), [seed]);
  const initial = useMemo(() => {
    const d = sanitizeAutomaton(draft);
    return d && sameStates(d, inst.broken) ? d : inst.broken;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const h = useHistory<Automaton>(initial);
  useAutosave(h.value, saveDraft);
  const sim = useSim(h.value);
  const [check, setCheck] = useState<AutomatonCheck | null>(null);
  const [finished, setFinished] = useState(false);
  const req = useMemo(
    () => ({ mode: 'DFA' as const, language: inst.language, requireComplete: true }),
    [inst.language],
  );

  const doCheck = () => {
    const c = checkAutomaton(h.value, req);
    setCheck(c);
    if (c.ok) {
      sfx.success();
      setFinished(true);
      onComplete();
    } else sfx.error();
  };

  return (
    <div className="stack">
      <p style={{ margin: 0 }}>
        The machine must accept exactly the binary strings that{' '}
        <strong>{describeLanguage(inst.language)}</strong>. Fix the arrows. The states cannot be changed.
      </p>
      <div className="small">
        <strong>Examples</strong> (what the repaired machine must do, and what your machine does now):
        <ul className="example-list">
          {inst.examples.map((ex) => {
            const now = accepts(h.value, ex.input);
            return (
              <li key={ex.input} className={now === ex.accept ? 'ex-ok' : 'ex-bad'}>
                <span className="mono">{ex.input}</span> should be {ex.accept ? 'accepted' : 'rejected'}; now{' '}
                {now ? 'accepted' : 'rejected'} {now === ex.accept ? '✓' : '✗'}
              </li>
            );
          })}
        </ul>
      </div>
      <AutomatonEditor
        automaton={h.value}
        commit={h.commit}
        undo={h.undo}
        redo={h.redo}
        canUndo={h.canUndo}
        canRedo={h.canRedo}
        lockStates
        readOnly={finished}
        active={sim.view.active}
        lastEdges={sim.view.lastEdges}
        verdict={sim.view.verdict}
        height={200}
        showTable={false}
      />
      <SimPanel sim={sim} />
      <div className="row">
        <button className="btn btn--primary" onClick={doCheck} disabled={finished}>
          Check the machine
        </button>
        <button
          className="btn btn--ghost"
          disabled={finished}
          onClick={() => {
            h.reset(inst.broken);
            setCheck(null);
          }}
        >
          Restore the damaged machine
        </button>
      </div>
      {check && <CheckFeedback check={check} />}
    </div>
  );
}

function CheckFeedback({ check }: { check: AutomatonCheck }) {
  return (
    <div className="stack" style={{ gap: 6 }}>
      <Feedback kind={check.ok ? 'ok' : 'bad'}>
        {check.ok
          ? 'Verified against every possible string. The machine is correct.'
          : check.messages.join(' ')}
      </Feedback>
      {check.notes.map((n) => (
        <Feedback key={n} kind="info">
          {n}
        </Feedback>
      ))}
    </div>
  );
}

/* ============================================================ NFA trace (c24) */

function NfaTrace({ seed, onComplete }: RunnerProps<AutomataSpec>) {
  const inst = useMemo(() => generateTrace(seed), [seed]);
  const m = inst.machine;
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [verdict, setVerdict] = useState<'accept' | 'reject' | null>(null);
  const [showSteps, setShowSteps] = useState(true);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const w = inst.strings[idx]!;
  const sim = useSim(m);

  useEffect(() => {
    sim.setInput(w);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w]);

  const check = () => {
    const tr = run(m, w);
    const truth = tr.active[tr.active.length - 1]!;
    const same = truth.size === picked.size && [...truth].every((s) => picked.has(s));
    if (!same) {
      sfx.error();
      setMsg({
        kind: 'bad',
        text:
          picked.size === 0
            ? 'Select the states that are active after the whole input has been read.'
            : 'The set of active states is not right. Follow every arrow from every active state, one symbol at a time. Use “Show steps” if you need to.',
      });
      return;
    }
    if (verdict === null) {
      setMsg({
        kind: 'bad',
        text: 'Good, those are the active states. Now decide: is the string accepted or rejected?',
      });
      return;
    }
    if ((verdict === 'accept') !== tr.accepted) {
      sfx.error();
      setMsg({
        kind: 'bad',
        text: 'A string is accepted when at least one active state is accepting after the last symbol.',
      });
      return;
    }
    sfx.success();
    if (idx + 1 >= inst.strings.length) {
      setFinished(true);
      setMsg({ kind: 'ok', text: 'All strings traced correctly.' });
      onComplete();
    } else {
      setIdx(idx + 1);
      setPicked(new Set());
      setVerdict(null);
      setShowSteps(false);
      setMsg({
        kind: 'ok',
        text: 'Correct! Next string. This time the steps are hidden: trace it yourself (you can still reveal them).',
      });
    }
  };

  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="stack">
      <Stepper
        steps={inst.strings.map((_, i) => `String ${i + 1}`)}
        current={finished ? inst.strings.length : idx}
      />
      <AutomatonEditor
        automaton={m}
        commit={() => undefined}
        readOnly
        active={showSteps ? sim.view.active : picked}
        lastEdges={showSteps ? sim.view.lastEdges : undefined}
        verdict={null}
        height={168}
        showTable={false}
      />
      <p style={{ margin: 0 }}>
        Input string:{' '}
        <strong className="mono" style={{ fontSize: '1.3rem' }}>
          {w}
        </strong>
      </p>
      {showSteps ? (
        <SimPanel sim={sim} />
      ) : (
        <button
          className="btn btn--sm btn--ghost"
          style={{ alignSelf: 'flex-start' }}
          onClick={() => setShowSteps(true)}
        >
          Show steps
        </button>
      )}
      <div className="stack" style={{ gap: 6 }}>
        <div className="panel-title">Your answer</div>
        <p className="small" style={{ margin: 0 }}>
          After the whole string is read, which states are active?
        </p>
        <div className="option-row" role="group" aria-label="Active states">
          {m.states.map((s) => (
            <button
              key={s.id}
              className="btn btn--sm"
              aria-pressed={picked.has(s.id)}
              onClick={() => toggle(s.id)}
            >
              {s.name}
              {s.accepting ? ' (accepting)' : ''}
            </button>
          ))}
        </div>
        <div className="row" role="group" aria-label="Accept or reject">
          <span className="small">Verdict:</span>
          <button
            className="btn btn--sm"
            aria-pressed={verdict === 'accept'}
            onClick={() => setVerdict('accept')}
          >
            Accepted
          </button>
          <button
            className="btn btn--sm"
            aria-pressed={verdict === 'reject'}
            onClick={() => setVerdict('reject')}
          >
            Rejected
          </button>
        </div>
        <div>
          <button className="btn btn--primary" onClick={check} disabled={finished}>
            Check my answer
          </button>
        </div>
      </div>
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}

/* ============================================================ build */

function Build({ seed, draft, saveDraft, onComplete, scaffold, setScaffold, spec }: Sub<'build'>) {
  const inst = useMemo(() => generateAutomataBuild(seed, spec), [seed, spec]);
  const initial = useMemo(() => {
    const d = sanitizeAutomaton(draft, 14);
    return d ?? inst.starter;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const h = useHistory<Automaton>(initial);
  useAutosave(h.value, saveDraft);
  const sim = useSim(h.value);
  const [check, setCheck] = useState<AutomatonCheck | null>(null);
  const [finished, setFinished] = useState(false);
  const a = h.value;
  const req = inst.requirement;

  const doCheck = () => {
    const c = checkAutomaton(a, req);
    setCheck(c);
    if (c.ok) {
      sfx.success();
      setFinished(true);
      onComplete({ efficient: a.states.length <= inst.minimal });
    } else sfx.error();
  };

  // quick feedback on short strings, without revealing the machine
  const sample = useMemo(() => {
    if (a.states.length === 0 || !a.start) return null;
    const bad: string[] = [];
    let total = 0;
    for (const w of stringsUpTo(4)) {
      total++;
      if (accepts(a, w) !== matches(req.language, w)) bad.push(w);
    }
    return { total, bad };
  }, [a, req.language]);

  const addScaffold = () => {
    if (a.states.length === 0) h.commit(scaffoldStates(inst.scaffoldCount));
    setScaffold(true);
  };

  const hasAccepting = a.states.some((s) => s.accepting);
  const tutorial = spec.tutorial
    ? [
        { text: 'Add some states with the “State” button', done: a.states.length >= 2 },
        { text: 'Choose a start state (select it, then press “Start”)', done: !!a.start },
        { text: 'Mark at least one accepting state', done: hasAccepting },
        {
          text: 'Draw arrows (drag from a state’s dot) so every state has a 0-arrow and a 1-arrow',
          done: a.transitions.length >= a.states.length * 2 && a.states.length > 0,
        },
        { text: 'Try some strings in the simulator', done: sim.view.input.length > 0 },
        { text: 'Press “Check my machine”', done: !!check },
      ]
    : null;

  return (
    <div className="stack">
      <p style={{ margin: 0 }}>
        Build a <strong>{spec.mode}</strong> that accepts exactly the binary strings that{' '}
        <strong>{inst.languageText}</strong>. Every other string, including the empty string if it does not
        fit, must be rejected.
        {spec.mode === 'NFA' &&
          spec.requireNondeterminism &&
          ' It must contain a real branch: a state with two arrows for the same symbol, where both choices matter.'}
        {req.maxStates !== undefined && ` Use at most ${req.maxStates} states.`}
      </p>
      {spec.optimise && (
        <p className="notice notice--info small">
          The loaded machine is correct but bigger than it needs to be. Simplify it without changing what it
          accepts.
        </p>
      )}
      {tutorial && (
        <div className="panel">
          <div className="panel-title">Workstation tutorial</div>
          <Checklist items={tutorial} />
        </div>
      )}
      <AutomatonEditor
        automaton={a}
        commit={h.commit}
        undo={h.undo}
        redo={h.redo}
        canUndo={h.canUndo}
        canRedo={h.canRedo}
        readOnly={finished}
        active={sim.view.active}
        lastEdges={sim.view.lastEdges}
        verdict={sim.view.verdict}
        maxStates={Math.max(12, req.maxStates ?? 0, a.states.length)}
        height={220}
      />
      <div className="row small muted">
        <span>
          States: <strong>{a.states.length}</strong>
          {req.maxStates !== undefined && <> (limit {req.maxStates})</>}
        </span>
        {!spec.optimise && a.states.length === 0 && !scaffold && (
          <button className="btn btn--sm btn--ghost" onClick={addScaffold}>
            Stuck? Add {inst.scaffoldCount} empty states to start from
          </button>
        )}
        {scaffold && <span className="chip chip--amber">starter states used</span>}
      </div>
      <SimPanel sim={sim} />
      {sample && sample.bad.length > 0 && a.states.length > 0 && (
        <p className="small muted" style={{ margin: 0 }}>
          Quick test: {sample.total - sample.bad.length} of {sample.total} short strings are handled
          correctly. Wrong on, for example:{' '}
          <span className="mono">
            {sample.bad
              .slice(0, 4)
              .map((w) => w || 'ε')
              .join('  ')}
          </span>
        </p>
      )}
      {sample && sample.bad.length === 0 && (
        <p className="small" style={{ margin: 0, color: 'var(--green)' }}>
          Quick test: all {sample.total} short strings are handled correctly. Press check for the full proof.
        </p>
      )}
      <div className="row">
        <button className="btn btn--primary" onClick={doCheck} disabled={finished}>
          Check my machine
        </button>
      </div>
      {check && <CheckFeedback check={check} />}
    </div>
  );
}
