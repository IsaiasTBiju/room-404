import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Clock, Infinity as InfinityIcon, Play } from 'lucide-react';
import { useGame } from '@/stores/gameStore';
import { ROUTES } from '@/challenges';
import { randomId } from '@/utils/rng';
import { completedCore, nextChallenge, totalScore } from '@/stores/progress';
import { sanitizeNickname } from '@/stores/save';

export default function ModeSelect() {
  const navigate = useNavigate();
  const save = useGame((s) => s.save);
  const startGame = useGame((s) => s.startGame);
  const [nick, setNick] = useState(save?.nickname ?? '');
  const [confirm, setConfirm] = useState<null | 'workshop' | 'full'>(null);

  const start = (mode: 'workshop' | 'full') => {
    if (save && confirm !== mode) {
      setConfirm(mode);
      return;
    }
    const nickname = sanitizeNickname(nick) || 'Player';
    if (mode === 'workshop') {
      startGame({
        nickname,
        mode,
        workshop: { seed: randomId(6), minutes: 45, route: 'standard', bonus: true, extras: true },
      });
    } else startGame({ nickname, mode });
    // Jump straight into the first (or next) challenge — linear play.
    const fresh = useGame.getState().save;
    const next = fresh ? nextChallenge(fresh) : null;
    navigate(next ? `/play/${next.id}` : '/play');
  };

  return (
    <div className="page stack">
      <h1>Choose your mode</h1>
      {save && (
        <div className="panel panel--glow">
          <div className="panel-title">Saved game found</div>
          <p>
            <strong>{save.nickname}</strong> ({save.mode === 'workshop' ? 'Workshop' : 'Full Escape'}):{' '}
            {completedCore(save)}/40 core challenges, {totalScore(save)} points.
            {save.imported && (
              <span className="chip chip--amber" style={{ marginLeft: 8 }}>
                imported / self-reported
              </span>
            )}
          </p>
          <Link
            className="btn btn--primary"
            to={(() => {
              const next = nextChallenge(save);
              return next ? `/play/${next.id}` : '/play';
            })()}
          >
            <Play size={16} /> Continue
          </Link>
        </div>
      )}
      <div className="panel">
        <label htmlFor="nick">Nickname or team name</label>
        <input
          id="nick"
          type="text"
          value={nick}
          maxLength={24}
          placeholder="e.g. Byte Me"
          onChange={(e) => setNick(e.target.value)}
          autoComplete="off"
        />
      </div>
      <div className="grid-3">
        <div className="panel stack">
          <div className="panel-title">
            <Clock size={14} /> Workshop mode
          </div>
          <p className="small muted">
            A curated route of {ROUTES.standard.ids.length} essential challenges covering every topic,
            designed for a 40-45 minute session. Skip ahead if you get stuck.
          </p>
          <button className="btn btn--primary" onClick={() => start('workshop')}>
            Start workshop game
          </button>
          {confirm === 'workshop' && (
            <p className="notice notice--warn small">
              This replaces your saved game. Press again to confirm.
            </p>
          )}
        </div>
        <div className="panel stack">
          <div className="panel-title">
            <InfinityIcon size={14} /> Full Escape
          </div>
          <p className="small muted">
            All 40 core challenges across five acts, plus 10 bonus challenges that unlock as you learn. No
            time limit; progress is saved.
          </p>
          <button className="btn btn--primary" onClick={() => start('full')}>
            Start full escape
          </button>
          {confirm === 'full' && (
            <p className="notice notice--warn small">
              This replaces your saved game. Press again to confirm.
            </p>
          )}
        </div>
        <div className="panel stack">
          <div className="panel-title">
            <BookOpen size={14} /> Practice mode
          </div>
          <p className="small muted">
            Pick any topic or challenge and replay it freely. No timer, no points, nothing to lose.
          </p>
          <Link className="btn" to="/practice">
            Open practice
          </Link>
        </div>
      </div>
      <p className="small muted">
        Taking part in a facilitated workshop? Use the link or QR code your facilitator shared. It sets the
        route and timer for you.
      </p>
    </div>
  );
}
