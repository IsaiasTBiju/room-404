import { useEffect, useMemo, useState } from 'react';
import type { RunnerProps } from '@/components/game/runnerTypes';
import type { SearchSpec } from '@/types/challenge';
import {
  applyGuess,
  linearComparisons,
  midpoint,
  optimalComparisons,
  outcome,
  remaining,
  replay,
  worstCaseComparisons,
} from '@/engines/search/search';
import { generateSearch } from '@/generators/simple';
import { sfx } from '@/services/audio';
import { Feedback } from '../common';

interface SearchDraft {
  attempt: number;
  guesses: number[];
}

function restore(draft: unknown, n: number): SearchDraft {
  const out: SearchDraft = { attempt: 0, guesses: [] };
  if (draft && typeof draft === 'object') {
    const d = draft as Partial<SearchDraft>;
    if (Number.isInteger(d.attempt) && (d.attempt as number) >= 0 && (d.attempt as number) < 1000) out.attempt = d.attempt as number;
    if (Array.isArray(d.guesses))
      out.guesses = d.guesses.filter((g): g is number => Number.isInteger(g) && g >= 1 && g <= n).slice(0, 64);
  }
  return out;
}

const fmt = (v: number) => v.toLocaleString('en-GB');

export default function SearchRunner({ challenge, seed, draft, saveDraft, onComplete }: RunnerProps<SearchSpec>) {
  const { n, guidance, compareLinear } = challenge.spec;
  const limit = worstCaseComparisons(n);
  const [state0] = useState(() => restore(draft, n));
  const [attempt, setAttempt] = useState(state0.attempt);
  const [guesses, setGuesses] = useState<number[]>(state0.guesses);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // Fixed puzzle: same target every time for this challenge (retry does not re-roll).
  const target = useMemo(() => generateSearch(seed, n).target, [seed, n]);
  const state = useMemo(() => replay(n, target, guesses), [n, target, guesses]);
  const result = outcome(state, limit);
  const left = limit - state.guesses.length;
  const mid = midpoint(state.lo, state.hi);

  useEffect(() => {
    saveDraft({ attempt, guesses });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, guesses]);

  // If a restored draft already won, mark complete once — never on a fresh start.
  useEffect(() => {
    if (state0.guesses.length === 0) return;
    if (result === 'won' && !done) {
      setDone(true);
      onComplete({ efficient: state.guesses.length <= optimalComparisons(n, target) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const guess = (value: number) => {
    if (result !== 'playing') return;
    if (!Number.isInteger(value) || value < 1 || value > n) {
      setError(`Enter a whole number from 1 to ${fmt(n)}.`);
      return;
    }
    if (value < state.lo || value > state.hi) {
      setError(`Record ${fmt(value)} is already ruled out. Pick a record inside the remaining range ${fmt(state.lo)} to ${fmt(state.hi)}.`);
      return;
    }
    setError(null);
    setText('');
    const next = applyGuess(state, value, target);
    setGuesses([...guesses, value]);
    const res = outcome(next, limit);
    if (res === 'won') {
      sfx.success();
      setDone(true);
      onComplete({ efficient: next.guesses.length <= optimalComparisons(n, target) });
    } else if (res === 'lost') sfx.error();
    else sfx.click();
  };

  const retry = () => {
    setAttempt(attempt + 1);
    setGuesses([]);
    setError(null);
    setText('');
  };

  const pctLo = ((state.lo - 1) / n) * 100;
  const pctW = Math.max(0.5, ((state.hi - state.lo + 1) / n) * 100);
  const last = state.guesses[state.guesses.length - 1];
  const showGrid = n <= 100;
  const guessed = new Map(state.guesses.map((g) => [g.value, g.feedback]));

  return (
    <div className="stack">
      <div className="row" style={{ gap: 24, flexWrap: 'wrap' }}>
        <div className="register-box">
          <span className="hud-label">Guesses left</span>
          <span className="register-value" aria-live="polite">{Math.max(0, left)}</span>
        </div>
        <div className="register-box">
          <span className="hud-label">Records remaining</span>
          <span className="register-value">{fmt(remaining(state))}</span>
        </div>
        <p className="muted" style={{ margin: 0, alignSelf: 'center' }}>
          {fmt(n)} records, numbered 1 to {fmt(n)}. You have {limit} guesses in total.
        </p>
      </div>

      <div>
        <div className="interval-bar" role="img" aria-label={`Possible records: ${fmt(state.lo)} to ${fmt(state.hi)}`}>
          <div className="interval-fill" style={{ left: `${pctLo}%`, width: `${pctW}%` }} />
        </div>
        <div className="interval-labels mono">
          <span>1</span>
          <span>
            possible: {fmt(state.lo)} to {fmt(state.hi)}
          </span>
          <span>{fmt(n)}</span>
        </div>
      </div>

      {showGrid && (
        <div className="record-grid" role="group" aria-label="Records">
          {Array.from({ length: n }, (_, i) => i + 1).map((v) => {
            const out = v < state.lo || v > state.hi;
            const fb = guessed.get(v);
            return (
              <button
                key={v}
                className={`record${out ? ' record--out' : ''}${guidance && v === mid && result === 'playing' ? ' record--mid' : ''}${fb === 'found' ? ' record--found' : ''}`}
                disabled={result !== 'playing' || out}
                aria-label={`Record ${v}${out ? ', ruled out' : ''}${guidance && v === mid && result === 'playing' ? ', the middle of the remaining records' : ''}`}
                onClick={() => guess(v)}
              >
                {v}
              </button>
            );
          })}
        </div>
      )}

      {result === 'playing' && (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            guess(text.trim() === '' ? NaN : Number(text));
          }}
        >
          <div>
            <label htmlFor="rec">Record number</label>
            <input id="rec" className="mono" type="text" inputMode="numeric" value={text} onChange={(e) => setText(e.target.value.replace(/[^\d]/g, '').slice(0, 7))} style={{ width: 160 }} autoComplete="off" />
          </div>
          <button type="submit" className="btn btn--primary" style={{ alignSelf: 'flex-end' }}>
            Guess
          </button>
        </form>
      )}
      {guidance && result === 'playing' && (
        <p className="muted" style={{ margin: 0 }}>
          Tip: the middle of the remaining records is {fmt(mid)}. Each guess there removes about half the possibilities.
        </p>
      )}
      {error && <Feedback kind="warn" role="alert">{error}</Feedback>}
      {last && result === 'playing' && (
        <Feedback kind="info">
          Record {fmt(last.value)}: the hidden record is {last.feedback === 'higher' ? 'higher' : 'lower'}.
        </Feedback>
      )}
      {result === 'lost' && (
        <Feedback kind="bad" role="alert">
          Out of guesses. The hidden record was not found within {limit} guesses. Try the middle of the remaining records each time.
        </Feedback>
      )}
      {result === 'won' && (
        <Feedback kind="ok">
          Found record {fmt(target)} in {state.guesses.length} guess{state.guesses.length === 1 ? '' : 'es'}.
          {compareLinear && (
            <>
              {' '}
              Checking one by one (1, 2, 3, ...) would have taken {fmt(linearComparisons(target))} comparisons. Binary search needs at most {limit} even for {fmt(n)} records.
            </>
          )}
        </Feedback>
      )}
      {result === 'lost' && (
        <div>
          <button className="btn btn--primary" onClick={retry}>
            Try again with a new hidden record
          </button>
        </div>
      )}

      {state.guesses.length > 0 && (
        <table className="history-table">
          <caption>Guess history</caption>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Record</th>
              <th scope="col">Answer</th>
            </tr>
          </thead>
          <tbody>
            {state.guesses.map((g, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td className="mono">{fmt(g.value)}</td>
                <td>{g.feedback === 'found' ? 'Found' : g.feedback === 'higher' ? 'Hidden record is higher ↑' : 'Hidden record is lower ↓'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
