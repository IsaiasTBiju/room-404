import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useGame } from '@/stores/gameStore';
import { continuePath } from '@/stores/progress';

/** Mode picker is retired — Play starts from the landing page. Keep /modes as a redirect. */
export default function ModeSelect() {
  const save = useGame((s) => s.save);
  const navigate = useNavigate();

  if (save) return <Navigate to={continuePath(save)} replace />;

  return (
    <div className="page page--narrow stack">
      <h1>Ready to play?</h1>
      <p className="prose-lead">Start from the home page to begin the escape room.</p>
      <button className="btn btn--primary btn--lg" onClick={() => navigate('/')}>
        Go to start
      </button>
      <p className="small muted">
        Or <Link to="/practice">practice a single challenge</Link>.
      </p>
    </div>
  );
}
