import { create } from 'zustand';
import { getChallenge } from '@/challenges';
import {
  type CompletedEntry,
  type ImportResult,
  type Mode,
  type SaveData,
  type WorkshopConfig,
  clearSave,
  importSaveText,
  loadSave,
  newSave,
  writeSave,
} from './save';
import { isDone, pointsFor } from './progress';

interface GameState {
  save: SaveData | null;
  /** True when a stored save could not be read (it was kept aside, not deleted). */
  corrupted: boolean;
  startGame: (init: { nickname: string; mode: Mode; workshop?: WorkshopConfig }) => void;
  resetProgress: () => void;
  importProgress: (text: string) => ImportResult;
  completeChallenge: (
    id: string,
    opts?: { efficient?: boolean; clue?: string },
  ) => { points: number; first: boolean };
  takeHint: (id: string) => number;
  skipChallenge: (id: string) => void;
  setCurrent: (id: string | null) => void;
  setDraft: (id: string, data: unknown) => void;
  newInstance: (id: string) => void;
  setScaffold: (id: string, on: boolean) => void;
  addElapsed: (ms: number) => void;
  markIntroSeen: () => void;
  markActIntro: (act: number) => void;
  markEscapeViewed: () => void;
  setNickname: (name: string) => void;
  dismissCorruption: () => void;
}

const initial = loadSave();

function touch(save: SaveData, patch: Partial<SaveData>): SaveData {
  return { ...save, ...patch, updatedAt: Date.now() };
}

export const useGame = create<GameState>((set, get) => ({
  save: initial.save,
  corrupted: initial.corrupted,

  startGame: (init) => set({ save: newSave(init), corrupted: false }),

  resetProgress: () => {
    clearSave();
    set({ save: null });
  },

  importProgress: (text) => {
    const res = importSaveText(text);
    if (res.ok) set({ save: res.save, corrupted: false });
    return res;
  },

  completeChallenge: (id, opts) => {
    const { save } = get();
    const c = getChallenge(id);
    if (!save || !c) return { points: 0, first: false };
    if (isDone(save, id)) return { points: 0, first: false }; // replays never add points
    const hints = save.hints[id] ?? 0;
    const efficient = opts?.efficient === true;
    const points = pointsFor(c, hints, efficient);
    const entry: CompletedEntry = { points, hints, at: Date.now(), efficient, clue: opts?.clue };
    const drafts = { ...save.drafts };
    delete drafts[id];
    set({
      save: touch(save, {
        completed: { ...save.completed, [id]: entry },
        skipped: save.skipped.filter((x) => x !== id),
        drafts,
      }),
    });
    return { points, first: true };
  },

  takeHint: (id) => {
    const { save } = get();
    if (!save) return 0;
    const used = Math.min(3, (save.hints[id] ?? 0) + 1);
    set({ save: touch(save, { hints: { ...save.hints, [id]: used } }) });
    return used;
  },

  skipChallenge: (id) => {
    const { save } = get();
    if (!save || save.mode !== 'workshop' || isDone(save, id)) return;
    if (save.skipped.includes(id)) return;
    set({ save: touch(save, { skipped: [...save.skipped, id] }) });
  },

  setCurrent: (id) => {
    const { save } = get();
    if (!save || save.current === id) return;
    set({ save: touch(save, { current: id }) });
  },

  setDraft: (id, data) => {
    const { save } = get();
    if (!save) return;
    const drafts = { ...save.drafts };
    if (data === undefined) delete drafts[id];
    else drafts[id] = data;
    set({ save: touch(save, { drafts }) });
  },

  /** Reset workspace for this challenge. Puzzle content stays the same (fixed). */
  newInstance: (id) => {
    const { save } = get();
    if (!save) return;
    const drafts = { ...save.drafts };
    delete drafts[id];
    const hints = { ...save.hints };
    delete hints[id];
    set({ save: touch(save, { drafts, hints }) });
  },

  setScaffold: (id, on) => {
    const { save } = get();
    if (!save) return;
    const list = save.scaffold.filter((x) => x !== id);
    if (on) list.push(id);
    set({ save: touch(save, { scaffold: list }) });
  },

  addElapsed: (ms) => {
    const { save } = get();
    if (!save || ms <= 0) return;
    set({ save: { ...save, elapsedMs: save.elapsedMs + ms } });
  },

  markIntroSeen: () => {
    const { save } = get();
    if (save && !save.introSeen) set({ save: touch(save, { introSeen: true }) });
  },

  markActIntro: (act) => {
    const { save } = get();
    if (!save || act < 1 || act > 5) return;
    if (save.actIntros.includes(act)) return;
    set({ save: touch(save, { actIntros: [...save.actIntros, act] }) });
  },

  markEscapeViewed: () => {
    const { save } = get();
    if (save && !save.escapeViewed) set({ save: touch(save, { escapeViewed: true }) });
  },

  setNickname: (name) => {
    const { save } = get();
    if (save)
      set({
        save: touch(save, {
          nickname:
            name
              .replace(/[^\p{L}\p{N} _.'-]/gu, '')
              .trim()
              .slice(0, 24) || save.nickname,
        }),
      });
  },

  dismissCorruption: () => set({ corrupted: false }),
}));

// --- persistence: write to localStorage shortly after any change, and on page hide.
let timer: ReturnType<typeof setTimeout> | undefined;
function flush() {
  const { save } = useGame.getState();
  if (save) writeSave(save);
}
useGame.subscribe((state, prev) => {
  if (state.save === prev.save) return;
  if (!state.save) return;
  clearTimeout(timer);
  timer = setTimeout(flush, 250);
});
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
}
export { flush as flushSave };
