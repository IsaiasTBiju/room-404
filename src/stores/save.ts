/**
 * Versioned save data with strict validation.
 * Saves (including imported ones) are untrusted input: they are validated field by field.
 * Nothing in a save is ever executed.
 */
import { isChallengeId } from '@/challenges';
import { randomId } from '@/utils/rng';

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'room404.save';

export type Mode = 'workshop' | 'full';
export type RouteChoice = 'standard' | 'express' | 'full';

export interface CompletedEntry {
  points: number;
  hints: number;
  at: number;
  efficient: boolean;
  /** Short clue text gained (e.g. decoded message). */
  clue?: string;
}

export interface WorkshopConfig {
  seed: string;
  minutes: number;
  route: RouteChoice;
  bonus: boolean;
  /** Allow extra core challenges outside the curated route. */
  extras: boolean;
  /** Optional shared start time (ms since epoch) used to approximate a common countdown. */
  startAt?: number;
}

export interface SaveData {
  version: number;
  nickname: string;
  mode: Mode;
  playerId: string;
  workshop?: WorkshopConfig;
  completed: Record<string, CompletedEntry>;
  skipped: string[];
  /** Hints used on the current attempt of each challenge (also kept after completion). */
  hints: Record<string, number>;
  /** Retry counters that change the generated instance after a failed attempt. */
  attempts: Record<string, number>;
  scaffold: string[];
  /** Work-in-progress constructions and guesses (never contains solutions). */
  drafts: Record<string, unknown>;
  current: string | null;
  elapsedMs: number;
  createdAt: number;
  updatedAt: number;
  introSeen: boolean;
  /** Act numbers whose concept intro has been completed (1–5). */
  actIntros: number[];
  /** Imported saves are flagged as self-reported. */
  imported?: boolean;
  /** Final escape sequence has been viewed. */
  escapeViewed?: boolean;
}

export function newSave(init: { nickname: string; mode: Mode; workshop?: WorkshopConfig }): SaveData {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    nickname: sanitizeNickname(init.nickname) || 'Player',
    mode: init.mode,
    playerId: randomId(8),
    workshop: init.workshop,
    completed: {},
    skipped: [],
    hints: {},
    attempts: {},
    scaffold: [],
    drafts: {},
    current: null,
    elapsedMs: 0,
    createdAt: now,
    updatedAt: now,
    introSeen: false,
    actIntros: [],
  };
}

export function sanitizeNickname(s: string): string {
  return s
    .replace(/[^\p{L}\p{N} _.'-]/gu, '')
    .trim()
    .slice(0, 24);
}

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown, min: number, max: number, fallback: number): number =>
  typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : fallback;

function parseWorkshop(x: unknown): WorkshopConfig | undefined {
  if (!isObj(x)) return undefined;
  const route = x.route === 'express' || x.route === 'full' ? x.route : 'standard';
  const seed = typeof x.seed === 'string' ? x.seed.replace(/[^\w-]/g, '').slice(0, 32) : '';
  if (!seed) return undefined;
  return {
    seed,
    minutes: num(x.minutes, 5, 180, 45),
    route,
    bonus: x.bonus === true,
    extras: x.extras !== false,
    startAt: typeof x.startAt === 'number' && Number.isFinite(x.startAt) ? x.startAt : undefined,
  };
}

/** Validate and normalise an unknown value into SaveData, or null if it is unusable. */
export function parseSave(raw: unknown): SaveData | null {
  if (!isObj(raw)) return null;
  if (raw.version !== SAVE_VERSION) return null;
  const mode = raw.mode === 'workshop' || raw.mode === 'full' ? raw.mode : null;
  if (!mode) return null;
  const completed: Record<string, CompletedEntry> = {};
  if (isObj(raw.completed)) {
    for (const [id, v] of Object.entries(raw.completed)) {
      if (!isChallengeId(id) || !isObj(v)) continue;
      completed[id] = {
        points: num(v.points, 0, 1000, 0),
        hints: num(v.hints, 0, 3, 0),
        at: num(v.at, 0, 8.64e15, 0),
        efficient: v.efficient === true,
        clue: typeof v.clue === 'string' ? v.clue.replace(/[^\w .,'!?-]/g, '').slice(0, 60) : undefined,
      };
    }
  }
  const hints: Record<string, number> = {};
  if (isObj(raw.hints))
    for (const [id, v] of Object.entries(raw.hints)) if (isChallengeId(id)) hints[id] = num(v, 0, 3, 0);
  const attempts: Record<string, number> = {};
  if (isObj(raw.attempts))
    for (const [id, v] of Object.entries(raw.attempts))
      if (isChallengeId(id)) attempts[id] = num(v, 0, 9999, 0);
  const drafts: Record<string, unknown> = {};
  if (isObj(raw.drafts))
    for (const [id, v] of Object.entries(raw.drafts)) {
      if (!isChallengeId(id)) continue;
      // Drafts are opaque to this module; runners validate them. Cap the size only.
      if (JSON.stringify(v ?? null).length <= 100_000) drafts[id] = v;
    }
  const strList = (x: unknown) =>
    Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string' && isChallengeId(i)) : [];
  const playerId = typeof raw.playerId === 'string' ? raw.playerId.replace(/[^\w-]/g, '').slice(0, 16) : '';
  return {
    version: SAVE_VERSION,
    nickname: sanitizeNickname(typeof raw.nickname === 'string' ? raw.nickname : '') || 'Player',
    mode,
    playerId: playerId || randomId(8),
    workshop: parseWorkshop(raw.workshop),
    completed,
    skipped: strList(raw.skipped),
    hints,
    attempts,
    scaffold: strList(raw.scaffold),
    drafts,
    current: typeof raw.current === 'string' && isChallengeId(raw.current) ? raw.current : null,
    elapsedMs: num(raw.elapsedMs, 0, 1e9, 0),
    createdAt: num(raw.createdAt, 0, 8.64e15, Date.now()),
    updatedAt: num(raw.updatedAt, 0, 8.64e15, Date.now()),
    introSeen: raw.introSeen === true,
    actIntros: Array.isArray(raw.actIntros)
      ? raw.actIntros.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 5)
      : [],
    imported: raw.imported === true,
    escapeViewed: raw.escapeViewed === true,
  };
}

export function loadSave(storage: Storage | undefined = safeStorage()): {
  save: SaveData | null;
  corrupted: boolean;
} {
  if (!storage) return { save: null, corrupted: false };
  const text = storage.getItem(SAVE_KEY);
  if (!text) return { save: null, corrupted: false };
  try {
    const save = parseSave(JSON.parse(text));
    if (!save) throw new Error('invalid');
    return { save, corrupted: false };
  } catch {
    // keep a copy so nothing is silently lost, but never crash
    try {
      storage.setItem(`${SAVE_KEY}.corrupt`, text.slice(0, 200_000));
      storage.removeItem(SAVE_KEY);
    } catch {
      /* ignore */
    }
    return { save: null, corrupted: true };
  }
}

export function writeSave(save: SaveData, storage: Storage | undefined = safeStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function clearSave(storage: Storage | undefined = safeStorage()): void {
  try {
    storage?.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

export function safeStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

export function exportSaveText(save: SaveData): string {
  return JSON.stringify({ ...save, imported: save.imported }, null, 1);
}

export type ImportResult = { ok: true; save: SaveData } | { ok: false; error: string };

/** Import progress from text. The result is flagged as self-reported. */
export function importSaveText(text: string): ImportResult {
  if (text.length > 1_000_000) return { ok: false, error: 'That file is too large to be a ROOM 404 save.' };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'That is not valid save data.' };
  }
  const save = parseSave(data);
  if (!save) return { ok: false, error: 'That save is from an incompatible version or is damaged.' };
  return { ok: true, save: { ...save, imported: true, updatedAt: Date.now() } };
}
