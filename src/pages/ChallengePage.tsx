import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Check, Lightbulb, RotateCcw, SkipForward } from 'lucide-react';
import { useGame } from '@/stores/gameStore';
import { ALL_CHALLENGES, FINAL_CHALLENGE_ID, getChallenge } from '@/challenges';
import { TOPIC_LABEL, type Challenge } from '@/types/challenge';
import {
  availability,
  fixedChallengeSeed,
  instanceSeed,
  isDone,
  nextChallenge,
  pointsFor,
} from '@/stores/progress';
import { Runner } from '@/components/game/Runner';
import { LessonStep } from '@/components/game/LessonStep';
import type { CompleteInfo } from '@/components/game/runnerTypes';
import { sfx } from '@/services/audio';

type Phase = 'learn' | 'play';

interface Props {
  practice?: boolean;
}

interface Result {
  points: number;
  first: boolean;
  clue?: string;
}

export default function ChallengePage({ practice = false }: Props) {
  const { challengeId = '' } = useParams();
  const challenge = getChallenge(challengeId);
  if (!challenge) {
    return (
      <div className="page stack">
        <h1>Challenge not found</h1>
        <p className="muted">There is no challenge with that id.</p>
        <Link className="btn" to={practice ? '/practice' : '/play'}>
          Back
        </Link>
      </div>
    );
  }
  return practice ? <PracticeShell challenge={challenge} /> : <GameShell challenge={challenge} />;
}

/* ------------------------------------------------------------------ game */

function GameShell({ challenge }: { challenge: Challenge }) {
  const save = useGame((s) => s.save);
  const navigate = useNavigate();
  const { completeChallenge, takeHint, skipChallenge, newInstance, setScaffold, setDraft, setCurrent } =
    useGame.getState();
  const [result, setResult] = useState<Result | null>(null);
  const id = challenge.id;

  useEffect(() => {
    setCurrent(id);
    return () => useGame.getState().setCurrent(null);
  }, [id, setCurrent]);

  const seed = save ? instanceSeed(save, id) : fixedChallengeSeed(id);
  const draft = save?.drafts[id];
  const hintsUsed = save?.hints[id] ?? 0;
  const done = save ? isDone(save, id) : false;
  const scaffold = save?.scaffold.includes(id) ?? false;
  const nextId = save ? nextChallenge(save)?.id : undefined;

  const onComplete = useCallback(
    (info?: CompleteInfo) => {
      const r = completeChallenge(id, info);
      sfx.success();
      setResult({ ...r, clue: info?.clue });
    },
    [completeChallenge, id],
  );
  const saveDraft = useCallback((d: unknown) => setDraft(id, d), [setDraft, id]);
  const setScaffoldFor = useCallback((on: boolean) => setScaffold(id, on), [setScaffold, id]);

  if (!save) return <Navigate to="/modes" replace />;
  const av = availability(save, challenge);
  if (!av.available && !done) {
    return (
      <div className="page stack" style={{ maxWidth: 640 }}>
        <h1>Locked</h1>
        <p className="notice notice--warn">{av.reason}</p>
        <Link className="btn" to="/play">
          <ArrowLeft size={16} /> Back to the room
        </Link>
      </div>
    );
  }
  const canSkip = save.mode === 'workshop' && !done && challenge.id !== FINAL_CHALLENGE_ID;

  const afterComplete = () => {
    if (challenge.id === FINAL_CHALLENGE_ID) navigate('/play/escape');
    else if (nextId) navigate(`/play/${nextId}`);
    else navigate('/play');
  };

  return (
    <Shell
      challenge={challenge}
      hintsUsed={hintsUsed}
      onHint={() => takeHint(id)}
      onNewInstance={() => {
        setResult(null);
        newInstance(id);
      }}
      onSkip={
        canSkip
          ? () => {
              skipChallenge(id);
              navigate('/play');
            }
          : undefined
      }
      backTo="/play"
      done={done}
      result={result}
      completion={
        result || done ? (
          <Completion
            challenge={challenge}
            result={result}
            hintsUsed={hintsUsed}
            nextTitle={nextId ? getChallenge(nextId)?.title : undefined}
            isFinal={challenge.id === FINAL_CHALLENGE_ID}
            onNext={afterComplete}
            backTo="/play"
            stored={save.completed[id]?.points}
          />
        ) : null
      }
    >
      <Runner
        key={id}
        challenge={challenge}
        seed={seed}
        draft={draft}
        saveDraft={saveDraft}
        onComplete={onComplete}
        scaffold={scaffold}
        setScaffold={setScaffoldFor}
        replay={done}
      />
    </Shell>
  );
}

/* ------------------------------------------------------------------ practice */

function PracticeShell({ challenge }: { challenge: Challenge }) {
  const navigate = useNavigate();
  const id = challenge.id;
  const [resetKey, setResetKey] = useState(0);
  const [hints, setHints] = useState(0);
  const [scaffold, setScaffold] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const seed = fixedChallengeSeed(id);
  const noop = useCallback(() => undefined, []);
  const onComplete = useCallback((info?: CompleteInfo) => {
    sfx.success();
    setResult({ points: 0, first: false, clue: info?.clue });
  }, []);
  const nextPractice = useMemo(() => {
    const i = ALL_CHALLENGES.findIndex((c) => c.id === id);
    return i >= 0 && i + 1 < ALL_CHALLENGES.length ? ALL_CHALLENGES[i + 1] : null;
  }, [id]);

  useEffect(() => {
    setHints(0);
    setResult(null);
    setResetKey(0);
  }, [id]);

  return (
    <Shell
      challenge={challenge}
      hintsUsed={hints}
      onHint={() => setHints((h) => Math.min(3, h + 1))}
      onNewInstance={() => {
        setResult(null);
        setHints(0);
        setResetKey((k) => k + 1);
      }}
      backTo="/practice"
      practice
      done={false}
      result={result}
      completion={
        result ? (
          <Completion
            challenge={challenge}
            result={result}
            hintsUsed={hints}
            practice
            nextTitle={nextPractice?.title}
            backTo="/practice"
            onNext={() => {
              if (nextPractice) navigate(`/practice/${nextPractice.id}`);
              else setResult(null);
            }}
          />
        ) : null
      }
    >
      <Runner
        key={`${id}:${resetKey}`}
        challenge={challenge}
        seed={seed}
        draft={undefined}
        saveDraft={noop}
        onComplete={onComplete}
        scaffold={scaffold}
        setScaffold={setScaffold}
        replay={false}
      />
    </Shell>
  );
}

/* ------------------------------------------------------------------ shared shell */

interface ShellProps {
  challenge: Challenge;
  hintsUsed: number;
  onHint: () => void;
  onNewInstance: () => void;
  onSkip?: () => void;
  backTo: string;
  practice?: boolean;
  done: boolean;
  result: Result | null;
  completion: React.ReactNode;
  children: React.ReactNode;
}

function Shell({
  challenge: c,
  hintsUsed,
  onHint,
  onNewInstance,
  onSkip,
  backTo,
  practice,
  done,
  completion,
  children,
}: ShellProps) {
  const [params] = useSearchParams();
  const demo = params.get('demo') === '1';
  const skipLesson = params.get('play') === '1' || done;
  const [phase, setPhase] = useState<Phase>(() => (skipLesson ? 'play' : 'learn'));
  const hints = c.hints.filter((h): h is string => !!h);
  const [confirmNew, setConfirmNew] = useState(false);

  useEffect(() => {
    setPhase(skipLesson ? 'play' : 'learn');
  }, [c.id, skipLesson]);

  return (
    <div className="page page--wide stack">
      <div className="row row--between">
        <Link className="btn btn--sm btn--ghost" to={backTo}>
          <ArrowLeft size={16} /> {practice ? 'Practice menu' : 'Challenge list'}
        </Link>
        <div className="row">
          <span className="chip chip--cyan">{TOPIC_LABEL[c.topic]}</span>
          <span className="chip" aria-label={`Difficulty ${c.difficulty} of 5`}>
            {'★'.repeat(c.difficulty)}
            {'☆'.repeat(5 - c.difficulty)}
          </span>
          {c.bonus && <span className="chip chip--violet">bonus</span>}
          {practice && <span className="chip chip--amber">practice: no points</span>}
          {done && !practice && <span className="chip chip--green">completed</span>}
        </div>
      </div>

      <header className="stack" style={{ gap: 6 }}>
        <div className="challenge-title">
          <span className="num">CHALLENGE {String(c.number).padStart(2, '0')}</span>
          <h1 style={{ margin: 0, fontSize: 'clamp(1.5rem, 3.4vw, 2.2rem)' }}>{c.title}</h1>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          {c.narrative}
        </p>
      </header>

      <div className="phase-tabs" role="tablist" aria-label="Learn then try">
        <button
          type="button"
          role="tab"
          aria-selected={phase === 'learn'}
          className={`phase-tab${phase === 'learn' ? ' is-active' : ''}`}
          onClick={() => setPhase('learn')}
        >
          <BookOpen size={16} /> 1. Learn the concept
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={phase === 'play'}
          className={`phase-tab${phase === 'play' ? ' is-active' : ''}`}
          onClick={() => setPhase('play')}
        >
          2. Try the puzzle
        </button>
      </div>

      {completion}

      {phase === 'learn' ? (
        <div className="panel panel--glow">
          <LessonStep challenge={c} demo={demo} onStart={() => setPhase('play')} />
        </div>
      ) : (
        <div className="challenge-layout">
          <section className="panel workspace" aria-label="Workspace">
            {children}
          </section>

          <aside className="stack" aria-label="Challenge help">
            <div className="panel stack">
              <div className="panel-title">Objective</div>
              <p className="objective" style={{ margin: 0 }}>
                {c.objective}
              </p>
              <ul className="instructions">
                {c.instructions.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>

            <div className="panel stack">
              <div className="panel-title">
                <Lightbulb size={14} /> Hints ({hintsUsed}/{hints.length})
              </div>
              {hints.slice(0, hintsUsed).map((h, i) => (
                <div className="hint" key={i}>
                  <b>HINT {i + 1}</b>
                  <div>{h}</div>
                </div>
              ))}
              {hintsUsed < hints.length ? (
                <button className="btn btn--sm" onClick={onHint}>
                  Show hint {hintsUsed + 1}
                </button>
              ) : (
                <p className="small muted" style={{ margin: 0 }}>
                  No more hints.
                </p>
              )}
            </div>

            <div className="panel stack">
              <div className="panel-title">Options</div>
              <div className="row">
                <button className="btn btn--sm btn--ghost" onClick={() => setPhase('learn')}>
                  <BookOpen size={14} /> Back to lesson
                </button>
                {confirmNew ? (
                  <>
                    <button
                      className="btn btn--sm btn--danger"
                      onClick={() => {
                        setConfirmNew(false);
                        onNewInstance();
                      }}
                    >
                      Yes, reset
                    </button>
                    <button className="btn btn--sm btn--ghost" onClick={() => setConfirmNew(false)}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <button className="btn btn--sm" onClick={() => setConfirmNew(true)}>
                    <RotateCcw size={14} /> Reset puzzle
                  </button>
                )}
                {onSkip && (
                  <button className="btn btn--sm btn--ghost" onClick={onSkip}>
                    <SkipForward size={14} /> Skip
                  </button>
                )}
              </div>
              <p className="small muted" style={{ margin: 0 }}>
                Reset clears your work. The puzzle stays the same.
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ completion */

interface CompletionProps {
  challenge: Challenge;
  result: Result | null;
  hintsUsed: number;
  nextTitle?: string;
  isFinal?: boolean;
  practice?: boolean;
  backTo: string;
  onNext: () => void;
  stored?: number;
}

function Completion({
  challenge: c,
  result,
  hintsUsed,
  nextTitle,
  isFinal,
  practice,
  backTo,
  onNext,
  stored,
}: CompletionProps) {
  const points = result?.first ? result.points : (stored ?? pointsFor(c, hintsUsed, false));
  return (
    <section className="panel panel--glow stack fade-in" aria-live="polite" aria-label="Challenge complete">
      <div className="row row--between">
        <div className="panel-title" style={{ margin: 0, color: 'var(--green)' }}>
          <Check size={16} /> {result ? 'System restored' : 'Completed earlier'}
        </div>
        {!practice && (
          <span className="chip chip--green">
            {result && !result.first ? 'replay: no extra points' : `+${points} points`}
          </span>
        )}
      </div>
      <p style={{ margin: 0 }}>{c.success}</p>
      {c.milestone && result?.first && <p className="notice notice--info">{c.milestone}</p>}
      {c.clue && result && (
        <p className="notice" style={{ borderColor: 'var(--violet)' }}>
          <strong>Clue recovered: {c.clue.title}.</strong> {c.clue.text}
        </p>
      )}
      <div className="stack" style={{ gap: 6 }}>
        <h3 style={{ margin: 0 }}>Why it works</h3>
        <p style={{ margin: 0 }}>{c.explanation}</p>
        <details>
          <summary>Go deeper</summary>
          <p style={{ marginTop: 8 }}>{c.deeper}</p>
        </details>
        <p className="small muted" style={{ margin: 0 }}>
          <strong>In the real world:</strong> {c.realWorld}
        </p>
      </div>
      <div className="row">
        {practice ? (
          <>
            <button className="btn btn--primary" onClick={onNext}>
              {nextTitle ? `Next: ${nextTitle}` : 'Done'} <ArrowRight size={16} />
            </button>
            <Link className="btn btn--ghost" to={backTo}>
              Practice menu
            </Link>
          </>
        ) : (
          <>
            <button className="btn btn--primary" onClick={onNext}>
              {isFinal ? 'Open the exit' : nextTitle ? `Next: ${nextTitle}` : 'Challenge list'}{' '}
              <ArrowRight size={16} />
            </button>
            <Link className="btn btn--ghost" to={backTo}>
              Challenge list
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
