import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Settings as SettingsIcon } from 'lucide-react';
import { useGame } from '@/stores/gameStore';
import { useSettings } from '@/stores/settings';
import { SettingsDialog } from '@/components/game/SettingsDialog';
import { useGameClock } from '@/hooks/useGameClock';
import { overallFraction, totalScore } from '@/stores/progress';

const GAME_PATH = /^\/(play|progress|results)/;

export function Layout() {
  const loc = useLocation();
  const save = useGame((s) => s.save);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const motion = useSettings((s) => s.motion);
  const largeText = useSettings((s) => s.largeText);
  const inGame = !!save && GAME_PATH.test(loc.pathname);
  const projector = loc.pathname.startsWith('/projector');
  const minimal =
    loc.pathname === '/' ||
    loc.pathname.startsWith('/play/intro') ||
    projector;

  useGameClock(inGame);
  useEffect(() => {
    document.documentElement.dataset.motion = motion;
    document.documentElement.dataset.largeText = String(largeText);
  }, [motion, largeText]);
  useEffect(() => {
    // Only on route changes — never fight the user while they scroll a page.
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  const pct = save ? Math.round(overallFraction(save) * 100) : 0;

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
            {inGame && save && !minimal && (
              <div className="hud-simple">
                <span>{pct}% done</span>
                <span className="dot">·</span>
                <span>{totalScore(save)} pts</span>
              </div>
            )}
            <span className="spacer" />
            {!minimal && (
              <Link className="btn btn--sm btn--ghost" to="/practice">
                Practice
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
