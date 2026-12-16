import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Award, Check, ChevronRight, DoorOpen, KeyRound, Lock, SkipForward, Star } from 'lucide-react';
import { useGame } from '@/stores/gameStore';
import { ALL_CHALLENGES, FINAL_CHALLENGE_ID } from '@/challenges';
import { RoomScene, SYSTEM_LABEL } from '@/components/room/RoomScene';
import { Dialog } from '@/components/ui/Dialog';
import {
  achievements,
  availability,
  completedBonus,
  completedCore,
  escapeStatus,
  exitOpen,
  isDone,
  isSkipped,
  nextChallenge,
  overallFraction,
  recoveredClues,
  routeIds,
  systemProgress,
} from '@/stores/progress';
import type { SystemId } from '@/types/challenge';
import { TOPIC_LABEL } from '@/types/challenge';

export default function Play() {
  const save = useGame((s) => s.save);
  const corrupted = useGame((s) => s.corrupted);
  const dismiss = useGame((s) => s.dismissCorruption);
  const markIntroSeen = useGame((s) => s.markIntroSeen);
  const [selected, setSelected] = useState<SystemId | null>(null);

  const derived = useMemo(() => {
    if (!save) return null;
    const progress = systemProgress(save);
    const next = nextChallenge(save);
    const route = new Set(routeIds(save));
    const locked: Partial<Record<SystemId, boolean>> = {};
    for (const id of Object.keys(progress) as SystemId[]) {
      const list = ALL_CHALLENGES.filter((c) => c.system === id && !c.bonus && route.has(c.id));
      locked[id] = list.length > 0 && !list.some((c) => availability(save, c).available);
    }
    return { progress, next, locked, overall: overallFraction(save), open: exitOpen(save) };
  }, [save]);

  if (!save || !derived) return <Navigate to="/modes" replace />;
  const { progress, next, locked, overall, open } = derived;
  const route = new Set(routeIds(save));

  const list = selected
    ? ALL_CHALLENGES.filter((c) => c.system === selected).filter((c) => {
        if (c.bonus) return save.mode === 'full' || !!save.workshop?.bonus;
        if (save.mode === 'workshop' && !route.has(c.id) && save.workshop?.extras === false) return false;
        return true;
      })
    : [];

  const clues = recoveredClues(save);
  const badges = achievements(save);
  const status = escapeStatus(save);

  return (
    <div className="page stack">
      {corrupted && (
        <div className="notice notice--warn" role="alert">
          Your previous saved game could not be read, so it was kept aside and not deleted. Starting fresh.{' '}
          <button className="btn btn--sm" onClick={dismiss}>
            Dismiss
          </button>
        </div>
      )}
      {save.imported && (
        <div className="notice notice--info">
          This game was imported from a file, so its scores are self-reported.
        </div>
      )}

      <Dialog open={!save.introSeen} onClose={markIntroSeen} title="Welcome to ROOM 404">
        <div className="stack">
          <p>
            You wake up in a computer room that has crashed. The lights are out, the door is sealed, and the
            screen reads <span className="mono">Error 404: Exit not found</span>.
          </p>
          <p>
            Work through the challenges in order. Each one teaches a computing idea — logic gates, binary,
            pixels, searching, graphs and state machines. Hints are available; nothing is graded.
          </p>
          <button
            className="btn btn--primary"
            onClick={() => {
              markIntroSeen();
            }}
            autoFocus
          >
            Got it
          </button>
        </div>
      </Dialog>

      {next && (
        <div className="panel panel--glow row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div>
            <div className="panel-title">Up next</div>
            <p style={{ margin: 0 }}>
              Challenge {String(next.number).padStart(2, '0')}: <strong>{next.title}</strong>
            </p>
            <p className="small muted" style={{ margin: 0 }}>
              {TOPIC_LABEL[next.topic]} · fixed puzzle · same every time
            </p>
          </div>
          <Link className="btn btn--primary btn--lg" to={`/play/${next.id}`}>
            Continue <ChevronRight size={18} />
          </Link>
        </div>
      )}

      <div className="grid-main">
        <div className="stack">
          <div className="panel panel--flush">
            <RoomScene
              progress={progress}
              locked={locked}
              overall={overall}
              exitOpen={open}
              selected={selected}
              onSelect={(id) => setSelected((cur) => (cur === id ? null : id))}
              highlight={next?.system ?? null}
            />
          </div>

          {open && (
            <div className="panel panel--glow row" style={{ justifyContent: 'space-between' }}>
              <div>
                <div className="panel-title">The exit is open</div>
                <p className="small muted" style={{ margin: 0 }}>
                  {status === 'full'
                    ? 'You restored all 40 core systems.'
                    : 'You restored the systems on your route.'}
                </p>
              </div>
              <Link className="btn btn--primary" to="/play/escape">
                <DoorOpen size={16} /> Walk out
              </Link>
            </div>
          )}

          {selected ? (
            <section className="panel stack" aria-label={SYSTEM_LABEL[selected]}>
              <div className="panel-title">
                {SYSTEM_LABEL[selected]} ({progress[selected].done}/{progress[selected].total} restored)
              </div>
              {list.length === 0 && <p className="muted small">Nothing here to repair.</p>}
              <ul className="challenge-list">
                {list.map((c) => {
                  const done = isDone(save, c.id);
                  const av = availability(save, c);
                  const skipped = isSkipped(save, c.id);
                  const inRoute = route.has(c.id);
                  const isNext = next?.id === c.id;
                  const row = (
                    <>
                      <span className="cl-num mono">{c.number.toString().padStart(2, '0')}</span>
                      <span className="cl-main">
                        <strong>{c.title}</strong>
                        <span className="small muted">
                          {TOPIC_LABEL[c.topic]} · {'★'.repeat(c.difficulty)}
                          {c.bonus ? ' · bonus' : save.mode === 'workshop' && !inRoute ? ' · optional' : ''}
                        </span>
                        {!av.available && !done && <span className="small muted">{av.reason}</span>}
                      </span>
                      <span className="cl-state">
                        {done ? (
                          <Check size={18} aria-label="completed" />
                        ) : skipped ? (
                          <SkipForward size={18} aria-label="skipped" />
                        ) : !av.available ? (
                          <Lock size={18} aria-label="locked" />
                        ) : isNext ? (
                          <span className="chip chip--cyan">next</span>
                        ) : (
                          <ChevronRight size={18} />
                        )}
                      </span>
                    </>
                  );
                  return (
                    <li key={c.id}>
                      {av.available || done ? (
                        <Link className={`cl-row${done ? ' cl-row--done' : ''}`} to={`/play/${c.id}`}>
                          {row}
                        </Link>
                      ) : (
                        <div className="cl-row cl-row--locked" aria-disabled="true">
                          {row}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : (
            <section className="panel stack">
              <div className="panel-title">Current objective</div>
              {next ? (
                <>
                  <p style={{ margin: 0 }}>
                    <strong>{next.title}</strong>: {next.objective}
                  </p>
                  <div className="row">
                    <Link className="btn btn--primary" to={`/play/${next.id}`}>
                      {save.current === next.id || save.hints[next.id] || save.drafts[next.id]
                        ? 'Continue'
                        : 'Start'}{' '}
                      challenge
                    </Link>
                    <span className="small muted">Or click any glowing object in the room.</span>
                  </div>
                </>
              ) : (
                <p style={{ margin: 0 }}>
                  {open
                    ? 'Every system on your route is restored.'
                    : isDone(save, FINAL_CHALLENGE_ID)
                      ? 'All done.'
                      : 'Nothing is available right now. Check skipped challenges in the room.'}
                </p>
              )}
            </section>
          )}
        </div>

        <aside className="stack" aria-label="Progress and inventory">
          <div className="panel stack">
            <div className="panel-title">Status</div>
            <dl className="stat-list">
              <div>
                <dt>Core challenges</dt>
                <dd>{completedCore(save)} / 40</dd>
              </div>
              <div>
                <dt>Bonus</dt>
                <dd>{completedBonus(save)} / 10</dd>
              </div>
              <div>
                <dt>Route progress</dt>
                <dd>{Math.round(overall * 100)}%</dd>
              </div>
            </dl>
            <Link className="btn btn--sm" to="/progress">
              <Star size={14} /> Full progress and results
            </Link>
          </div>

          <div className="panel stack">
            <div className="panel-title">
              <KeyRound size={14} /> Clues ({clues.length})
            </div>
            {clues.length === 0 ? (
              <p className="small muted" style={{ margin: 0 }}>
                Restore systems to recover fragments of what happened.
              </p>
            ) : (
              <ul className="clue-list">
                {clues.map((c) => (
                  <li key={c.id}>
                    <strong>{c.title}</strong>
                    <span className="small muted">{c.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="panel stack">
            <div className="panel-title">
              <Award size={14} /> Achievements
            </div>
            <ul className="badge-list">
              {badges.map((b) => (
                <li key={b.id} className={b.earned ? 'badge badge--on' : 'badge'} title={b.description}>
                  {b.earned ? <Check size={12} /> : <Lock size={12} />} {b.title}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
