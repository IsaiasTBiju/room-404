import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { type Automaton, emptyAutomaton } from '@/engines/automata/model';
import { accepts, isDeterministic, missingTransitions, stringsUpTo } from '@/engines/automata/simulate';
import { determinize } from '@/engines/automata/operations';
import { AutomatonEditor } from '@/components/engines/automata/AutomatonEditor';
import { SimPanel, useSim } from '@/components/engines/automata/SimPanel';
import { useHistory } from '@/components/engines/circuits/useHistory';

export default function AutomataSandbox() {
  const h = useHistory<Automaton>(emptyAutomaton());
  const a = h.value;
  const sim = useSim(a);
  const deterministic = isDeterministic(a);
  const missing = missingTransitions(a).length;

  const accepted = useMemo(() => {
    if (!a.start) return [];
    const out: string[] = [];
    for (const w of stringsUpTo(4)) if (accepts(a, w)) out.push(w === '' ? 'ε' : w);
    return out;
  }, [a]);

  const dfaSize = useMemo(() => {
    if (!a.start || deterministic || a.states.length > 8) return null;
    return determinize(a)?.states.length ?? null;
  }, [a, deterministic]);

  return (
    <div className="page page--wide stack">
      <div>
        <h1>Automata lab</h1>
        <p className="muted" style={{ margin: 0 }}>
          A free workspace for finite automata over the alphabet {'{0, 1}'}. Draw states and arrows, then test
          strings. Nothing is scored or saved.
        </p>
      </div>
      <div className="panel stack">
        <AutomatonEditor
          automaton={a}
          commit={h.commit}
          undo={h.undo}
          redo={h.redo}
          canUndo={h.canUndo}
          canRedo={h.canRedo}
          active={sim.view.active}
          lastEdges={sim.view.lastEdges}
          verdict={sim.view.verdict}
          height={360}
        />
      </div>
      <div className="grid-2">
        <div className="panel">
          <SimPanel sim={sim} />
        </div>
        <div className="panel stack">
          <div className="panel-title">About your machine</div>
          <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
            <li>
              {a.states.length} states, {a.transitions.length} arrows.
            </li>
            <li>
              {deterministic
                ? 'Every state has at most one arrow per symbol (deterministic).'
                : 'Some state has two arrows for the same symbol (nondeterministic: an NFA).'}
            </li>
            {deterministic && a.states.length > 0 && (
              <li>
                {missing === 0
                  ? 'Complete: every state has a 0-arrow and a 1-arrow.'
                  : `${missing} arrow${missing === 1 ? ' is' : 's are'} missing. A missing arrow means the input is rejected.`}
              </li>
            )}
            {dfaSize !== null && <li>An equivalent DFA needs {dfaSize} states.</li>}
          </ul>
          <div>
            <div className="small muted">Accepted strings up to length 4:</div>
            <p className="mono small" style={{ margin: 0, wordBreak: 'break-word' }}>
              {accepted.length ? accepted.join('  ') : a.start ? '(none)' : 'Choose a start state first.'}
            </p>
          </div>
        </div>
      </div>
      <div className="row">
        <button className="btn btn--ghost btn--sm" onClick={() => h.reset(emptyAutomaton())}>
          Clear workspace
        </button>
        <Link className="btn btn--ghost btn--sm" to="/practice">
          Back to practice
        </Link>
      </div>
    </div>
  );
}
