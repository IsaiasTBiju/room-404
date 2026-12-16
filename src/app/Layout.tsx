import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Award, DoorOpen, Settings as SettingsIcon, Timer, Volume2, VolumeX } from 'lucide-react';
import { useGame } from '@/stores/gameStore';
import { useSettings } from '@/stores/settings';
import { SettingsDialog } from '@/components/game/SettingsDialog';
import { formatClock, useGameClock, useNow } from '@/hooks/useGameClock';
import { getChallenge } from '@/challenges';
import { nextChallenge, overallFraction, totalScore } from '@/stores/progress';

const GAME_PATH = /^\/(play|progress|results)/;

function Hud() {
  const save = useGame((s) => s.save)!;
  const settings = useSettings();
  const now = useNow();
  const current = save.current ? getChallenge(save.current) : null;
  const next = nextChallenge(save);
  const act = current && !current.bonus ? current.act : (next?.act ?? 5);
  const objective = current
    ? current.objective
    : next
      ? `Next: ${next.title}`
      : 'All planned systems restored';
  const pct = Math.round(overallFraction(save) * 100);
  let timer: { label: string; value: string; late?: boolean };
  if (save.mode === 'workshop' && save.workshop) {
    const deadline = (save.workshop.startAt ?? save.createdAt) + save.workshop.minutes * 60_000;
    const left = deadline - now;
    timer = { label: 'Workshop time', value: left >= 0 ? formatClock(left) : 'time up', late: left < 0 };
  } else {
    timer = { label: 'Time played', value: formatClock(save.elapsedMs) };
  }
  return (
    <>
      <div className="hud-item">
        <span className="hud-label">Act</span>
        <span className="hud-value">{act} / 5</span>
      </div>
      <div className="hud-item" style={{ flex: '1 1 220px', minWidth: 0 }}>
        <span className="hud-label">Objective</span>
        <span
          className="hud-value"
          style={{
            fontFamily: 'var(--font-body)',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
          title={objective}
        >
          {objective}
        </span>
      </div>
      <div className="hud-item" aria-label={`Systems restored ${pct} percent`}>
        <span className="hud-label">Restored {pct}%</span>
        <div
          className="progress-bar"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="hud-item">
        <span className="hud-label">
          <Timer size={10} style={{ verticalAlign: '-1px' }} /> {timer.label}
        </span>
        <span className="hud-value" style={timer.late ? { color: 'var(--amber)' } : undefined}>
          {timer.value}
        </span>
      </div>
      <div className="hud-item">
        <span className="hud-label">
          <Award size={10} style={{ verticalAlign: '-1px' }} /> Score
        </span>
        <span className="hud-value">{totalScore(save)}</span>
      </div>
      <button
        className="btn btn--icon btn--ghost"
        aria-label={settings.sound ? 'Turn sound off' : 'Turn sound on'}
        onClick={() => settings.set({ sound: !settings.sound })}
      >
        {settings.sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
      </button>
    </>
  );
}

export function Layout() {
  const loc = useLocation();
  const save = useGame((s) => s.save);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const motion = useSettings((s) => s.motion);
  const largeText = useSettings((s) => s.largeText);
  const inGame = !!save && GAME_PATH.test(loc.pathname);
  const projector = loc.pathname.startsWith('/projector');

  useGameClock(inGame);
  useEffect(() => {
    document.documentElement.dataset.motion = motion;
    document.documentElement.dataset.largeText = String(largeText);
  }, [motion, largeText]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      {!projector && (
        <header className="topbar">
          <div className="topbar-inner">
            <Link to="/" className="brand" aria-label="ROOM 404 home">
              ROOM <span>404</span>
            </Link>
            {inGame ? (
              <Hud />
            ) : (
              <nav className="row" aria-label="Main">
                <NavLink className="btn btn--ghost btn--sm" to="/modes">
                  Play
                </NavLink>
                <NavLink className="btn btn--ghost btn--sm" to="/practice">
                  Practice
                </NavLink>
                <NavLink className="btn btn--ghost btn--sm" to="/sandbox/circuit">
                  Circuit lab
                </NavLink>
                <NavLink className="btn btn--ghost btn--sm" to="/sandbox/automata">
                  Automata lab
                </NavLink>
                <NavLink className="btn btn--ghost btn--sm" to="/facilitator">
                  Facilitator
                </NavLink>
              </nav>
            )}
            <span className="spacer" />
            {inGame && (
              <Link className="btn btn--sm" to="/play">
                <DoorOpen size={16} /> Room
              </Link>
            )}
            <button
              className="btn btn--icon btn--ghost"
              aria-label="Settings"
              onClick={() => setSettingsOpen(true)}
            >
              <SettingsIcon size={18} />
            </button>
          </div>
        </header>
      )}
      <main id="main" tabIndex={-1} style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Outlet />
      </main>
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
