import { Link } from 'react-router-dom';
import { ArrowRight, Cpu, Network, Presentation, Workflow } from 'lucide-react';
import { useGame } from '@/stores/gameStore';
import { completedCore, nextChallenge, totalScore } from '@/stores/progress';
import { CORE_CHALLENGES } from '@/challenges';

function HeroCircuit() {
  return (
    <svg viewBox="0 0 520 120" className="hero-circuit" aria-hidden="true" focusable="false">
      <g fill="none" stroke="var(--cyan)" strokeWidth="2" strokeDasharray="6 6" opacity="0.8">
        <path className="flow-line" d="M0 30 H120 V60 H200" />
        <path className="flow-line" d="M0 90 H120 V60" />
        <path className="flow-line" d="M290 60 H420 V30 H520" />
        <path className="flow-line" d="M420 60 V90 H520" />
      </g>
      <g stroke="var(--cyan)" strokeWidth="2.5" fill="#0c1426">
        <path d="M200 30 H250 A30 30 0 0 1 250 90 H200 Z" />
      </g>
      <text x="228" y="66" fill="var(--cyan)" fontFamily="var(--font-mono)" fontSize="13" fontWeight="700">
        AND
      </text>
      <circle cx="520" cy="30" r="5" fill="var(--green)" />
      <circle cx="0" cy="30" r="5" fill="var(--amber)" />
    </svg>
  );
}

export function Landing() {
  const save = useGame((s) => s.save);
  const corrupted = useGame((s) => s.corrupted);
  const dismiss = useGame((s) => s.dismissCorruption);
  return (
    <div className="page">
      {corrupted && (
        <div className="notice notice--warn" role="alert" style={{ marginBottom: 16 }}>
          Your saved game could not be read, so a fresh start is needed. The damaged data was set aside rather
          than deleted.{' '}
          <button className="btn btn--sm" onClick={dismiss}>
            OK
          </button>
        </div>
      )}
      <section className="hero">
        <p className="mono chip chip--cyan" style={{ marginBottom: 14 }}>
          SYSTEM FAILURE DETECTED
        </p>
        <h1 className="hero-title">
          ROOM <span>404</span>
          <small>Exit Not Found</small>
        </h1>
        <p className="hero-tag">To escape the machine, you must learn to think like one.</p>
        <p className="muted" style={{ maxWidth: 640 }}>
          A high-school escape room for computer science. Each challenge teaches a concept first, then lets
          you try it — logic gates, binary, pixels, searching, graphs and automata. Fixed puzzles, no
          accounts, no install.
        </p>
        <div className="row" style={{ marginTop: 18 }}>
          {save ? (
            <>
              <Link
                className="btn btn--primary btn--lg"
                to={(() => {
                  const next = nextChallenge(save);
                  return next ? `/play/${next.id}` : '/play';
                })()}
              >
                Continue as {save.nickname} <ArrowRight size={18} />
              </Link>
              <Link className="btn btn--lg" to="/modes">
                New game
              </Link>
            </>
          ) : (
            <Link className="btn btn--primary btn--lg" to="/modes">
              Enter the room <ArrowRight size={18} />
            </Link>
          )}
          <Link className="btn btn--lg btn--ghost" to="/practice">
            Practice mode
          </Link>
        </div>
        {save && (
          <p className="small muted" style={{ marginTop: 10 }}>
            Saved progress: {completedCore(save)}/{CORE_CHALLENGES.length} core challenges, {totalScore(save)}{' '}
            points.
          </p>
        )}
        <HeroCircuit />
      </section>

      <section className="grid-3" style={{ marginTop: 28 }} aria-label="About the game">
        <div className="panel">
          <div className="panel-title">Concept → puzzle</div>
          <p className="small muted">
            Every challenge starts with a short lesson you can project. Then students apply the idea in a fixed
            puzzle that does not change between devices.
          </p>
        </div>
        <div className="panel">
          <div className="panel-title">Classroom ready</div>
          <p className="small muted">
            Workshop mode for ~45 minutes, Full Escape for everything, Practice to demo any topic. Facilitator
            QR codes need no backend.
          </p>
        </div>
        <div className="panel">
          <div className="panel-title">Runs anywhere</div>
          <p className="small muted">
            Everything runs in your browser. No server, no tracking, no sign-in. Your progress stays on your
            device.
          </p>
        </div>
      </section>

      <section style={{ marginTop: 28 }} className="grid-2">
        <div className="panel">
          <div className="panel-title">Labs</div>
          <div className="stack">
            <Link className="btn" to="/sandbox/circuit">
              <Cpu size={16} /> Circuit lab: build logic circuits freely
            </Link>
            <Link className="btn" to="/sandbox/automata">
              <Workflow size={16} /> Automata lab: design DFAs and NFAs
            </Link>
          </div>
        </div>
        <div className="panel">
          <div className="panel-title">Running a workshop?</div>
          <div className="stack">
            <p className="small muted">
              Generate a QR code, a join link and a projector screen. Nothing needs to be installed or hosted.
            </p>
            <Link className="btn" to="/facilitator">
              <Presentation size={16} /> Facilitator dashboard
            </Link>
            <Link className="btn btn--ghost" to="/join">
              <Network size={16} /> I have a workshop link
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
