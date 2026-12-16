import type { RunnerProps } from '@/components/game/runnerTypes';

export default function PixelRunner({ challenge, onComplete }: RunnerProps) {
  return (
    <div>
      <p>{challenge.title}</p>
      <button className="btn" onClick={() => onComplete()}>
        Placeholder complete
      </button>
    </div>
  );
}
