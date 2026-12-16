import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ACT_INTROS } from '@/content/actIntros';
import { coreOfAct } from '@/challenges';
import { useGame } from '@/stores/gameStore';
import { nextChallenge } from '@/stores/progress';

/** Walks through act concepts one card at a time, then opens the first challenge. */
export default function ActIntro() {
  const { actId = '1' } = useParams();
  const act = Number(actId) as 1 | 2 | 3 | 4 | 5;
  const intro = ACT_INTROS[act];
  const save = useGame((s) => s.save);
  const markActIntro = useGame((s) => s.markActIntro);
  const navigate = useNavigate();
  const [i, setI] = useState(0);

  const firstChallenge = useMemo(() => {
    if (!save) return null;
    return coreOfAct(act).find((c) => !(c.id in save.completed)) ?? nextChallenge(save);
  }, [save, act]);

  if (!intro) return <Navigate to="/play" replace />;
  if (!save) return <Navigate to="/" replace />;

  const card = intro.concepts[i]!;
  const last = i >= intro.concepts.length - 1;

  const goToChallenges = (startFirst: boolean) => {
    markActIntro(act);
    if (!startFirst) {
      navigate('/play');
      return;
    }
    const target = firstChallenge?.id ?? nextChallenge(save)?.id;
    navigate(target ? `/play/${target}` : '/play');
  };

  return (
    <div className="page page--narrow stack" style={{ maxWidth: 640, paddingTop: 24 }}>
      <p className="eyebrow">
        Act {act} of 5 · Idea {i + 1} of {intro.concepts.length}
      </p>
      <h1 style={{ fontSize: 'clamp(1.6rem, 4vw, 2.2rem)', margin: 0 }}>{intro.title}</h1>
      {i === 0 && <p className="prose-lead">{intro.blurb}</p>}

      <div className="concept-card" style={{ textAlign: 'left' }}>
        <h2 style={{ fontSize: 'clamp(1.35rem, 3vw, 1.75rem)' }}>{card.title}</h2>
        <p style={{ fontSize: '1.1rem', lineHeight: 1.5 }}>{card.body}</p>
        {card.example && (
          <p className="concept-example">
            <strong>Example:</strong> {card.example}
          </p>
        )}
      </div>

      <div className="concept-dots" aria-hidden="true" style={{ justifyContent: 'center' }}>
        {intro.concepts.map((_, idx) => (
          <span key={idx} className={idx === i ? 'is-on' : idx < i ? 'is-done' : ''} />
        ))}
      </div>

      <div className="row" style={{ justifyContent: 'center' }}>
        {i > 0 && (
          <button className="btn" onClick={() => setI(i - 1)}>
            Back
          </button>
        )}
        {!last ? (
          <button className="btn btn--primary btn--lg" onClick={() => setI(i + 1)} autoFocus>
            Next idea <ArrowRight size={18} />
          </button>
        ) : (
          <button className="btn btn--primary btn--lg" onClick={() => goToChallenges(true)} autoFocus>
            Start challenges <ArrowRight size={18} />
          </button>
        )}
      </div>
      <p className="small muted">
        <button type="button" className="linkish" onClick={() => goToChallenges(false)}>
          Skip concepts — go to challenges
        </button>
      </p>
    </div>
  );
}
