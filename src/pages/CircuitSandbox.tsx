import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ALL_GATES, type Circuit, GATE_INFO } from '@/engines/circuits/model';
import { blankWorkspace } from '@/engines/circuits/template';
import { evaluateTable } from '@/engines/circuits/validate';
import { CircuitEditor } from '@/components/engines/circuits/CircuitEditor';
import { useHistory } from '@/components/engines/circuits/useHistory';
import { TruthTable, type TableRow } from '@/components/engines/common';

export default function CircuitSandbox() {
  const h = useHistory<Circuit>(() => {
    const c = blankWorkspace(['A', 'B'], ['Q']);
    // labs are fully editable
    return { ...c, nodes: c.nodes.map((n) => ({ ...n, locked: undefined })) };
  });
  const [inputs, setInputs] = useState<Record<string, 0 | 1>>({});
  const setInput = useCallback((id: string, v: 0 | 1) => setInputs((cur) => ({ ...cur, [id]: v })), []);

  const ins = h.value.nodes.filter((n) => n.kind === 'INPUT');
  const outs = h.value.nodes.filter((n) => n.kind === 'OUTPUT');
  const inLabels = ins.map((n) => n.label ?? '?');
  const outLabels = outs.map((n) => n.label ?? '?');
  const switchValues = useMemo(
    () => Object.fromEntries(ins.map((n) => [n.id, inputs[n.id] ?? (0 as 0 | 1)])) as Record<string, 0 | 1>,
    [ins, inputs],
  );

  const table = useMemo(() => {
    if (ins.length === 0 || outs.length === 0 || ins.length > 6) return null;
    const ev = evaluateTable(h.value, inLabels, outLabels);
    if (ev.hasCycle || ev.missing.length) return null;
    const rows: TableRow[] = ev.rows.map((r) => ({ inputs: r.inputs, actual: r.actual }));
    return rows;
  }, [h.value, ins.length, outs.length, inLabels, outLabels]);

  return (
    <div className="page page--wide stack">
      <div>
        <h1>Circuit lab</h1>
        <p className="muted" style={{ margin: 0 }}>
          A free workspace: no goals, no score. Add switches, gates and bulbs, wire them up and watch the
          truth table fill itself in. Nothing is saved here.
        </p>
      </div>
      <div className="panel stack">
        <CircuitEditor
          circuit={h.value}
          commit={h.commit}
          undo={h.undo}
          redo={h.redo}
          canUndo={h.canUndo}
          canRedo={h.canRedo}
          inputs={switchValues}
          setInput={setInput}
          toolbox={[...ALL_GATES]}
          canRetype
          freeIO
          height={360}
        />
        <div className="row">
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => h.reset(blankWorkspace(['A', 'B'], ['Q']))}
          >
            Clear workspace
          </button>
        </div>
      </div>
      <div className="grid-2">
        <div className="panel stack">
          <div className="panel-title">Live truth table</div>
          {table ? (
            <TruthTable
              inputs={inLabels}
              outputs={outLabels}
              rows={table}
              caption="Behaviour of your circuit"
            />
          ) : (
            <p className="muted small">
              Connect every gate input, remove any feedback loops and use between one and six switches to see
              the table.
            </p>
          )}
        </div>
        <div className="panel stack">
          <div className="panel-title">Gate reference</div>
          <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
            {ALL_GATES.map((g) => (
              <li key={g}>
                <strong className="mono">{g}</strong>: {GATE_INFO[g].rule}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Link className="btn btn--ghost" to="/practice" style={{ alignSelf: 'flex-start' }}>
        Back to practice
      </Link>
    </div>
  );
}
