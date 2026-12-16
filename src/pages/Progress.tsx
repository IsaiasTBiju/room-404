import { Link, Navigate } from 'react-router-dom';
import { Check, Lock, SkipForward } from 'lucide-react';
import { useGame } from '@/stores/gameStore';
import { ALL_CHALLENGES, CORE_CHALLENGES } from '@/challenges';
import { TOPIC_LABEL, type Topic } from '@/types/challenge';
import {
  achievements,
  availability,
  completedBonus,
  completedCore,
  isDone,
  isSkipped,
  totalScore,
} from '@/stores/progress';

export default function Progress() {
  const save = useGame((s) => s.save);
  if (!save) return <Navigate to="/modes" replace />;
  const topics = Object.keys(TOPIC_LABEL) as Topic[];
  const badges = achievements(save);

  return (
    <div className="page stack">
      <div className="row row--between">
        <h1 style={{ margin: 0 }}>Progress</h1>
        <div className="row">
          <Link className="btn" to="/play">
            Back to the room
          </Link>
          <Link className="btn btn--primary" to="/results">
            Results and export
          </Link>
        </div>
      </div>

      <div className="grid-3">
        <div className="panel">
          <div className="panel-title">Score</div>
          <div className="mono" style={{ fontSize: '2rem', fontWeight: 700 }}>
            {totalScore(save)}
          </div>
          <p className="small muted" style={{ margin: 0 }}>
            Local and self-reported.
          </p>
        </div>
        <div className="panel">
          <div className="panel-title">Core</div>
          <div className="mono" style={{ fontSize: '2rem', fontWeight: 700 }}>
            {completedCore(save)} / {CORE_CHALLENGES.length}
          </div>
        </div>
        <div className="panel">
          <div className="panel-title">Bonus</div>
          <div className="mono" style={{ fontSize: '2rem', fontWeight: 700 }}>
            {completedBonus(save)} / {ALL_CHALLENGES.length - CORE_CHALLENGES.length}
          </div>
        </div>
      </div>

      <section className="panel stack" aria-label="By topic">
        <div className="panel-title">By topic</div>
        {topics.map((t) => {
          const all = ALL_CHALLENGES.filter((c) => c.topic === t);
          const done = all.filter((c) => isDone(save, c.id)).length;
          const pct = Math.round((done / all.length) * 100);
          return (
            <div key={t} className="row" style={{ flexWrap: 'nowrap' }}>
              <span style={{ width: 150, flexShrink: 0 }}>{TOPIC_LABEL[t]}</span>
              <div
                className="progress-bar"
                style={{ flex: 1 }}
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={TOPIC_LABEL[t]}
              >
                <div style={{ width: `${pct}%` }} />
              </div>
              <span className="mono small" style={{ width: 56, textAlign: 'right' }}>
                {done}/{all.length}
              </span>
            </div>
          );
        })}
      </section>

      {[1, 2, 3, 4, 5].map((act) => (
        <section key={act} className="panel stack" aria-label={`Act ${act}`}>
          <div className="panel-title">Act {act}</div>
          <ul
            className="challenge-list"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}
          >
            {CORE_CHALLENGES.filter((c) => c.act === act).map((c) => {
              const done = isDone(save, c.id);
              const av = availability(save, c);
              const inner = (
                <>
                  <span className="cl-num mono">{String(c.number).padStart(2, '0')}</span>
                  <span className="cl-main">
                    <strong>{c.title}</strong>
                    <span className="small muted">
                      {TOPIC_LABEL[c.topic]}
                      {done ? ` · ${save.completed[c.id]!.points} pts` : ''}
                    </span>
                  </span>
                  <span className="cl-state">
                    {done ? (
                      <Check size={18} aria-label="completed" />
                    ) : isSkipped(save, c.id) ? (
                      <SkipForward size={18} aria-label="skipped" />
                    ) : !av.available ? (
                      <Lock size={18} aria-label="locked" />
                    ) : null}
                  </span>
                </>
              );
              return (
                <li key={c.id}>
                  {av.available || done ? (
                    <Link className={`cl-row${done ? ' cl-row--done' : ''}`} to={`/play/${c.id}`}>
                      {inner}
                    </Link>
                  ) : (
                    <div className="cl-row cl-row--locked">{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <section className="panel stack" aria-label="Bonus challenges">
        <div className="panel-title">Bonus challenges</div>
        <ul
          className="challenge-list"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}
        >
          {ALL_CHALLENGES.filter((c) => c.bonus).map((c) => {
            const done = isDone(save, c.id);
            const av = availability(save, c);
            const inner = (
              <>
                <span className="cl-num mono">{String(c.number).padStart(2, '0')}</span>
                <span className="cl-main">
                  <strong>{c.title}</strong>
                  <span className="small muted">{TOPIC_LABEL[c.topic]}</span>
                  {!av.available && !done && <span className="small muted">{av.reason}</span>}
                </span>
                <span className="cl-state">
                  {done ? (
                    <Check size={18} aria-label="completed" />
                  ) : !av.available ? (
                    <Lock size={18} aria-label="locked" />
                  ) : null}
                </span>
              </>
            );
            return (
              <li key={c.id}>
                {av.available || done ? (
                  <Link className={`cl-row${done ? ' cl-row--done' : ''}`} to={`/play/${c.id}`}>
                    {inner}
                  </Link>
                ) : (
                  <div className="cl-row cl-row--locked">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="panel stack" aria-label="Achievements">
        <div className="panel-title">Achievements</div>
        <ul className="badge-list">
          {badges.map((b) => (
            <li key={b.id} className={b.earned ? 'badge badge--on' : 'badge'}>
              {b.earned ? <Check size={12} /> : <Lock size={12} />} {b.title}:{' '}
              <span className="muted">{b.description}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
