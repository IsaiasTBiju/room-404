import { useEffect, useMemo, useState } from 'react';
import type { RunnerProps } from '@/components/game/runnerTypes';
import type { PixelSpec } from '@/types/challenge';
import {
  type Grid,
  type Rgb,
  NAMED_COLOURS,
  blankGrid,
  channelToBinary,
  cloneGrid,
  clampChannel,
  describeRgb,
  diffCount,
  gridToRows,
  invertRow,
  levelOf,
  rgbEqual,
  rgbToHex,
  rgbWithin,
  rowsToGrid,
  stringToRow,
  toggleRow,
  binaryChannel,
} from '@/engines/pixels/pixels';
import { generateDecode, generatePaint, generateRgbDecode, generateRgbMix } from '@/generators/simple';
import { sfx } from '@/services/audio';
import { Feedback, Stepper } from '../common';
import { PixelGrid } from './PixelGrid';

type Sub<K extends PixelSpec['kind']> = RunnerProps<PixelSpec> & { spec: Extract<PixelSpec, { kind: K }> };

export default function PixelRunner(props: RunnerProps<PixelSpec>) {
  const spec = props.challenge.spec;
  switch (spec.kind) {
    case 'paint':
      return <Paint {...props} spec={spec} />;
    case 'decode':
      return <Decode {...props} />;
    case 'rgbMix':
      return <RgbMix {...props} />;
    case 'rgbDecode':
      return <RgbDecode {...props} />;
  }
}

/** Restore a saved grid (untrusted) or return a blank one. */
function restoreGrid(draft: unknown, size: number): Grid {
  if (draft && typeof draft === 'object' && Array.isArray((draft as { rows?: unknown }).rows)) {
    const rows = (draft as { rows: unknown[] }).rows;
    if (rows.every((r) => typeof r === 'string')) {
      const g = rowsToGrid(rows as string[], size);
      if (g) return g;
    }
  }
  return blankGrid(size);
}

function usePaintGrid(size: number, draft: unknown, saveDraft: (d: unknown) => void) {
  const [grid, setGrid] = useState<Grid>(() => restoreGrid(draft, size));
  useEffect(() => {
    saveDraft({ rows: gridToRows(grid) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid]);
  const paint = (x: number, y: number, v: 0 | 1) =>
    setGrid((g) => {
      if (g[y]![x] === v) return g;
      const n = cloneGrid(g);
      n[y]![x] = v;
      return n;
    });
  return { grid, setGrid, paint };
}

/* ============================================================ paint (c05) */

function Paint({ seed, draft, saveDraft, onComplete, spec }: Sub<'paint'>) {
  const inst = useMemo(() => generatePaint(seed, spec.size, spec.icons), [seed, spec.size, spec.icons]);
  const { grid, setGrid, paint } = usePaintGrid(inst.size, draft, saveDraft);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [showDiff, setShowDiff] = useState(false);
  const [finished, setFinished] = useState(false);

  const check = () => {
    const d = diffCount(grid, inst.target);
    if (d === 0) {
      sfx.success();
      setFinished(true);
      setShowDiff(false);
      setMsg({ kind: 'ok', text: 'The picture matches the backup. Display restored.' });
      onComplete();
    } else {
      sfx.error();
      setShowDiff(true);
      setMsg({ kind: 'bad', text: `${d} pixel${d === 1 ? ' is' : 's are'} different from the backup picture. Differences are outlined.` });
    }
  };

  return (
    <div className="stack">
      <div className="row" style={{ gap: 32, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <figure className="px-figure">
          <PixelGrid grid={inst.target} label="Backup picture" cell={32} />
          <figcaption>Backup picture</figcaption>
        </figure>
        <figure className="px-figure">
          <PixelGrid
            grid={grid}
            label="Your display. Toggle pixels."
            onPaint={finished ? undefined : (x, y, v) => { setShowDiff(false); paint(x, y, v); }}
            cell={56}
            mismatch={showDiff ? inst.target : null}
          />
          <figcaption>Your display</figcaption>
        </figure>
        <div>
          <p className="hud-label" style={{ margin: '0 0 4px' }}>Your grid as binary</p>
          <ol className="byte-list byte-list--col mono" aria-label="Binary rows">
            {gridToRows(grid).map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ol>
        </div>
      </div>
      <div className="row">
        <button className="btn btn--primary" onClick={check} disabled={finished}>
          Check picture
        </button>
        <button className="btn" onClick={() => { setGrid(blankGrid(inst.size)); setShowDiff(false); }} disabled={finished}>
          Clear
        </button>
      </div>
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}

/* ============================================================ decode (c36) */

function RowInput({ y, grid, size, onRow, disabled }: { y: number; grid: Grid; size: number; onRow: (y: number, row: (0 | 1)[]) => void; disabled?: boolean }) {
  const text = gridToRows(grid)[y]!;
  const [local, setLocal] = useState(text);
  useEffect(() => setLocal(text), [text]);
  const valid = stringToRow(local, size) !== null;
  return (
    <input
      type="text"
      className={`mono row-input${valid || local === '' ? '' : ' is-invalid'}`}
      value={local}
      maxLength={size}
      inputMode="numeric"
      aria-label={`Row ${y + 1} bits`}
      aria-invalid={!valid}
      disabled={disabled}
      onChange={(e) => {
        const v = e.target.value.replace(/[^01]/g, '').slice(0, size);
        setLocal(v);
        const row = stringToRow(v, size);
        if (row) onRow(y, row);
      }}
    />
  );
}

function Decode({ seed, draft, saveDraft, onComplete }: RunnerProps<PixelSpec>) {
  const inst = useMemo(() => generateDecode(seed), [seed]);
  const target = useMemo(() => rowsToGrid(inst.rows, 8)!, [inst.rows]);
  const { grid, setGrid, paint } = usePaintGrid(8, draft, saveDraft);
  const [digit, setDigit] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const setRow = (y: number, row: (0 | 1)[]) => setGrid((g) => { const n = cloneGrid(g); n[y] = row; return n; });

  const check = () => {
    const d = diffCount(grid, target);
    if (d > 0) {
      sfx.error();
      setMsg({ kind: 'bad', text: `The picture is not rebuilt yet: ${d} pixel${d === 1 ? ' differs' : 's differ'} from the stored data. Compare each row with its bits.` });
      return;
    }
    if (digit !== inst.digit) {
      sfx.error();
      setMsg({ kind: 'bad', text: digit ? 'The picture is rebuilt, but that is not the digit it shows. Look at the picture.' : 'The picture is rebuilt. Now type the digit it shows.' });
      return;
    }
    sfx.success();
    setFinished(true);
    setMsg({ kind: 'ok', text: `Image restored. The access digit is ${inst.digit}.` });
    onComplete();
  };

  return (
    <div className="stack">
      <div className="row" style={{ gap: 32, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div>
          <p className="hud-label" style={{ margin: '0 0 4px' }}>Stored data (row by row)</p>
          <ol className="byte-list byte-list--col mono" aria-label="Stored image rows">
            {inst.rows.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ol>
        </div>
        <div>
          <p className="hud-label" style={{ margin: '0 0 4px' }}>Display</p>
          <div className="decode-board">
            <PixelGrid grid={grid} label="Display grid. Toggle pixels." onPaint={finished ? undefined : paint} cell={34} />
            <div className="decode-rows">
              {grid.map((_, y) => (
                <div key={y} className="decode-row">
                  <RowInput y={y} grid={grid} size={8} onRow={setRow} disabled={finished} />
                  <button className="btn btn--sm" disabled={finished} onClick={() => setGrid((g) => toggleRow(g, y, 1))} aria-label={`Fill row ${y + 1}`}>Fill</button>
                  <button className="btn btn--sm" disabled={finished} onClick={() => setGrid((g) => toggleRow(g, y, 0))} aria-label={`Clear row ${y + 1}`}>Clear</button>
                  <button className="btn btn--sm" disabled={finished} onClick={() => setGrid((g) => invertRow(g, y))} aria-label={`Invert row ${y + 1}`}>Invert</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div style={{ maxWidth: 220 }}>
        <label htmlFor="digit">Digit shown by the picture</label>
        <input id="digit" type="text" inputMode="numeric" className="mono" value={digit} maxLength={1} onChange={(e) => setDigit(e.target.value.replace(/[^\d]/g, ''))} disabled={finished} />
      </div>
      <div>
        <button className="btn btn--primary" onClick={check} disabled={finished}>
          Check image and digit
        </button>
      </div>
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}

/* ============================================================ colour controls */

function RgbControls({ value, onChange, showBinary, disabled }: { value: Rgb; onChange: (c: Rgb) => void; showBinary?: boolean; disabled?: boolean }) {
  const chans: { k: 'r' | 'g' | 'b'; name: string }[] = [
    { k: 'r', name: 'Red' },
    { k: 'g', name: 'Green' },
    { k: 'b', name: 'Blue' },
  ];
  return (
    <div className="rgb-controls" role="group" aria-label="Colour controls">
      {chans.map(({ k, name }) => (
        <div key={k} className="rgb-row">
          <label htmlFor={`rgb-${k}`}>{name}</label>
          <input id={`rgb-${k}`} type="range" min={0} max={255} value={value[k]} disabled={disabled} onChange={(e) => onChange({ ...value, [k]: Number(e.target.value) })} aria-valuetext={`${value[k]}, ${levelOf(value[k])}`} />
          <input
            type="number"
            className="mono rgb-num"
            min={0}
            max={255}
            value={value[k]}
            disabled={disabled}
            aria-label={`${name} value`}
            onChange={(e) => onChange({ ...value, [k]: clampChannel(Number(e.target.value)) })}
          />
          <span className="rgb-level muted">{levelOf(value[k])}</span>
          {showBinary && <span className="mono muted">{channelToBinary(value[k])}</span>}
        </div>
      ))}
    </div>
  );
}

function Swatch({ colour, label, size = 96 }: { colour: Rgb; label: string; size?: number }) {
  return <div className="swatch" role="img" aria-label={`${label}: ${describeRgb(colour)}`} style={{ background: rgbToHex(colour), width: size, height: size }} />;
}

/* ============================================================ rgbMix (c21) */

function RgbMix({ seed, onComplete }: RunnerProps<PixelSpec>) {
  const rounds = useMemo(() => generateRgbMix(seed), [seed]);
  const [idx, setIdx] = useState(0);
  const [colour, setColour] = useState<Rgb>({ r: 0, g: 0, b: 0 });
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const round = rounds[idx]!;

  const check = () => {
    const ok =
      round.type === 'numbers'
        ? rgbEqual(colour, round.target)
        : round.type === 'named'
          ? rgbWithin(colour, NAMED_COLOURS[round.name]!, 10)
          : rgbWithin(colour, round.target, round.tolerance);
    if (ok) {
      sfx.success();
      if (idx + 1 >= rounds.length) {
        setFinished(true);
        setMsg({ kind: 'ok', text: 'All colours recovered.' });
        onComplete();
      } else {
        setIdx(idx + 1);
        setColour({ r: 0, g: 0, b: 0 });
        setMsg({ kind: 'ok', text: 'Colour matched. Next round.' });
      }
    } else {
      sfx.error();
      setMsg({
        kind: 'bad',
        text:
          round.type === 'named'
            ? `That mix gives ${describeRgb(colour)}. Which lights does ${round.name} need?`
            : 'Not yet. Compare each channel with the target and adjust the one that is furthest away.',
      });
    }
  };

  return (
    <div className="stack">
      <Stepper steps={rounds.map((_, i) => `Colour ${i + 1}`)} current={finished ? rounds.length : idx} />
      {round.type === 'numbers' && (
        <p style={{ margin: 0 }}>
          Set the controls to <strong className="mono">R {round.target.r}, G {round.target.g}, B {round.target.b}</strong>.
        </p>
      )}
      {round.type === 'named' && (
        <p style={{ margin: 0 }}>
          Mix the colour <strong>{round.name}</strong> using light.
        </p>
      )}
      {round.type === 'swatch' && <p style={{ margin: 0 }}>Match the target swatch as closely as you can. Small differences are allowed.</p>}
      <div className="row" style={{ gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {round.type === 'swatch' && (
          <figure className="px-figure">
            <Swatch colour={round.target} label="Target colour" />
            <figcaption>Target</figcaption>
          </figure>
        )}
        <figure className="px-figure">
          <Swatch colour={colour} label="Your colour" />
          <figcaption>Your colour</figcaption>
        </figure>
        <RgbControls value={colour} onChange={setColour} disabled={finished} />
      </div>
      <div>
        <button className="btn btn--primary" onClick={check} disabled={finished}>
          Check colour
        </button>
      </div>
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}

/* ============================================================ rgbDecode (c46) */

function RgbDecode({ seed, onComplete }: RunnerProps<PixelSpec>) {
  const inst = useMemo(() => generateRgbDecode(seed), [seed]);
  const target: Rgb = useMemo(() => ({ r: binaryChannel(inst.bits.r), g: binaryChannel(inst.bits.g), b: binaryChannel(inst.bits.b) }), [inst]);
  const [colour, setColour] = useState<Rgb>({ r: 0, g: 0, b: 0 });
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [finished, setFinished] = useState(false);

  const check = () => {
    if (rgbEqual(colour, target)) {
      sfx.success();
      setFinished(true);
      setMsg({ kind: 'ok', text: 'Colour decoded correctly.' });
      onComplete();
    } else {
      sfx.error();
      const wrong = (['r', 'g', 'b'] as const).filter((k) => colour[k] !== target[k]).map((k) => ({ r: 'red', g: 'green', b: 'blue' })[k]);
      setMsg({ kind: 'bad', text: `The ${wrong.join(' and ')} channel${wrong.length > 1 ? 's do' : ' does'} not match its binary code yet. Convert each 8-bit group to decimal with the weights 128, 64, 32, 16, 8, 4, 2, 1.` });
    }
  };

  return (
    <div className="stack">
      <p style={{ margin: 0 }}>The sensor sent a colour as three 8-bit numbers.</p>
      <dl className="rgb-bits mono">
        <div><dt>Red</dt><dd>{inst.bits.r}</dd></div>
        <div><dt>Green</dt><dd>{inst.bits.g}</dd></div>
        <div><dt>Blue</dt><dd>{inst.bits.b}</dd></div>
      </dl>
      <div className="row" style={{ gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <figure className="px-figure">
          <Swatch colour={colour} label="Your colour" />
          <figcaption>Your colour</figcaption>
        </figure>
        <RgbControls value={colour} onChange={setColour} disabled={finished} />
      </div>
      <div>
        <button className="btn btn--primary" onClick={check} disabled={finished}>
          Check colour
        </button>
      </div>
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
      {finished && <p className="muted">Decoded values: {target.r}, {target.g}, {target.b}</p>}
    </div>
  );
}