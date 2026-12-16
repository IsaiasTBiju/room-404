import { useCallback, useState } from 'react';

interface H<T> {
  past: T[];
  present: T;
  future: T[];
}

const LIMIT = 80;

/** Undo/redo state container. */
export function useHistory<T>(initial: T | (() => T)) {
  const [h, setH] = useState<H<T>>(() => ({
    past: [],
    present: typeof initial === 'function' ? (initial as () => T)() : initial,
    future: [],
  }));
  const commit = useCallback((next: T) => {
    setH((cur) => ({ past: [...cur.past, cur.present].slice(-LIMIT), present: next, future: [] }));
  }, []);
  const undo = useCallback(() => {
    setH((cur) =>
      cur.past.length === 0
        ? cur
        : {
            past: cur.past.slice(0, -1),
            present: cur.past[cur.past.length - 1]!,
            future: [cur.present, ...cur.future],
          },
    );
  }, []);
  const redo = useCallback(() => {
    setH((cur) =>
      cur.future.length === 0
        ? cur
        : { past: [...cur.past, cur.present], present: cur.future[0]!, future: cur.future.slice(1) },
    );
  }, []);
  const reset = useCallback((v: T) => setH({ past: [], present: v, future: [] }), []);
  return {
    value: h.present,
    commit,
    undo,
    redo,
    reset,
    canUndo: h.past.length > 0,
    canRedo: h.future.length > 0,
  };
}
