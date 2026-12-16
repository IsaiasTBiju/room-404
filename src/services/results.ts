/** Compact, self-reported results summary that students can export and a facilitator can import. */
import type { SaveData } from '@/stores/save';
import {
  completedBonus,
  completedCore,
  escapeStatus,
  exitOpen,
  highestAct,
  routeIds,
  topicsEncountered,
  totalScore,
  completedInRoute,
  type EscapeStatus,
} from '@/stores/progress';
import { TOPIC_LABEL, type Topic } from '@/types/challenge';

export interface ResultSummary {
  v: 1;
  nickname: string;
  mode: 'workshop' | 'full';
  completedCore: number;
  completedBonus: number;
  routeSize: number;
  routeDone: number;
  score: number;
  highestAct: number;
  topics: Topic[];
  minutes: number;
  escape: EscapeStatus;
  exitOpen: boolean;
  /** Always true: nothing here is verified. */
  selfReported: true;
  imported: boolean;
  exportedAt: number;
}

const PREFIX = 'R404:';
const TOPICS = Object.keys(TOPIC_LABEL) as Topic[];

export function makeResultSummary(save: SaveData, now = Date.now()): ResultSummary {
  return {
    v: 1,
    nickname: save.nickname,
    mode: save.mode,
    completedCore: completedCore(save),
    completedBonus: completedBonus(save),
    routeSize: routeIds(save).length,
    routeDone: completedInRoute(save),
    score: totalScore(save),
    highestAct: highestAct(save),
    topics: topicsEncountered(save),
    minutes: Math.round(save.elapsedMs / 60_000),
    escape: escapeStatus(save),
    exitOpen: exitOpen(save),
    selfReported: true,
    imported: !!save.imported,
    exportedAt: now,
  };
}

function toBase64(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64(s: string): string {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeResult(r: ResultSummary): string {
  return PREFIX + toBase64(JSON.stringify(r));
}

const int = (v: unknown, lo: number, hi: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? Math.floor(v) : null;

/** Treat as untrusted input: only whitelisted, range-checked fields survive. */
export function validateResult(raw: unknown): ResultSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (o.v !== 1 || typeof o.nickname !== 'string') return null;
  const core = int(o.completedCore, 0, 40);
  const bonus = int(o.completedBonus, 0, 10);
  const routeSize = int(o.routeSize, 0, 40);
  const routeDone = int(o.routeDone, 0, 40);
  const score = int(o.score, 0, 100_000);
  const act = int(o.highestAct, 1, 5);
  const minutes = int(o.minutes, 0, 100_000);
  if ([core, bonus, routeSize, routeDone, score, act, minutes].some((x) => x === null)) return null;
  const escape = o.escape === 'full' || o.escape === 'route' || o.escape === 'partial' ? o.escape : null;
  if (!escape) return null;
  const topics = Array.isArray(o.topics)
    ? o.topics.filter((t): t is Topic => typeof t === 'string' && (TOPICS as string[]).includes(t))
    : [];
  return {
    v: 1,
    nickname:
      o.nickname
        .replace(/[^\p{L}\p{N} _.'-]/gu, '')
        .trim()
        .slice(0, 24) || 'Player',
    mode: o.mode === 'workshop' ? 'workshop' : 'full',
    completedCore: core!,
    completedBonus: bonus!,
    routeSize: routeSize!,
    routeDone: routeDone!,
    score: score!,
    highestAct: act!,
    topics,
    minutes: minutes!,
    escape,
    exitOpen: o.exitOpen === true,
    selfReported: true,
    imported: o.imported === true,
    exportedAt: int(o.exportedAt, 0, 8.64e15) ?? 0,
  };
}

export function decodeResult(text: string): ResultSummary | null {
  const t = text.trim();
  try {
    if (t.startsWith(PREFIX)) return validateResult(JSON.parse(fromBase64(t.slice(PREFIX.length))));
    if (t.startsWith('{')) return validateResult(JSON.parse(t));
  } catch {
    return null;
  }
  return null;
}

/** Pull any number of result codes out of pasted text or a file. */
export function decodeMany(text: string): { results: ResultSummary[]; rejected: number } {
  const results: ResultSummary[] = [];
  let rejected = 0;
  const tokens = text.match(/R404:[A-Za-z0-9_-]+/g) ?? [];
  for (const tok of tokens) {
    const r = decodeResult(tok);
    if (r) results.push(r);
    else rejected++;
  }
  if (tokens.length === 0 && text.trim().startsWith('{')) {
    const r = decodeResult(text);
    if (r) results.push(r);
    else rejected++;
  }
  return { results, rejected };
}

export function resultText(r: ResultSummary): string {
  return [
    `ROOM 404 results for ${r.nickname} (self-reported, unverified)`,
    `Escape status: ${r.escape === 'full' ? 'Full escape' : r.escape === 'route' ? 'Escaped via workshop route' : 'Not yet escaped'}`,
    `Score: ${r.score}`,
    `Core challenges: ${r.completedCore}/40, bonus: ${r.completedBonus}/10`,
    `Highest act: ${r.highestAct}`,
    `Time: ${r.minutes} min`,
    `Topics: ${r.topics.map((t) => TOPIC_LABEL[t]).join(', ') || 'none yet'}`,
  ].join('\n');
}

function csvCell(v: string | number | boolean): string {
  let s = String(v);
  // Guard against spreadsheet formula injection.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function resultsCsv(rows: ResultSummary[]): string {
  const head = [
    'nickname',
    'mode',
    'escape',
    'score',
    'core',
    'bonus',
    'route_done',
    'route_size',
    'highest_act',
    'minutes',
    'topics',
    'self_reported',
  ];
  const lines = rows.map((r) =>
    [
      r.nickname,
      r.mode,
      r.escape,
      r.score,
      r.completedCore,
      r.completedBonus,
      r.routeDone,
      r.routeSize,
      r.highestAct,
      r.minutes,
      r.topics.join('|'),
      true,
    ]
      .map(csvCell)
      .join(','),
  );
  return [head.join(','), ...lines].join('\n');
}

const BOARD_KEY = 'room404.leaderboard';

export function loadBoard(): ResultSummary[] {
  try {
    const raw = window.localStorage.getItem(BOARD_KEY);
    if (!raw) return [];
    const arr: unknown = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .map(validateResult)
      .filter((r): r is ResultSummary => r !== null)
      .slice(0, 500);
  } catch {
    return [];
  }
}

export function saveBoard(rows: ResultSummary[]): void {
  try {
    window.localStorage.setItem(BOARD_KEY, JSON.stringify(rows.slice(0, 500)));
  } catch {
    /* storage unavailable */
  }
}

export function sortBoard(rows: ResultSummary[]): ResultSummary[] {
  return [...rows].sort(
    (a, b) => b.score - a.score || b.completedCore - a.completedCore || a.minutes - b.minutes,
  );
}
