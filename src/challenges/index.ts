import type { Challenge } from '@/types/challenge';
import { ACT1 } from './act1';
import { ACT2 } from './act2';
import { ACT3 } from './act3';
import { ACT4 } from './act4';
import { ACT5 } from './act5';
import { BONUS } from './bonus';

export const CORE_CHALLENGES: readonly Challenge[] = [...ACT1, ...ACT2, ...ACT3, ...ACT4, ...ACT5];
export const BONUS_CHALLENGES: readonly Challenge[] = BONUS;
export const ALL_CHALLENGES: readonly Challenge[] = [...CORE_CHALLENGES, ...BONUS_CHALLENGES];

const BY_ID = new Map(ALL_CHALLENGES.map((c) => [c.id, c]));

export function getChallenge(id: string): Challenge | undefined {
  return BY_ID.get(id);
}

export function isChallengeId(id: string): boolean {
  return BY_ID.has(id);
}

export function coreOfAct(act: number): Challenge[] {
  return CORE_CHALLENGES.filter((c) => c.act === act);
}

export const FINAL_CHALLENGE_ID = 'c40';

/** Curated route ids (about 27 of the 40 core challenges). */
export const WORKSHOP_STANDARD: readonly string[] = CORE_CHALLENGES.filter((c) => c.workshop).map(
  (c) => c.id,
);

/** Shorter route for ~25-minute sessions. */
export const WORKSHOP_EXPRESS: readonly string[] = [
  'c01',
  'c02',
  'c04',
  'c05',
  'c06',
  'c07',
  'c08',
  'c09',
  'c10',
  'c13',
  'c14',
  'c15',
  'c16',
  'c17',
  'c19',
  'c23',
  'c24',
  'c25',
  'c26',
  'c31',
  'c32',
  'c38',
  'c40',
];

export type RouteId = 'standard' | 'express' | 'full';

export const ROUTES: Record<RouteId, { label: string; description: string; ids: readonly string[] }> = {
  standard: {
    label: 'Standard workshop',
    description: 'Curated route of about 27 core challenges covering all topics. Designed for 40-45 minutes.',
    ids: WORKSHOP_STANDARD,
  },
  express: {
    label: 'Express workshop',
    description: 'A shorter route of about 23 challenges for 25-30 minute sessions.',
    ids: WORKSHOP_EXPRESS,
  },
  full: {
    label: 'All core challenges',
    description: 'All 40 core challenges for long sessions or advanced groups.',
    ids: CORE_CHALLENGES.map((c) => c.id),
  },
};
