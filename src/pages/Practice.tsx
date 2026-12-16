import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cpu, Workflow } from 'lucide-react';
import { ALL_CHALLENGES } from '@/challenges';
import { TOPIC_LABEL, type Topic } from '@/types/challenge';

export default function Practice() {
  const [topic, setTopic] = useState<Topic | 'all'>('all');
  const [query, setQuery] = useState('');
  const topics = Object.keys(TOPIC_LABEL) as Topic[];
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_CHALLENGES.filter(
      (c) =>
        (topic === 'all' || c.topic === topic) &&
        (!q || c.title.toLowerCase().includes(q) || c.objective.toLowerCase().includes(q)),
    );
  }, [topic, query]);

  return (
    <div className="page stack">
      <div>
        <h1>Practice mode</h1>
        <p className="muted" style={{ margin: 0 }}>
          Replay any of the 50 challenges. Puzzles are freshly generated each time. There is no timer, nothing
          is scored and your saved game is never touched.
        </p>
      </div>
      <div className="row">
        <Link className="btn" to="/sandbox/circuit">
          <Cpu size={16} /> Circuit lab
        </Link>
        <Link className="btn" to="/sandbox/automata">
          <Workflow size={16} /> Automata lab
        </Link>
      </div>
      <div className="row" role="group" aria-label="Filter by topic">
        <button className="btn btn--sm" aria-pressed={topic === 'all'} onClick={() => setTopic('all')}>
          All ({ALL_CHALLENGES.length})
        </button>
        {topics.map((t) => (
          <button key={t} className="btn btn--sm" aria-pressed={topic === t} onClick={() => setTopic(t)}>
            {TOPIC_LABEL[t]}
          </button>
        ))}
      </div>
      <div style={{ maxWidth: 360 }}>
        <label htmlFor="q">Search</label>
        <input
          id="q"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. adder, route, NFA"
        />
      </div>
      <ul
        className="challenge-list"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}
      >
        {list.map((c) => (
          <li key={c.id}>
            <Link className="cl-row" to={`/practice/${c.id}`}>
              <span className="cl-num mono">{String(c.number).padStart(2, '0')}</span>
              <span className="cl-main">
                <strong>{c.title}</strong>
                <span className="small muted">
                  {TOPIC_LABEL[c.topic]} · {'★'.repeat(c.difficulty)}
                  {c.bonus ? ' · bonus' : ` · act ${c.act}`}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="muted">No challenges match.</p>}
    </div>
  );
}
