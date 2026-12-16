import { useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useGame } from '@/stores/gameStore';
import { escapeStatus, exitOpen, totalScore, completedCore, completedBonus } from '@/stores/progress';
import { TOPIC_LABEL, type Topic } from '@/types/challenge';
import { sfx } from '@/services/audio';

const LEARNED: Record<Topic, string> = {
  logic:
    'Logic gates combine true and false signals. Any digital system, from a doorbell to a processor, is built from them.',
  binary:
    'Computers store everything as bits. The same pattern of bits means different things depending on how it is interpreted.',
  pixels:
    'Images are grids of numbers. Changing how many bits describe each pixel changes how much detail a picture can hold.',
  search: 'Halving the possibilities with every guess finds an item among millions in only a few steps.',
  graphs:
    'Networks of nodes and links model roads, the internet and friendships. Algorithms find routes through them.',
  automata:
    'A finite automaton remembers only its current state, yet it can recognise surprisingly rich patterns in text.',
};

export default function Escape() {
  const save = useGame((s) => s.save);
  const markEscapeViewed = useGame((s) => s.markEscapeViewed);
  const open = !!save && exitOpen(save);
  useEffect(() => {
    if (open) {
      sfx.restore();
      markEscapeViewed();
    }
  }, [open, markEscapeViewed]);

  if (!save || !open) return <Navigate to="/play" replace />;
  const status = escapeStatus(save);
  const topics = Object.keys(TOPIC_LABEL) as Topic[];

  return (
    <div className="page stack">
      <div className="escape-stage">
        <div className="escape-glow" aria-hidden="true" />
        <div className="stack" style={{ position: 'relative', alignItems: 'center' }}>
          <p className="chip chip--green mono">ERROR 404 RESOLVED</p>
          <h1 className="escape-title">
            You found the <span>exit</span>
          </h1>
          <p className="fade-in" style={{ maxWidth: 560, animationDelay: '0.8s' }}>
            The door slides open and the screens settle on a single line: <span className="mono">200 OK</span>
            . {save.nickname}, you restored the machine by thinking like one.
          </p>
          <p className="chip fade-in" style={{ animationDelay: '1.2s' }}>
            {status === 'full'
              ? 'Full escape: all 40 core systems restored'
              : 'Escaped via the workshop route'}{' '}
            · {totalScore(save)} points · {completedCore(save)} core
            {completedBonus(save) ? ` · ${completedBonus(save)} bonus` : ''}
          </p>
        </div>
      </div>

      <section className="panel stack">
        <div className="panel-title">What you just used</div>
        <div className="grid-3">
          {topics.map((t) => (
            <div key={t} className="stack" style={{ gap: 4 }}>
              <h3 style={{ margin: 0 }}>{TOPIC_LABEL[t]}</h3>
              <p className="small muted" style={{ margin: 0 }}>
                {LEARNED[t]}
              </p>
            </div>
          ))}
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          All of these ideas connect: automata, logic and binary describe how hardware works, searching and
          graphs describe how software finds answers, and pixels show how both turn into something you can
          see.
        </p>
      </section>

      <div className="row">
        <Link className="btn btn--primary" to="/results">
          View results
        </Link>
        <Link className="btn" to="/play">
          Back to the room{status === 'partial' ? '' : ' (bonus challenges)'}
        </Link>
        <Link className="btn btn--ghost" to="/practice">
          Practice mode
        </Link>
      </div>
    </div>
  );
}
