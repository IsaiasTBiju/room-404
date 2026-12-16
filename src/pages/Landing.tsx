import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useGame } from '@/stores/gameStore';
import { continuePath, completedInRoute, routeIds, totalScore } from '@/stores/progress';
import { sanitizeNickname } from '@/stores/save';
import { randomId } from '@/utils/rng';

export function Landing() {
  const save = useGame((s) => s.save);
  const corrupted = useGame((s) => s.corrupted);
  const dismiss = useGame((s) => s.dismissCorruption);
  const startGame = useGame((s) => s.startGame);
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);

  const play = () => {
    if (save && !confirm) {
      setConfirm(true);
      return;
    }
    // Solo play uses the curated workshop route: one short coherent escape mission.
    startGame({
      nickname: sanitizeNickname(save?.nickname ?? '') || 'Player',
      mode: 'workshop',
      workshop: {
        seed: randomId(6),
        minutes: 40,
        route: 'standard',
        bonus: false,
        extras: false,
      },
    });
    const fresh = useGame.getState().save;
    navigate(fresh ? continuePath(fresh) : '/play/intro/1');
  };

  return (
    <div className="page page--narrow landing">
      {corrupted && (
        <div className="notice notice--warn" role="alert">
          Your previous save could not be read, so a fresh start is ready.{' '}
          <button className="btn btn--sm" onClick={dismiss}>
            OK
          </button>
        </div>
      )}

      <p className="eyebrow">Computer science escape room</p>
      <h1 className="landing-title">
        ROOM <span>404</span>
      </h1>
      <p className="landing-sub">Exit Not Found</p>

      <p className="prose-lead">
        You wake inside a crashed computer. Restore power, chase memory fragments that spell a secret phrase,
        unlock the exit — short repairs, one continuous mission.
      </p>

      <div className="landing-actions">
        {save && !confirm ? (
          <>
            <Link className="btn btn--primary btn--lg" to={continuePath(save)}>
              Continue <ArrowRight size={18} />
            </Link>
            <button className="btn btn--lg" onClick={() => setConfirm(true)}>
              New game
            </button>
          </>
        ) : (
          <button className="btn btn--primary btn--lg" onClick={play} autoFocus>
            Play the game <ArrowRight size={18} />
          </button>
        )}
        {confirm && save && (
          <p className="notice notice--warn small">This replaces your saved progress. Press Play again to confirm.</p>
        )}
      </div>

      {save && !confirm && (
        <p className="small muted">
          {save.nickname}: {completedInRoute(save)}/{routeIds(save).length} challenges · {totalScore(save)}{' '}
          points
        </p>
      )}

      <p className="landing-foot small muted">
        <Link to="/facilitator">Facilitator tools</Link>
        {' · '}
        <Link to="/practice">Practice a challenge</Link>
      </p>
    </div>
  );
}
