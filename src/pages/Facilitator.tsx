import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Clipboard,
  Download,
  ExternalLink,
  Monitor,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { ROUTES, type RouteId } from '@/challenges';
import { downloadText } from '@/components/game/SettingsDialog';
import {
  decodeMany,
  loadBoard,
  resultsCsv,
  saveBoard,
  sortBoard,
  type ResultSummary,
} from '@/services/results';
import { joinUrl, projectorUrl } from '@/services/workshopUrl';
import type { WorkshopConfig } from '@/stores/save';
import { randomId } from '@/utils/rng';

const THEMES = [
  'Logic gates restore power',
  'Binary registers store numbers',
  'Pixels rebuild the display',
  'Binary search finds files',
  'Graphs route messages',
  'Automata authenticate access',
] as const;

function defaultConfig(): WorkshopConfig {
  return {
    seed: randomId(6),
    minutes: 45,
    route: 'standard',
    bonus: true,
    extras: true,
  };
}

export default function Facilitator() {
  const [cfg, setCfg] = useState<WorkshopConfig>(defaultConfig);
  const [coordStart, setCoordStart] = useState(false);
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);
  const [board, setBoard] = useState<ResultSummary[]>(() => loadBoard());
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [paste, setPaste] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const active: WorkshopConfig = useMemo(
    () => ({
      ...cfg,
      startAt: coordStart ? Date.now() + 60_000 : undefined,
    }),
    [cfg, coordStart],
  );

  const join = useMemo(() => joinUrl(active), [active]);
  const projector = useMemo(() => projectorUrl(active), [active]);
  const route = ROUTES[active.route];

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(join, {
      width: 280,
      margin: 1,
      color: { dark: '#080d1a', light: '#e6ecfb' },
      errorCorrectionLevel: 'M',
    }).then((url) => {
      if (!cancelled) setQr(url);
    });
    return () => {
      cancelled = true;
    };
  }, [join]);

  const update = <K extends keyof WorkshopConfig>(key: K, value: WorkshopConfig[K]) =>
    setCfg((c) => ({ ...c, [key]: value }));

  const copyJoin = async () => {
    try {
      await navigator.clipboard.writeText(join);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* selectable below */
    }
  };

  const mergeBoard = (incoming: ResultSummary[]) => {
    const byNick = new Map<string, ResultSummary>();
    for (const r of [...board, ...incoming]) {
      const prev = byNick.get(r.nickname);
      if (!prev || r.score > prev.score || (r.score === prev.score && r.exportedAt > prev.exportedAt)) {
        byNick.set(r.nickname, r);
      }
    }
    const next = sortBoard([...byNick.values()]);
    setBoard(next);
    saveBoard(next);
  };

  const onImportText = (text: string) => {
    const { results, rejected } = decodeMany(text);
    if (results.length === 0) {
      setImportMsg(rejected ? `Could not read ${rejected} code(s).` : 'No valid results codes found.');
      return;
    }
    mergeBoard(results);
    setImportMsg(
      `Imported ${results.length} self-reported result${results.length === 1 ? '' : 's'}${
        rejected ? ` (${rejected} rejected)` : ''
      }.`,
    );
    setPaste('');
  };

  return (
    <div className="page stack">
      <header className="stack" style={{ gap: 6 }}>
        <h1>Facilitator dashboard</h1>
        <p className="muted" style={{ maxWidth: 720, margin: 0 }}>
          Configure a workshop, share a join link or QR code, and optionally collect self-reported results.
          Every device runs independently — there is no live multiplayer or trusted scoring on GitHub Pages.
        </p>
      </header>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="panel stack">
          <div className="panel-title">Workshop configuration</div>

          <label htmlFor="minutes">Session length (minutes)</label>
          <input
            id="minutes"
            type="number"
            min={5}
            max={180}
            value={cfg.minutes}
            onChange={(e) => update('minutes', Math.min(180, Math.max(5, Number(e.target.value) || 45)))}
          />

          <fieldset className="stack" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="small muted" style={{ marginBottom: 6 }}>
              Challenge route
            </legend>
            {(Object.keys(ROUTES) as RouteId[]).map((id) => (
              <label key={id} className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
                <input
                  type="radio"
                  name="route"
                  checked={cfg.route === id}
                  onChange={() => update('route', id)}
                />
                <span>
                  <strong>{ROUTES[id].label}</strong>
                  <br />
                  <span className="small muted">
                    {ROUTES[id].description} ({ROUTES[id].ids.length} challenges)
                  </span>
                </span>
              </label>
            ))}
          </fieldset>

          <label className="row" style={{ gap: 10 }}>
            <input type="checkbox" checked={cfg.bonus} onChange={(e) => update('bonus', e.target.checked)} />
            Allow bonus challenges when prerequisites are met
          </label>
          <label className="row" style={{ gap: 10 }}>
            <input type="checkbox" checked={cfg.extras} onChange={(e) => update('extras', e.target.checked)} />
            Allow faster students to attempt core challenges outside the curated route
          </label>
          <label className="row" style={{ gap: 10 }}>
            <input type="checkbox" checked={coordStart} onChange={(e) => setCoordStart(e.target.checked)} />
            Embed a shared start time (~1 minute from now) so student timers roughly align
          </label>

          <div className="row">
            <button className="btn" onClick={() => update('seed', randomId(6))}>
              <RefreshCw size={16} /> New seed
            </button>
            <span className="mono chip">seed {cfg.seed}</span>
          </div>
          <p className="small muted" style={{ margin: 0 }}>
            The seed shapes puzzle variations. It is visible in the URL and is not a secret.
          </p>
        </section>

        <section className="panel stack panel--glow">
          <div className="panel-title">Share with students</div>
          {qr ? (
            <img src={qr} alt="QR code linking to the workshop join page" width={220} height={220} />
          ) : (
            <p className="muted mono">generating QR…</p>
          )}
          <label htmlFor="join-url">Join URL</label>
          <textarea
            id="join-url"
            className="mono"
            readOnly
            rows={3}
            value={join}
            onFocus={(e) => e.currentTarget.select()}
          />
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="btn btn--primary" onClick={copyJoin}>
              <Clipboard size={16} /> {copied ? 'Copied' : 'Copy join URL'}
            </button>
            <a className="btn" href={projector} target="_blank" rel="noreferrer">
              <Monitor size={16} /> Open projector
            </a>
            <a className="btn btn--ghost" href={join} target="_blank" rel="noreferrer">
              <ExternalLink size={16} /> Preview join page
            </a>
          </div>
          <p className="small muted" style={{ margin: 0 }}>
            Students scan the QR or open the link, enter a nickname, and play offline after the page loads.
            Changing settings here later does not update devices that already joined.
          </p>
        </section>
      </div>

      <section className="panel stack">
        <div className="panel-title">Session brief</div>
        <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
          <li>
            Route: <strong>{route.label}</strong> — {route.ids.length} challenges · {active.minutes} minutes
          </li>
          <li>Suggested pacing: ~3 min intro, remaining time for play, ~5 min educational reveal.</li>
          <li>Struggling students can use up to three progressive hints; hints never block progress.</li>
          <li>
            Themes to highlight on the projector:{' '}
            {THEMES.map((t, i) => (
              <span key={t}>
                {i ? ' · ' : ''}
                {t}
              </span>
            ))}
          </li>
          <li>
            Preview any challenge in{' '}
            <Link to="/practice">Practice mode</Link> or experiment in the{' '}
            <Link to="/sandbox/circuit">circuit</Link> / <Link to="/sandbox/automata">automata</Link> labs.
          </li>
        </ul>
      </section>

      <section className="panel stack">
        <div className="panel-title">Local results board (optional)</div>
        <p className="small muted" style={{ margin: 0 }}>
          Paste results codes that students export from their Results page, or import a text file. Entries are
          stored only in this browser and are labelled self-reported — they are not verified.
        </p>
        <label htmlFor="paste">Paste results codes</label>
        <textarea
          id="paste"
          className="mono"
          rows={3}
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          placeholder="R404:…"
        />
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button className="btn btn--primary" disabled={!paste.trim()} onClick={() => onImportText(paste)}>
            Import pasted codes
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> Import file
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.json,text/plain"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) onImportText(await f.text());
              e.target.value = '';
            }}
          />
          <button
            className="btn"
            disabled={board.length === 0}
            onClick={() => downloadText('room404-leaderboard.csv', resultsCsv(board), 'text/csv')}
          >
            <Download size={16} /> Export CSV
          </button>
          <button
            className="btn btn--ghost"
            disabled={board.length === 0}
            onClick={() => {
              setBoard([]);
              saveBoard([]);
              setImportMsg('Board cleared.');
            }}
          >
            <Trash2 size={16} /> Clear board
          </button>
        </div>
        {importMsg && <p className="notice notice--info small">{importMsg}</p>}
        {board.length > 0 ? (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nickname</th>
                  <th>Score</th>
                  <th>Core</th>
                  <th>Bonus</th>
                  <th>Escape</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {board.map((r, i) => (
                  <tr key={`${r.nickname}-${r.exportedAt}`}>
                    <td>{i + 1}</td>
                    <td>{r.nickname}</td>
                    <td>{r.score}</td>
                    <td>
                      {r.completedCore}/40
                    </td>
                    <td>{r.completedBonus}/10</td>
                    <td>{r.escape}</td>
                    <td>{r.minutes} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted small">No results imported yet.</p>
        )}
      </section>
    </div>
  );
}
