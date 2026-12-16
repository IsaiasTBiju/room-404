import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useGame } from '@/stores/gameStore';
import { parseWorkshopQuery } from '@/services/workshopUrl';
import { ROUTES } from '@/challenges';
import { nextChallenge } from '@/stores/progress';
import { sanitizeNickname } from '@/stores/save';

export default function Join() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const cfg = useMemo(() => parseWorkshopQuery(params), [params]);
  const save = useGame((s) => s.save);
  const startGame = useGame((s) => s.startGame);
  const [nick, setNick] = useState('');
  const [code, setCode] = useState('');
  const sameWorkshop = !!(save && cfg && save.workshop?.seed === cfg.seed);

  if (!cfg) {
    return (
      <div className="page stack" style={{ maxWidth: 640 }}>
        <h1>Join a workshop</h1>
        <p className="muted">
          Scan the QR code on the projector, or open the link your facilitator shared. You can also paste the
          join link here.
        </p>
        <label htmlFor="code">Join link</label>
        <input
          id="code"
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="https://…#/join?s=…"
        />
        <button
          className="btn btn--primary"
          onClick={() => {
            const hash = code.includes('#') ? code.split('#')[1]! : '';
            const q = hash.includes('?') ? hash.split('?')[1]! : '';
            if (q) navigate(`/join?${q}`);
          }}
        >
          Open link
        </button>
        <p className="small muted">
          No workshop link? <Link to="/modes">Play on your own instead.</Link>
        </p>
      </div>
    );
  }

  const route = ROUTES[cfg.route];
  const join = () => {
    startGame({ nickname: sanitizeNickname(nick) || 'Player', mode: 'workshop', workshop: cfg });
    const fresh = useGame.getState().save;
    const next = fresh ? nextChallenge(fresh) : null;
    navigate(next ? `/play/${next.id}` : '/play');
  };

  return (
    <div className="page stack" style={{ maxWidth: 680 }}>
      <h1>Join the workshop</h1>
      <div className="panel">
        <div className="panel-title">Workshop settings</div>
        <ul className="small muted" style={{ margin: 0, paddingLeft: 18 }}>
          <li>
            Route: <strong>{route.label}</strong> ({route.ids.length} challenges)
          </li>
          <li>Session length: {cfg.minutes} minutes</li>
          <li>Bonus challenges: {cfg.bonus ? 'available' : 'off'}</li>
          {cfg.startAt && <li>Shared start time: {new Date(cfg.startAt).toLocaleTimeString()}</li>}
        </ul>
        <p className="small muted" style={{ marginTop: 10 }}>
          Your game runs entirely on this device. Puzzles are unique to you, and your timer is not live-synced
          with other devices.
        </p>
      </div>
      {sameWorkshop && save ? (
        <div className="panel panel--glow stack">
          <p>
            You already joined this workshop as <strong>{save.nickname}</strong>.
          </p>
          <Link className="btn btn--primary" to="/play">
            Continue
          </Link>
        </div>
      ) : (
        <div className="panel stack">
          <label htmlFor="nick">Your nickname or team name</label>
          <input
            id="nick"
            type="text"
            value={nick}
            maxLength={24}
            onChange={(e) => setNick(e.target.value)}
            placeholder="e.g. Team Binary"
            autoComplete="off"
          />
          {save && (
            <p className="notice notice--warn small">Joining replaces the game saved on this device.</p>
          )}
          <button className="btn btn--primary btn--lg" onClick={join} disabled={nick.trim().length === 0}>
            Join and enter the room
          </button>
        </div>
      )}
    </div>
  );
}
