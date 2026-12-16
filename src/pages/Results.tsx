import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Clipboard, Download } from 'lucide-react';
import { useGame } from '@/stores/gameStore';
import { encodeResult, makeResultSummary, resultText } from '@/services/results';
import { downloadText } from '@/components/game/SettingsDialog';
import { TOPIC_LABEL } from '@/types/challenge';

const ESCAPE_TEXT = {
  full: 'Full escape: all 40 core challenges complete',
  route: 'Escaped: workshop route complete',
  partial: 'Not yet escaped: exit still locked',
} as const;

export default function Results() {
  const save = useGame((s) => s.save);
  const [copied, setCopied] = useState(false);
  const summary = useMemo(() => (save ? makeResultSummary(save) : null), [save]);
  if (!save || !summary) return <Navigate to="/modes" replace />;
  const code = encodeResult(summary);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable: the code is selectable below */
    }
  };

  return (
    <div className="page stack" style={{ maxWidth: 820 }}>
      <h1>Results: {summary.nickname}</h1>
      <p className="notice notice--warn">
        Results are self-reported and unverified. They live in your browser and can be edited, so treat them
        as a friendly record, not proof.
      </p>
      <div className="panel stack">
        <div className="panel-title">Summary</div>
        <p style={{ margin: 0, fontWeight: 700 }}>{ESCAPE_TEXT[summary.escape]}</p>
        <dl className="stat-list">
          <div>
            <dt>Score</dt>
            <dd>{summary.score}</dd>
          </div>
          <div>
            <dt>Core challenges</dt>
            <dd>{summary.completedCore} / 40</dd>
          </div>
          <div>
            <dt>Route challenges</dt>
            <dd>
              {summary.routeDone} / {summary.routeSize}
            </dd>
          </div>
          <div>
            <dt>Bonus challenges</dt>
            <dd>{summary.completedBonus} / 10</dd>
          </div>
          <div>
            <dt>Highest act reached</dt>
            <dd>{summary.highestAct} / 5</dd>
          </div>
          <div>
            <dt>Time spent</dt>
            <dd>{summary.minutes} min</dd>
          </div>
        </dl>
        <div>
          <div className="small muted" style={{ marginBottom: 6 }}>
            Topics encountered
          </div>
          <div className="row">
            {summary.topics.length ? (
              summary.topics.map((t) => (
                <span key={t} className="chip chip--cyan">
                  {TOPIC_LABEL[t]}
                </span>
              ))
            ) : (
              <span className="muted small">none yet</span>
            )}
          </div>
        </div>
        {save.imported && <p className="notice notice--info small">This save was imported from a file.</p>}
      </div>

      <div className="panel stack">
        <div className="panel-title">Export</div>
        <p className="small muted" style={{ margin: 0 }}>
          Give this results code or file to your facilitator if they ask for it. It contains only the summary
          above: no answers and no personal data beyond your nickname.
        </p>
        <label htmlFor="code">Results code</label>
        <textarea
          id="code"
          className="mono"
          readOnly
          rows={3}
          value={code}
          onFocus={(e) => e.currentTarget.select()}
        />
        <div className="row">
          <button className="btn" onClick={copy}>
            <Clipboard size={16} /> {copied ? 'Copied' : 'Copy code'}
          </button>
          <button
            className="btn"
            onClick={() =>
              downloadText(
                `room404-results-${summary.nickname}.txt`,
                `${resultText(summary)}\n\n${code}\n`,
                'text/plain',
              )
            }
          >
            <Download size={16} /> Download summary
          </button>
        </div>
      </div>

      <div className="row">
        <Link className="btn" to="/play">
          Back to the room
        </Link>
        <Link className="btn btn--ghost" to="/progress">
          Progress details
        </Link>
      </div>
    </div>
  );
}
