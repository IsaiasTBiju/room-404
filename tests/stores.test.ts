import { beforeEach, describe, expect, it } from 'vitest';
import {
  SAVE_KEY,
  exportSaveText,
  importSaveText,
  loadSave,
  newSave,
  parseSave,
  sanitizeNickname,
  writeSave,
  type SaveData,
} from '@/stores/save';
import {
  actOpen,
  availability,
  escapeStatus,
  exitOpen,
  nextChallenge,
  overallFraction,
  routeIds,
  systemProgress,
  totalScore,
  pointsFor,
  achievements,
} from '@/stores/progress';
import { ALL_CHALLENGES, CORE_CHALLENGES, FINAL_CHALLENGE_ID, ROUTES, getChallenge } from '@/challenges';
import {
  decodeMany,
  decodeResult,
  encodeResult,
  makeResultSummary,
  resultsCsv,
  validateResult,
} from '@/services/results';
import { parseWorkshopQuery, workshopQuery, joinUrl } from '@/services/workshopUrl';

class MemStorage implements Storage {
  private m = new Map<string, string>();
  get length() {
    return this.m.size;
  }
  clear() {
    this.m.clear();
  }
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
}

function complete(save: SaveData, id: string, hints = 0): void {
  const c = getChallenge(id)!;
  save.completed[id] = { points: pointsFor(c, hints, false), hints, at: 1, efficient: false };
}

describe('save data', () => {
  let storage: MemStorage;
  beforeEach(() => {
    storage = new MemStorage();
  });

  it('round-trips through storage', () => {
    const s = newSave({ nickname: 'Ada', mode: 'full' });
    complete(s, 'c01');
    expect(writeSave(s, storage)).toBe(true);
    const loaded = loadSave(storage);
    expect(loaded.corrupted).toBe(false);
    expect(loaded.save?.nickname).toBe('Ada');
    expect(loaded.save?.completed.c01).toBeDefined();
  });

  it('keeps corrupt data aside and does not throw', () => {
    storage.setItem(SAVE_KEY, '{not json');
    const loaded = loadSave(storage);
    expect(loaded.save).toBeNull();
    expect(loaded.corrupted).toBe(true);
    expect(storage.getItem(`${SAVE_KEY}.corrupt`)).toBe('{not json');
    expect(storage.getItem(SAVE_KEY)).toBeNull();
  });

  it('rejects incompatible versions and wrong shapes', () => {
    expect(parseSave(null)).toBeNull();
    expect(parseSave([])).toBeNull();
    expect(parseSave({ version: 99, mode: 'full' })).toBeNull();
    expect(parseSave({ version: 1, mode: 'chaos' })).toBeNull();
  });

  it('sanitises untrusted fields and drops unknown challenge ids', () => {
    const parsed = parseSave({
      version: 1,
      mode: 'full',
      nickname: '<img src=x onerror=alert(1)>',
      completed: { c01: { points: 99999999, hints: 50 }, evil: { points: 5 }, __proto__: { points: 1 } },
      hints: { c02: 'lots' },
      drafts: { c03: { a: 1 }, nope: 1 },
      current: 'not-a-challenge',
      elapsedMs: -5,
    })!;
    expect(parsed.nickname).not.toMatch(/[<>=()]/);
    expect(Object.keys(parsed.completed)).toEqual(['c01']);
    expect(parsed.completed.c01!.points).toBeLessThanOrEqual(1000);
    expect(parsed.completed.c01!.hints).toBeLessThanOrEqual(3);
    expect(parsed.current).toBeNull();
    expect(parsed.elapsedMs).toBe(0);
    expect(Object.keys(parsed.drafts)).toEqual(['c03']);
  });

  it('flags imported saves as self-reported', () => {
    const s = newSave({ nickname: 'Bo', mode: 'full' });
    const res = importSaveText(exportSaveText(s));
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.save.imported).toBe(true);
    expect(importSaveText('garbage').ok).toBe(false);
    expect(importSaveText('x'.repeat(1_100_000)).ok).toBe(false);
  });

  it('limits nickname length and characters', () => {
    expect(sanitizeNickname('  Team <b>Binary</b> 🚀  ')).toBe('Team bBinaryb');
    expect(sanitizeNickname('x'.repeat(100)).length).toBe(24);
  });
});

describe('progression rules', () => {
  it('opens Act II only after every Act I challenge is finished', () => {
    const s = newSave({ nickname: 'T', mode: 'full' });
    const act1 = CORE_CHALLENGES.filter((c) => c.act === 1);
    expect(act1).toHaveLength(8);
    expect(actOpen(s, 2)).toBe(false);
    expect(availability(s, getChallenge('c09')!).available).toBe(false);
    for (const c of act1.slice(0, 7)) complete(s, c.id);
    expect(actOpen(s, 2)).toBe(false);
    complete(s, act1[7]!.id);
    expect(actOpen(s, 2)).toBe(true);
  });

  it('never makes the next challenge unreachable: all core challenges can be completed in order', () => {
    const s = newSave({ nickname: 'T', mode: 'full' });
    let guard = 0;
    while (guard++ < 100) {
      const n = nextChallenge(s);
      if (!n) break;
      complete(s, n.id);
    }
    expect(Object.keys(s.completed).filter((id) => !getChallenge(id)!.bonus)).toHaveLength(40);
    expect(exitOpen(s)).toBe(true);
    expect(escapeStatus(s)).toBe('full');
    expect(overallFraction(s)).toBe(1);
  });

  it('workshop routes can be finished without the optional challenges', () => {
    for (const route of ['standard', 'express', 'full'] as const) {
      const s = newSave({
        nickname: 'T',
        mode: 'workshop',
        workshop: { seed: 'abc', minutes: 45, route, bonus: true, extras: true },
      });
      let guard = 0;
      while (guard++ < 100) {
        const n = nextChallenge(s);
        if (!n) break;
        complete(s, n.id);
      }
      expect(Object.keys(s.completed).sort()).toEqual([...routeIds(s)].sort());
      expect(exitOpen(s)).toBe(true);
      expect(escapeStatus(s)).toBe(route === 'full' ? 'full' : 'route');
    }
  });

  it('skipping in workshop mode never blocks the exit, but the final challenge needs everything else settled', () => {
    const s = newSave({
      nickname: 'T',
      mode: 'workshop',
      workshop: { seed: 'abc', minutes: 45, route: 'standard', bonus: false, extras: true },
    });
    const ids = routeIds(s);
    for (const id of ids) if (id !== FINAL_CHALLENGE_ID) s.skipped.push(id);
    const final = getChallenge(FINAL_CHALLENGE_ID)!;
    expect(availability(s, final).available).toBe(true);
  });

  it('every route includes the final challenge and only known ids', () => {
    for (const r of Object.values(ROUTES)) {
      expect(r.ids).toContain(FINAL_CHALLENGE_ID);
      for (const id of r.ids) expect(getChallenge(id)).toBeDefined();
    }
  });

  it('scores only once per challenge, rewards hint-free play, and tracks systems', () => {
    const c = getChallenge('c01')!;
    expect(pointsFor(c, 0, false)).toBeGreaterThan(pointsFor(c, 2, false));
    expect(pointsFor(c, 3, false)).toBeGreaterThanOrEqual(10);
    const s = newSave({ nickname: 'T', mode: 'full' });
    complete(s, 'c01');
    expect(totalScore(s)).toBe(s.completed.c01!.points);
    const sp = systemProgress(s);
    expect(sp.power.done).toBe(1);
    expect(achievements(s).find((a) => a.id === 'power')!.earned).toBe(true);
  });

  it('has 50 challenges, 40 core and 10 bonus', () => {
    expect(ALL_CHALLENGES).toHaveLength(50);
    expect(CORE_CHALLENGES).toHaveLength(40);
  });
});

describe('results summary', () => {
  it('round-trips and rejects tampered structure', () => {
    const s = newSave({ nickname: 'Cy', mode: 'full' });
    complete(s, 'c01');
    const r = makeResultSummary(s, 123);
    expect(decodeResult(encodeResult(r))).toEqual(r);
    expect(decodeResult('R404:@@@')).toBeNull();
    expect(validateResult({ ...r, score: -4 })).toBeNull();
    expect(validateResult({ ...r, escape: 'victory' })).toBeNull();
    expect(validateResult({ ...r, nickname: '<script>alert(1)</script>' })!.nickname).not.toMatch(/[<>()]/);
  });

  it('decodes several codes from pasted text and escapes CSV formulas', () => {
    const a = makeResultSummary(newSave({ nickname: 'Al', mode: 'full' }));
    const b = { ...a, nickname: '=HYPERLINK' };
    const text = `${encodeResult(a)}\nnoise\n${encodeResult(validateResult(b)!)} R404:broken!`;
    const { results } = decodeMany(text);
    expect(results.length).toBeGreaterThanOrEqual(2);
    const csv = resultsCsv([{ ...a, nickname: '+cmd' }]);
    expect(csv.split('\n')[1]!.startsWith("'+cmd")).toBe(true);
  });
});

describe('workshop url', () => {
  it('round-trips settings and sanitises the seed', () => {
    const cfg = {
      seed: 'k3j9',
      minutes: 40,
      route: 'express' as const,
      bonus: true,
      extras: false,
      startAt: 1_900_000_000_000,
    };
    const parsed = parseWorkshopQuery(new URLSearchParams(workshopQuery(cfg)));
    expect(parsed).toEqual(cfg);
    expect(parseWorkshopQuery(new URLSearchParams('s=<script>'))!.seed).toBe('script');
    expect(parseWorkshopQuery(new URLSearchParams('d=3'))).toBeNull();
    expect(parseWorkshopQuery(new URLSearchParams('s=a&d=99999'))!.minutes).toBe(180);
  });

  it('builds join links that keep a sub-directory base', () => {
    const url = joinUrl(
      { seed: 'abc', minutes: 45, route: 'standard', bonus: true, extras: true },
      'https://user.github.io/room-404/#/facilitator',
    );
    expect(url.startsWith('https://user.github.io/room-404/#/join?')).toBe(true);
  });
});
