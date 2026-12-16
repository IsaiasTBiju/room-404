import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Lightbulb, RotateCcw, SkipForward, X } from 'lucide-react';
import { useGame } from '@/stores/gameStore';
import { ALL_CHALLENGES, FINAL_CHALLENGE_ID, getChallenge } from '@/challenges';
import { TOPIC_LABEL, type Challenge } from '@/types/challenge';
import {
  availability,
  continuePath,
  fixedChallengeSeed,
  instanceSeed,
  isDone,
  nextChallenge,
} from '@/stores/progress';
import { Runner } from '@/components/game/Runner';
import type { CompleteInfo } from '@/components/game/runnerTypes';
import { sfx } from '@/services/audio';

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
      <div className="page stack" style={{ maxWidth: 640 }}>
        <h1>Challenge not found</h1>
        <Link className="btn" to={practice ? '/practice' : '/'}>
          Back
        </Link>
      </div>
    );
  }
  return practice ? <PracticeShell challenge={challenge} /> : <GameShell challenge={challenge} />;
}

function GameShell({ challenge }: { challenge: Challenge }) {
  const save = useGame((s) => s.save);
  const navigate = useNavigate();
  const completeChallenge = useGame((s) => s.completeChallenge);
  const takeHint = useGame((s) => s.takeHint);
  const skipChallenge = useGame((s) => s.skipChallenge);
  const newInstance = useGame((s) => s.newInstance);
  const setScaffold = useGame((s) => s.setScaffold);
  const setDraft = useGame((s) => s.setDraft);
  const setCurrent = useGame((s) => s.setCurrent);
  const [result, setResult] = useState<Result | null>(null);
  const id = challenge.id;
  const done = !!save && isDone(save, id);
  const needsIntro = !!save && !save.actIntros.includes(challenge.act) && !done;

  useEffect(() => {
    setCurrent(id);
    setResult(null);
    return () => useGame.getState().setCurrent(null);
  }, [id, setCurrent]);

  const seed = save ? instanceSeed(save, id) : fixedChallengeSeed(id);
  const draft = save?.drafts[id];
  const hintsUsed = save?.hints[id] ?? 0;
  const scaffold = save?.scaffold.includes(id) ?? false;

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

  if (!save) return <Navigate to="/" replace />;
  if (needsIntro) return <Navigate to={`/play/intro/${challenge.act}`} replace />;

  const av = availability(save, challenge);
  if (!av.available && !done) {
    return (
      <div className="page stack" style={{ maxWidth: 640 }}>
        <h1>Locked</h1>
        <p className="notice notice--warn">{av.reason}</p>
        <Link className="btn" to="/play">
          Challenge list
        </Link>
      </div>
    );
  }

  const live = useGame.getState().save ?? save;
  const nextPath = continuePath(live);
  const next = nextChallenge(live);
  const canSkip = save.mode === 'workshop' && !done && challenge.id !== FINAL_CHALLENGE_ID;

  const goNext = () => {
    if (challenge.id === FINAL_CHALLENGE_ID) navigate('/play/escape');
    else navigate(continuePath(useGame.getState().save!));
  };

  const nextLabel = nextPath.includes('/intro/')
    ? 'Next: learn Act concepts'
    : next
      ? `Next: ${next.title}`
      : 'Challenge list';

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
              navigate(continuePath(useGame.getState().save!));
            }
          : undefined
      }
      backTo="/play"
      done={done}
      result={result}
      nextLabel={nextLabel}
      isFinal={challenge.id === FINAL_CHALLENGE_ID}
      onContinue={goNext}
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
        replay={done && !result}
      />
    </Shell>
  );
}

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

  const goNext = () => {
    if (nextPractice) navigate(`/practice/${nextPractice.id}`);
    else setResult(null);
  };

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
      nextLabel={nextPractice ? `Next: ${nextPractice.title}` : 'Practice menu'}
      onContinue={goNext}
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
  nextLabel: string;
  isFinal?: boolean;
  onContinue: () => void;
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
  result,
  nextLabel,
  isFinal,
  onContinue,
  children,
}: ShellProps) {
  const hints = c.hints.filter((h): h is string => !!h);
  const [confirmNew, setConfirmNew] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);

  // Only open the success modal right after a solve — never trap on revisit.
  useEffect(() => {
    setOverlayOpen(!!result);
    setShowHints(false);
    setConfirmNew(false);
  }, [result, c.id]);

  useEffect(() => {
    if (!overlayOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOverlayOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlayOpen]);

  const canContinue = !!result || done;

  return (
    <div className="page challenge-shell">
      <header className="challenge-top">
        <div className="challenge-top-bar">
          <Link className="btn btn--sm btn--ghost" to={backTo}>
            <ArrowLeft size={16} /> Back
          </Link>
          <p className="eyebrow challenge-id">
            {String(c.number).padStart(2, '0')} · {c.title}
          </p>
          <span className="chip">{TOPIC_LABEL[c.topic]}</span>
        </div>
        <h1 className="challenge-goal">{c.objective}</h1>
        {c.narrative && <p className="challenge-mission">{c.narrative}</p>}
        <p className="challenge-how-inline">
          {c.instructions.map((t, i) => (
            <span key={i}>
              <b>{i + 1}.</b> {t}
              {i < c.instructions.length - 1 ? ' · ' : ''}
            </span>
          ))}
        </p>
      </header>

      <section className="panel workspace" aria-label="Workspace">
        {children}
      </section>

      <footer className="challenge-foot">
        <div className="row challenge-foot-row">
          {canContinue && (
            <button className="btn btn--primary" onClick={onContinue}>
              {isFinal ? 'Open the exit' : nextLabel} <ArrowRight size={16} />
            </button>
          )}
          {!showHints ? (
            <button className="btn btn--sm" onClick={() => setShowHints(true)}>
              <Lightbulb size={14} /> Hint
            </button>
          ) : (
            <button className="btn btn--sm btn--ghost" onClick={() => setShowHints(false)}>
              Hide hints
            </button>
          )}
          {confirmNew ? (
            <>
              <button
                className="btn btn--sm btn--danger"
                onClick={() => {
                  setConfirmNew(false);
                  onNewInstance();
                }}
              >
                Reset now
              </button>
              <button className="btn btn--sm btn--ghost" onClick={() => setConfirmNew(false)}>
                Cancel
              </button>
            </>
          ) : (
            <button className="btn btn--sm" onClick={() => setConfirmNew(true)}>
              <RotateCcw size={14} /> Reset
            </button>
          )}
          {onSkip && (
            <button className="btn btn--sm btn--ghost" onClick={onSkip}>
              <SkipForward size={14} /> Skip
            </button>
          )}
          {done && !practice && <span className="chip chip--green">Completed</span>}
        </div>
      </footer>

      {showHints &&
        createPortal(
          <div className="challenge-popover" role="dialog" aria-label="Hints">
            <div className="panel stack">
              <div className="row row--between">
                <div className="panel-title" style={{ margin: 0 }}>
                  <Lightbulb size={14} /> Hints ({hintsUsed}/{hints.length})
                </div>
                <button
                  className="btn btn--icon btn--ghost"
                  aria-label="Close hints"
                  onClick={() => setShowHints(false)}
                >
                  <X size={16} />
                </button>
              </div>
              {hints.slice(0, hintsUsed).map((h, i) => (
                <div className="hint" key={i}>
                  <b>Hint {i + 1}</b>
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
          </div>,
          document.body,
        )}

      {overlayOpen &&
        result &&
        createPortal(
          <div
            className="challenge-overlay"
            role="presentation"
            onClick={() => setOverlayOpen(false)}
          >
            <section
              className="panel panel--glow stack challenge-result"
              role="dialog"
              aria-modal="true"
              aria-label="Challenge complete"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="row row--between">
                <div className="panel-title" style={{ margin: 0, color: 'var(--green)' }}>
                  <Check size={16} /> Nice work
                </div>
                <button
                  className="btn btn--icon btn--ghost"
                  aria-label="Close"
                  onClick={() => setOverlayOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
              {!practice && (
                <span className="chip chip--green">
                  {result.first ? `+${result.points} pts` : 'replay'}
                </span>
              )}
              <p style={{ margin: 0 }}>{c.success}</p>
              {c.milestone && (
                <p className="challenge-milestone" style={{ margin: 0 }}>
                  {c.milestone}
                </p>
              )}
              <p className="muted" style={{ margin: 0 }}>
                {c.explanation}
              </p>
              <div className="row" style={{ justifyContent: 'center' }}>
                <button className="btn btn--primary btn--lg" onClick={onContinue} autoFocus>
                  {isFinal ? 'Open the exit' : nextLabel} <ArrowRight size={16} />
                </button>
                <button className="btn btn--ghost" onClick={() => setOverlayOpen(false)}>
                  Keep playing
                </button>
              </div>
            </section>
          </div>,
          document.body,
        )}
    </div>
  );
}
