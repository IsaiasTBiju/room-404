import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { Pause, Play, SkipForward } from 'lucide-react';
import { ROUTES } from '@/challenges';
import { joinUrl, parseWorkshopQuery } from '@/services/workshopUrl';
import { useNow } from '@/hooks/useGameClock';

const MILESTONES = [
  {
    title: 'Opening',
    body: 'You are trapped in ROOM 404. Restore power, information and authentication to unlock the exit.',
  },
  {
    title: 'Logic & binary',
    body: 'Switches and gates rebuild the power system. Bits store numbers the machine understands.',
  },
  {
    title: 'Pixels & search',
    body: 'Broken displays are grids of 0s and 1s. Missing files are found by repeatedly halving the search space.',
  },
  {
    title: 'Networks',
    body: 'Messages travel along routes. Sometimes the cheapest path is not the one with the fewest hops.',
  },
  {
    title: 'Automata',
    body: 'Authentication is a state machine. Deterministic machines take one path; nondeterministic ones explore several.',
  },
  {
    title: 'Engineering',
    body: 'Build circuits and machines yourself. Equivalent designs all count — there is no single correct drawing.',
  },
  {
    title: 'Closing',
    body: 'You practised Boolean algebra, binary representation, searching, graph routing and formal languages.',
  },
] as const;

function formatMs(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export default function Projector() {
  const [params] = useSearchParams();
  const cfg = useMemo(() => parseWorkshopQuery(params), [params]);
  const now = useNow(250);
  const totalMs = (cfg?.minutes ?? 45) * 60_000;
  const [deadline, setDeadline] = useState(() => (cfg?.startAt ?? Date.now()) + totalMs);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [milestone, setMilestone] = useState(0);
  const [qr, setQr] = useState('');

  const join = useMemo(() => (cfg ? joinUrl(cfg) : ''), [cfg]);
  const route = cfg ? ROUTES[cfg.route] : null;
  const remaining =
    pausedAt !== null ? Math.max(0, deadline - pausedAt) : Math.max(0, deadline - now);
  const paused = pausedAt !== null;

  useEffect(() => {
    if (!join) return;
    let cancelled = false;
    QRCode.toDataURL(join, {
      width: 360,
      margin: 1,
      color: { dark: '#080d1a', light: '#e6ecfb' },
      errorCorrectionLevel: 'M',
    }).then((url) => {
      if (!cancelled) setQr(url);
    });
    return () => {
      cancelled = true;
    };
  }, [join]);

  if (!cfg || !route) {
    return (
      <div className="page center stack" style={{ alignItems: 'center' }}>
        <h1>Projector</h1>
        <p className="muted">Open this view from the Facilitator dashboard so workshop settings are included.</p>
        <Link className="btn btn--primary" to="/facilitator">
          Facilitator dashboard
        </Link>
      </div>
    );
  }

  const theme = MILESTONES[milestone]!;
  const progress = 1 - remaining / totalMs;

  return (
    <div className="projector">
      <header className="projector-top">
        <div>
          <p className="chip chip--cyan mono">ROOM 404 · EXIT NOT FOUND</p>
          <h1 className="projector-title">To escape the machine, learn to think like one.</h1>
        </div>
        <div className="projector-timer" aria-live="polite">
          <span className="hud-label">{paused ? 'Paused' : remaining === 0 ? 'Time up' : 'Remaining'}</span>
          <span className={`projector-clock mono${remaining === 0 ? ' projector-clock--late' : ''}`}>
            {formatMs(remaining)}
          </span>
          <div className="projector-bar" aria-hidden="true">
            <div style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }} />
          </div>
        </div>
      </header>

      <div className="projector-grid">
        <section className="projector-card stack">
          <div className="panel-title">Join the workshop</div>
          {qr ? (
            <img className="projector-qr" src={qr} alt="QR code to join" width={280} height={280} />
          ) : (
            <p className="mono muted">generating QR…</p>
          )}
          <p className="mono projector-url">{join}</p>
          <ul className="small muted" style={{ margin: 0, paddingLeft: 18 }}>
            <li>{route.label}</li>
            <li>{cfg.minutes} minute session</li>
            <li>Bonus challenges {cfg.bonus ? 'on' : 'off'}</li>
            <li>Seed {cfg.seed}</li>
          </ul>
        </section>

        <section className="projector-card stack projector-card--theme">
          <div className="panel-title">Now on screen</div>
          <h2>{theme.title}</h2>
          <p style={{ fontSize: '1.25rem', maxWidth: 520 }}>{theme.body}</p>
          <p className="small muted" style={{ marginTop: 'auto' }}>
            Scan the code, enter a nickname, and restore the room. Your device keeps its own progress — scores
            are not synced live.
          </p>
        </section>
      </div>

      <footer className="projector-controls">
        <button
          className="btn"
          onClick={() => {
            if (paused) {
              const frozen = deadline - pausedAt!;
              setDeadline(Date.now() + frozen);
              setPausedAt(null);
            } else {
              setPausedAt(Date.now());
            }
          }}
        >
          {paused ? <Play size={16} /> : <Pause size={16} />} {paused ? 'Resume' : 'Pause'}
        </button>
        <button
          className="btn"
          onClick={() => setMilestone((m) => Math.min(MILESTONES.length - 1, m + 1))}
          disabled={milestone >= MILESTONES.length - 1}
        >
          <SkipForward size={16} /> Next theme
        </button>
        <button
          className="btn btn--ghost"
          onClick={() => setMilestone((m) => Math.max(0, m - 1))}
          disabled={milestone === 0}
        >
          Previous theme
        </button>
        <span className="mono muted small">
          Theme {milestone + 1}/{MILESTONES.length}
        </span>
        <Link className="btn btn--ghost" to="/facilitator">
          Back to facilitator
        </Link>
      </footer>
    </div>
  );
}
