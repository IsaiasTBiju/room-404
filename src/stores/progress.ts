/** Pure progression rules over SaveData: availability, next objective, scoring and escape status. */
import {
  ALL_CHALLENGES,
  BONUS_CHALLENGES,
  CORE_CHALLENGES,
  FINAL_CHALLENGE_ID,
  ROUTES,
  coreOfAct,
  getChallenge,
} from '@/challenges';
import { BASE_POINTS, type Challenge, type SystemId, type Topic } from '@/types/challenge';
import { challengeSeed } from '@/utils/rng';
import type { SaveData } from './save';

/** Core challenge ids in play for this save. */
export function routeIds(save: Pick<SaveData, 'mode' | 'workshop'>): string[] {
  if (save.mode === 'workshop' && save.workshop) return [...ROUTES[save.workshop.route].ids];
  return CORE_CHALLENGES.map((c) => c.id);
}

export function isDone(save: SaveData, id: string): boolean {
  return id in save.completed;
}

export function isSkipped(save: SaveData, id: string): boolean {
  return save.skipped.includes(id) && !isDone(save, id);
}

/** Is a prerequisite considered satisfied? Workshop mode relaxes skipped and out-of-route challenges. */
function prerequisiteMet(save: SaveData, id: string): boolean {
  if (isDone(save, id)) return true;
  const c = getChallenge(id);
  if (!c) return false;
  if (save.mode !== 'workshop') return false;
  if (c.bonus) return false;
  if (save.skipped.includes(id)) return true;
  return !routeIds(save).includes(id);
}

function settled(save: SaveData, id: string): boolean {
  return isDone(save, id) || (save.mode === 'workshop' && save.skipped.includes(id));
}

/** Acts open in order once prior route challenges are settled (simple linear unlock). */
export function actOpen(save: SaveData, act: number): boolean {
  if (act <= 1) return true;
  const prev = coreOfAct(act - 1).filter((c) => routeIds(save).includes(c.id));
  if (prev.length === 0) return true;
  // Require the previous act's route challenges to be finished before the next opens.
  return prev.every((c) => settled(save, c.id));
}

export interface Availability {
  available: boolean;
  reason?: string;
}

export function availability(save: SaveData, c: Challenge): Availability {
  const inRoute = routeIds(save).includes(c.id);
  if (c.bonus) {
    if (save.mode === 'workshop' && !save.workshop?.bonus)
      return { available: false, reason: 'Bonus challenges are switched off for this workshop.' };
  } else if (save.mode === 'workshop' && !inRoute && save.workshop?.extras === false) {
    return { available: false, reason: 'Not part of this workshop route.' };
  }
  if (!c.bonus && !actOpen(save, c.act)) {
    return { available: false, reason: `Restore most of Act ${c.act - 1} first.` };
  }
  if (c.bonus && !actOpen(save, c.act)) {
    return { available: false, reason: `Restore most of Act ${c.act - 1} first.` };
  }
  const missing = c.prerequisites.filter((p) => !prerequisiteMet(save, p));
  if (missing.length) {
    const first = getChallenge(missing[0]!);
    return { available: false, reason: `Complete “${first?.title ?? missing[0]}” first.` };
  }
  if (c.id === FINAL_CHALLENGE_ID) {
    const others = routeIds(save).filter((id) => id !== c.id);
    const unfinished = others.filter((id) => !settled(save, id));
    if (unfinished.length) {
      return {
        available: false,
        reason: `The exit unlocks after the other ${others.length} systems are restored (${unfinished.length} remaining).`,
      };
    }
  }
  return { available: true };
}

/** Next challenge the player should do. */
export function nextChallenge(save: SaveData): Challenge | null {
  const ids = routeIds(save);
  const core = ids.map((id) => getChallenge(id)!).filter(Boolean);
  const todo = core.filter(
    (c) => !isDone(save, c.id) && !isSkipped(save, c.id) && availability(save, c).available,
  );
  if (todo.length) return todo[0]!;
  const skipped = core.filter((c) => isSkipped(save, c.id) && availability(save, c).available);
  if (skipped.length) return skipped[0]!;
  return null;
}

export function pointsFor(c: Challenge, hintsUsed: number, efficient: boolean): number {
  const base = BASE_POINTS[c.difficulty] + (c.bonus ? 20 : 0);
  const noHint = hintsUsed === 0 ? Math.round(BASE_POINTS[c.difficulty] * 0.25) : 0;
  const eff = efficient ? Math.round(BASE_POINTS[c.difficulty] * 0.25) : 0;
  return base + noHint + eff;
}

export function totalScore(save: SaveData): number {
  return Object.values(save.completed).reduce((s, e) => s + e.points, 0);
}

export function completedCore(save: SaveData): number {
  return CORE_CHALLENGES.filter((c) => isDone(save, c.id)).length;
}

export function completedBonus(save: SaveData): number {
  return BONUS_CHALLENGES.filter((c) => isDone(save, c.id)).length;
}

export function completedInRoute(save: SaveData): number {
  return routeIds(save).filter((id) => isDone(save, id)).length;
}

export type EscapeStatus = 'full' | 'route' | 'partial';

/**
 * full    = every one of the 40 core challenges is complete.
 * route   = the exit opened (final challenge complete) after completing the curated route.
 * partial = otherwise: some systems restored, exit still locked.
 */
export function escapeStatus(save: SaveData): EscapeStatus {
  if (completedCore(save) === CORE_CHALLENGES.length) return 'full';
  if (isDone(save, FINAL_CHALLENGE_ID)) return 'route';
  return 'partial';
}

export function exitOpen(save: SaveData): boolean {
  return isDone(save, FINAL_CHALLENGE_ID);
}

export interface SystemProgress {
  id: SystemId;
  done: number;
  total: number;
  fraction: number;
}

export function systemProgress(save: SaveData): Record<SystemId, SystemProgress> {
  const ids = new Set(routeIds(save));
  const out = {} as Record<SystemId, SystemProgress>;
  const systems: SystemId[] = [
    'power',
    'terminal',
    'display',
    'archive',
    'network',
    'auth',
    'workstation',
    'exit',
  ];
  for (const s of systems) {
    const list = CORE_CHALLENGES.filter((c) => c.system === s && ids.has(c.id));
    const done = list.filter((c) => isDone(save, c.id)).length;
    out[s] = { id: s, done, total: list.length, fraction: list.length ? done / list.length : 0 };
  }
  return out;
}

export function overallFraction(save: SaveData): number {
  const ids = routeIds(save);
  if (ids.length === 0) return 0;
  return ids.filter((id) => isDone(save, id)).length / ids.length;
}

export function highestAct(save: SaveData): number {
  let a = 1;
  for (const id of Object.keys(save.completed)) {
    const c = getChallenge(id);
    if (c && !c.bonus) a = Math.max(a, c.act);
  }
  return a;
}

export function topicsEncountered(save: SaveData): Topic[] {
  const set = new Set<Topic>();
  for (const id of Object.keys(save.completed)) {
    const c = getChallenge(id);
    if (c) set.add(c.topic);
  }
  return [...set];
}

/**
 * Every player gets the same fixed puzzle for a challenge.
 * Seeds are stable identifiers for generators — not per-player randomisation.
 */
export function instanceSeed(_save: SaveData, challengeId: string): string {
  return challengeSeed('fixed', challengeId, 0);
}

/** Stable seed for practice / sandboxes (same as in-game). */
export function fixedChallengeSeed(challengeId: string): string {
  return challengeSeed('fixed', challengeId, 0);
}

/** Where to send the player next: act concept intro, a challenge, or the room. */
export function continuePath(save: SaveData): string {
  const next = nextChallenge(save);
  if (!next) return '/play';
  if (!save.actIntros.includes(next.act)) return `/play/intro/${next.act}`;
  return `/play/${next.id}`;
}

export function recoveredClues(save: SaveData): { id: string; title: string; text: string }[] {
  const out: { id: string; title: string; text: string }[] = [];
  for (const c of ALL_CHALLENGES) {
    if (!isDone(save, c.id)) continue;
    const entry = save.completed[c.id]!;
    if (c.clue) out.push({ id: c.id, ...c.clue });
    else if (entry.clue) out.push({ id: c.id, title: c.title, text: entry.clue });
  }
  return out;
}

/** Achievements are derived from the save, never stored. */
export interface Achievement {
  id: string;
  title: string;
  description: string;
  earned: boolean;
}

export function achievements(save: SaveData): Achievement[] {
  const act = (n: number) => coreOfAct(n);
  const noHints = (ids: string[]) =>
    ids.length > 0 && ids.every((id) => isDone(save, id) && save.completed[id]!.hints === 0);
  return [
    { id: 'power', title: 'Lights On', description: 'Restore emergency power.', earned: isDone(save, 'c01') },
    {
      id: 'binary',
      title: 'Bit by Bit',
      description: 'Complete a binary challenge.',
      earned: CORE_CHALLENGES.some((c) => c.topic === 'binary' && isDone(save, c.id)),
    },
    {
      id: 'builder',
      title: 'Circuit Builder',
      description: 'Build a circuit from scratch.',
      earned: isDone(save, 'c25'),
    },
    {
      id: 'automaton',
      title: 'State Architect',
      description: 'Build your first DFA.',
      earned: isDone(save, 'c31'),
    },
    { id: 'nfa', title: 'Many Worlds', description: 'Build your first NFA.', earned: isDone(save, 'c32') },
    {
      id: 'purist',
      title: 'Unaided Act I',
      description: 'Complete all of Act I without hints.',
      earned: noHints(act(1).map((c) => c.id)),
    },
    {
      id: 'bonus',
      title: 'Overachiever',
      description: 'Complete a bonus challenge.',
      earned: completedBonus(save) > 0,
    },
    { id: 'escape', title: 'Exit Found', description: 'Open the exit.', earned: exitOpen(save) },
    {
      id: 'full',
      title: 'Full Escape',
      description: 'Complete all 40 core challenges.',
      earned: completedCore(save) === CORE_CHALLENGES.length,
    },
  ];
}
