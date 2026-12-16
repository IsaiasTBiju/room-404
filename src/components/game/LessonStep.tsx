import { ArrowRight, Presentation } from 'lucide-react';
import type { Challenge } from '@/types/challenge';
import { TOPIC_LABEL } from '@/types/challenge';
import { getLesson } from '@/content/lessons';

interface Props {
  challenge: Challenge;
  onStart: () => void;
  /** Facilitator / projector-friendly larger copy. */
  demo?: boolean;
}

/** Concept-first screen: teach, then open the puzzle. */
export function LessonStep({ challenge, onStart, demo }: Props) {
  const lesson = getLesson(challenge);
  return (
    <section className={`lesson${demo ? ' lesson--demo' : ''}`} aria-label="Lesson">
      <p className="chip chip--cyan mono">
        CONCEPT FIRST · {TOPIC_LABEL[challenge.topic]} · Challenge {String(challenge.number).padStart(2, '0')}
      </p>
      <h2 className="lesson-title">{lesson.headline}</h2>
      <ol className="lesson-points">
        {lesson.points.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ol>
      <div className="lesson-example">
        <div className="hud-label">Example</div>
        <p>{lesson.example}</p>
      </div>
      {lesson.demoTip && (
        <p className="lesson-tip">
          <Presentation size={16} aria-hidden /> <span>{lesson.demoTip}</span>
        </p>
      )}
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn btn--primary btn--lg" onClick={onStart} autoFocus>
          Start the puzzle <ArrowRight size={18} />
        </button>
      </div>
      <p className="small muted" style={{ margin: 0 }}>
        Same puzzle every time — safe to demo, then let students try.
      </p>
    </section>
  );
}
