import { useEffect, useState } from 'react';
import { useGame } from '@/stores/gameStore';

/** Accumulates active play time (only while the tab is visible). */
export function useGameClock(active: boolean) {
  const hasSave = useGame((s) => s.save !== null);
  useEffect(() => {
    if (!active || !hasSave) return;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const dt = now - last;
      last = now;
      if (document.visibilityState === 'visible' && dt < 5000) useGame.getState().addElapsed(dt);
    }, 1000);
    return () => clearInterval(id);
  }, [active, hasSave]);
}

/** Re-render every second (for countdowns). */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
