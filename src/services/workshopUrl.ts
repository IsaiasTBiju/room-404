import type { RouteChoice, WorkshopConfig } from '@/stores/save';

/** Workshop settings travel in the URL hash query, so no server is needed. */
export function workshopQuery(cfg: WorkshopConfig): string {
  const p = new URLSearchParams();
  p.set('s', cfg.seed);
  p.set('d', String(cfg.minutes));
  p.set('r', cfg.route);
  p.set('b', cfg.bonus ? '1' : '0');
  p.set('x', cfg.extras ? '1' : '0');
  if (cfg.startAt) p.set('t', String(Math.round(cfg.startAt)));
  return p.toString();
}

export function parseWorkshopQuery(params: URLSearchParams): WorkshopConfig | null {
  const seed = (params.get('s') ?? '').replace(/[^\w-]/g, '').slice(0, 32);
  if (!seed) return null;
  const r = params.get('r');
  const route: RouteChoice = r === 'express' || r === 'full' ? r : 'standard';
  const minutes = Math.min(180, Math.max(5, Number(params.get('d')) || 45));
  const t = Number(params.get('t'));
  return {
    seed,
    minutes,
    route,
    bonus: params.get('b') === '1',
    extras: params.get('x') !== '0',
    startAt: Number.isFinite(t) && t > 0 ? t : undefined,
  };
}

/** Absolute join URL that also works from a GitHub Pages sub-directory. */
export function joinUrl(cfg: WorkshopConfig, locationHref: string = window.location.href): string {
  const base = locationHref.split('#')[0]!;
  return `${base}#/join?${workshopQuery(cfg)}`;
}

export function projectorUrl(cfg: WorkshopConfig, locationHref: string = window.location.href): string {
  const base = locationHref.split('#')[0]!;
  return `${base}#/projector?${workshopQuery(cfg)}`;
}
