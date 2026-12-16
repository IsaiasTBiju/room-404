import { useMemo, useState } from 'react';
import type { RunnerProps } from '@/components/game/runnerTypes';
import type { BinarySpec } from '@/types/challenge';
import {
  type Bit,
  addBinary,
  asciiReference,
  bitsToString,
  bitsToValue,
  decodeAscii,
  valueToBits,
  weights,
} from '@/engines/binary/binary';
import { generateAdd, generateAscii, generateConvert, generateOverflow, generateSetValue } from '@/generators/simple';
import { sfx } from '@/services/audio';
import { Feedback, Stepper } from '../common';

type Sub<K extends BinarySpec['kind']> = RunnerProps<BinarySpec> & { spec: Extract<BinarySpec, { kind: K }> };

export default function BinaryRunner(props: RunnerProps<BinarySpec>) {
  const spec = props.challenge.spec;
  switch (spec.kind) {
    case 'setValue':
      return <SetValue {...props} spec={spec} />;
    case 'convert':
      return <Convert {...props} spec={spec} />;
    case 'add':
      return <Add {...props} />;
    case 'overflow':
      return <Overflow {...props} spec={spec} />;
    case 'ascii':
      return <Ascii {...props} spec={spec} />;
  }
}

/* ============================================================ shared */

function BitRow({
  bits,
  setBit,
  showWeights = true,
  showContrib = false,
  label,
  readOnly,
}: {
  bits: readonly Bit[];
  setBit?: (i: number, v: Bit) => void;
  showWeights?: boolean;
  showContrib?: boolean;
  label: string;
  readOnly?: boolean;
}) {
  const w = weights(bits.length);
  return (
    <div className="bit-row" role="group" aria-label={label}>
      {bits.map((b, i) => (
        <div key={i} className="bit-col">
          {showWeights && <span className="bit-weight mono">{w[i]}</span>}
          {readOnly ? (
            <div className={`bit-fixed${b ? ' bit-fixed--on' : ''}`} aria-label={`bit ${i + 1}: ${b}`}>
              {b}
            </div>
          ) : (
            <button className="switch bit-switch" aria-pressed={b === 1} aria-label={`${showWeights ? `weight ${w[i]}` : `bit ${i + 1}`}, currently ${b}`} onClick={() => setBit?.(i, (b ^ 1) as Bit)}>
              {b}
            </button>
          )}
          {showContrib && <span className="bit-contrib mono muted">{b ? `+${w[i]}` : '+0'}</span>}
        </div>
      ))}
    </div>
  );
}

function useBits(width: number) {
  const [bits, setBits] = useState<Bit[]>(() => Array<Bit>(width).fill(0));
  return { bits, setBit: (i: number, v: Bit) => setBits((cur) => cur.map((x, j) => (j === i ? v : x))), reset: () => setBits(Array<Bit>(width).fill(0)) };
}

/* ============================================================ setValue (c04) */

function SetValue({ seed, onComplete, spec }: Sub<'setValue'>) {
  const target = useMemo(() => generateSetValue(seed, spec.min, spec.max), [seed, spec.min, spec.max]);
  const { bits, setBit } = useBits(spec.width);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const value = bitsToValue(bits);
  const w = weights(spec.width);
  const sumText = bits.some((b) => b) ? bits.map((b, i) => (b ? w[i] : null)).filter((x) => x !== null).join(' + ') : '0';

  const check = () => {
    if (value === target) {
      sfx.success();
      setFinished(true);
      setMsg({ kind: 'ok', text: `The register shows ${target}. Power routing is stable.` });
      onComplete();
    } else {
      sfx.error();
      setMsg({ kind: 'bad', text: `The register shows ${value}, but the target is ${target}. You need ${value < target ? target - value + ' more' : value - target + ' less'}.` });
    }
  };

  return (
    <div className="stack">
      <div className="row" style={{ gap: 24 }}>
        <div className="register-box" aria-live="polite">
          <span className="hud-label">Target</span>
          <span className="register-value">{target}</span>
        </div>
        <div className="register-box register-box--live">
          <span className="hud-label">Register</span>
          <span className="register-value">{value}</span>
        </div>
      </div>
      <BitRow bits={bits} setBit={finished ? undefined : setBit} label="Register switches" showContrib readOnly={finished} />
      <p className="mono muted" style={{ margin: 0 }}>
        {sumText} = {value}
      </p>
      <div>
        <button className="btn btn--primary" onClick={check} disabled={finished}>
          Lock in the register
        </button>
      </div>
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}

/* ============================================================ convert (c12) */

function Convert({ seed, onComplete, spec }: Sub<'convert'>) {
  const rounds = useMemo(() => generateConvert(seed, spec.rounds), [seed, spec.rounds]);
  const [idx, setIdx] = useState(0);
  const round = rounds[idx]!;
  const { bits, setBit, reset } = useBits(8);
  const [typed, setTyped] = useState('');
  const [helper, setHelper] = useState(true);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const fixedBits = useMemo(() => valueToBits(round.value, 8), [round.value]);
  const showWeights = helper || round.showWeights;

  const check = () => {
    let ok: boolean;
    let detail: string;
    if (round.direction === 'toBinary') {
      const v = bitsToValue(bits);
      ok = v === round.value;
      detail = `Your switches make ${v}, not ${round.value}.`;
    } else {
      const n = typed.trim() === '' ? NaN : Number(typed);
      ok = n === round.value;
      detail = Number.isFinite(n) ? `${bitsToString(fixedBits)} is not ${n}. Add the weights of the switches that are on.` : 'Type a whole number first.';
    }
    if (ok) {
      sfx.success();
      if (idx + 1 >= rounds.length) {
        setFinished(true);
        setMsg({ kind: 'ok', text: 'All conversions correct.' });
        onComplete();
      } else {
        setIdx(idx + 1);
        reset();
        setTyped('');
        setMsg({ kind: 'ok', text: 'Correct! Next conversion.' });
      }
    } else {
      sfx.error();
      setMsg({ kind: 'bad', text: detail });
    }
  };

  return (
    <div className="stack">
      <Stepper steps={rounds.map((_, i) => `Round ${i + 1}`)} current={finished ? rounds.length : idx} />
      {round.direction === 'toBinary' ? (
        <>
          <p style={{ margin: 0 }}>
            Convert <strong className="mono" style={{ fontSize: '1.4rem' }}>{round.value}</strong> to 8-bit binary by setting the switches.
          </p>
          <BitRow bits={bits} setBit={finished ? undefined : setBit} label="Eight bit switches" showWeights={showWeights} showContrib={showWeights} readOnly={finished} />
          <p className="mono muted" style={{ margin: 0 }}>
            Current value: {bitsToValue(bits)} ({bitsToString(bits)})
          </p>
        </>
      ) : (
        <>
          <p style={{ margin: 0 }}>What is this 8-bit binary number in decimal?</p>
          <BitRow bits={fixedBits} label="Binary number" showWeights={showWeights} readOnly />
          <div style={{ maxWidth: 200 }}>
            <label htmlFor="dec">Decimal value</label>
            <input id="dec" type="text" inputMode="numeric" className="mono" value={typed} onChange={(e) => setTyped(e.target.value.replace(/[^\d]/g, '').slice(0, 3))} />
          </div>
        </>
      )}
      <div className="row">
        <button className="btn btn--primary" onClick={check} disabled={finished}>
          Check
        </button>
        <button className="btn btn--sm" aria-pressed={showWeights} onClick={() => setHelper(!helper)} disabled={round.showWeights && helper}>
          Weights helper: {showWeights ? 'on' : 'off'}
        </button>
      </div>
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}

/* ============================================================ add (c28) */

function Add({ seed, onComplete }: RunnerProps<BinarySpec>) {
  const inst = useMemo(() => generateAdd(seed), [seed]);
  const A = useMemo(() => valueToBits(inst.a, 4), [inst.a]);
  const B = useMemo(() => valueToBits(inst.b, 4), [inst.b]);
  const truth = useMemo(() => addBinary(inst.a, inst.b, 4), [inst.a, inst.b]);
  const carry = useBits(3);
  const sum = useBits(4);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const w = weights(4);

  const check = () => {
    // go from the rightmost column to the left, so the first reported problem is the earliest one
    for (let col = 3; col >= 0; col--) {
      if (sum.bits[col] !== truth.sumBits[col]) {
        sfx.error();
        setMsg({
          kind: 'bad',
          text: `Check the sum digit in the ${w[col]}s column: add the two digits and any carry written above, then keep only the right-hand digit.`,
        });
        return;
      }
      if (col >= 1) {
        const mine = carry.bits[col - 1];
        if (mine !== truth.carries[col]) {
          sfx.error();
          setMsg({
            kind: 'bad',
            text: `Check the carry after the ${w[col]}s column. It belongs above the ${w[col - 1]}s column. A carry happens when the column adds up to 2 or more.`,
          });
          return;
        }
      }
    }
    sfx.success();
    setFinished(true);
    setMsg({ kind: 'ok', text: `Correct: ${inst.a} + ${inst.b} = ${inst.a + inst.b}, and it fits in four bits.` });
    onComplete();
  };

  const cell = (b: Bit | string, key: string, cls = '') => (
    <div key={key} className={`add-cell ${cls}`}>
      {b}
    </div>
  );

  return (
    <div className="stack">
      <p style={{ margin: 0 }}>
        Add <strong className="mono">{bitsToString(A)}</strong> ({inst.a}) and <strong className="mono">{bitsToString(B)}</strong> ({inst.b}) in binary.
      </p>
      <div className="add-grid" role="group" aria-label="Binary addition worksheet">
        <div className="add-label">carry</div>
        {[0, 1, 2].map((i) => (
          <button key={i} className="switch bit-switch add-cell" aria-pressed={carry.bits[i] === 1} aria-label={`Carry into the ${w[i]}s column, currently ${carry.bits[i]}`} onClick={() => !finished && carry.setBit(i, (carry.bits[i]! ^ 1) as Bit)}>
            {carry.bits[i]}
          </button>
        ))}
        {cell('0', 'c3', 'add-cell--fixed')}
        <div className="add-label">weights</div>
        {w.map((x) => cell(String(x), `w${x}`, 'add-cell--weight'))}
        <div className="add-label"> </div>
        {A.map((b, i) => cell(b, `a${i}`))}
        <div className="add-label">+</div>
        {B.map((b, i) => cell(b, `b${i}`))}
        <div className="add-label">sum</div>
        {sum.bits.map((b, i) => (
          <button key={i} className="switch bit-switch add-cell" aria-pressed={b === 1} aria-label={`Sum digit in the ${w[i]}s column, currently ${b}`} onClick={() => !finished && sum.setBit(i, (b ^ 1) as Bit)}>
            {b}
          </button>
        ))}
      </div>
      <div>
        <button className="btn btn--primary" onClick={check} disabled={finished}>
          Check my addition
        </button>
      </div>
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}

/* ============================================================ overflow (c45) */

function Overflow({ seed, onComplete, spec }: Sub<'overflow'>) {
  const rounds = useMemo(() => generateOverflow(seed, spec.rounds), [seed, spec.rounds]);
  const [idx, setIdx] = useState(0);
  const { bits, setBit, reset } = useBits(4);
  const [overflow, setOverflow] = useState<boolean | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const r = rounds[idx]!;
  const truth = addBinary(r.a, r.b, 4);

  const check = () => {
    if (bitsToValue(bits) !== truth.stored) {
      sfx.error();
      setMsg({ kind: 'bad', text: `The register keeps only 4 bits. Work out ${r.a} + ${r.b} first. If the answer is more than 15, which part is kept?` });
      return;
    }
    if (overflow === null || overflow !== truth.overflow) {
      sfx.error();
      setMsg({ kind: 'bad', text: overflow === null ? 'Say whether the addition overflowed.' : 'The stored bits are right, but think again about the overflow question: does the true sum fit in 0 to 15?' });
      return;
    }
    sfx.success();
    if (idx + 1 >= rounds.length) {
      setFinished(true);
      setMsg({ kind: 'ok', text: 'All predictions correct.' });
      onComplete();
    } else {
      setIdx(idx + 1);
      reset();
      setOverflow(null);
      setMsg({ kind: 'ok', text: `Correct! ${r.a} + ${r.b} = ${r.a + r.b}${truth.overflow ? ', which does not fit, so the register stores ' + truth.stored : ''}.` });
    }
  };

  return (
    <div className="stack">
      <Stepper steps={rounds.map((_, i) => `Addition ${i + 1}`)} current={finished ? rounds.length : idx} />
      <p style={{ margin: 0 }}>
        A 4-bit register adds <strong className="mono">{bitsToString(valueToBits(r.a, 4))}</strong> ({r.a}) and <strong className="mono">{bitsToString(valueToBits(r.b, 4))}</strong> ({r.b}). What does the register store?
      </p>
      <BitRow bits={bits} setBit={finished ? undefined : setBit} label="Stored result" readOnly={finished} />
      <div className="row" role="group" aria-label="Did it overflow?">
        <span>Did the addition overflow?</span>
        <button className="btn btn--sm" aria-pressed={overflow === true} onClick={() => setOverflow(true)}>
          Yes
        </button>
        <button className="btn btn--sm" aria-pressed={overflow === false} onClick={() => setOverflow(false)}>
          No
        </button>
      </div>
      <div>
        <button className="btn btn--primary" onClick={check} disabled={finished}>
          Check
        </button>
      </div>
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}

/* ============================================================ ASCII (c35) */

function Ascii({ seed, onComplete, spec }: Sub<'ascii'>) {
  const inst = useMemo(() => generateAscii(seed, spec.words), [seed, spec.words]);
  const reference = useMemo(() => asciiReference(), []);
  const [text, setText] = useState('');
  const [decimals, setDecimals] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const message = useMemo(() => decodeAscii(inst.bytes), [inst.bytes]);

  const check = () => {
    const guess = text.trim().toUpperCase();
    if (guess === message) {
      sfx.success();
      setFinished(true);
      setMsg({ kind: 'ok', text: `Decoded: ${message}.` });
      onComplete();
    } else {
      sfx.error();
      const right = [...guess].filter((c, i) => c === message[i]).length;
      setMsg({ kind: 'bad', text: guess.length !== message.length ? `The message has ${message.length} characters, one per byte. You typed ${guess.length}.` : `${right} of ${message.length} letters are right. Re-check the others against the table.` });
    }
  };

  return (
    <div className="stack">
      <p style={{ margin: 0 }}>The terminal received {inst.bytes.length} bytes. Each byte is one character.</p>
      <ol className="byte-list">
        {inst.bytes.map((b, i) => (
          <li key={i} className="mono">
            {bitsToString(b)}
            {decimals && <span className="muted"> = {bitsToValue(b)}</span>}
          </li>
        ))}
      </ol>
      <div className="row">
        <button className="btn btn--sm" aria-pressed={decimals} onClick={() => setDecimals(!decimals)}>
          Show decimal values
        </button>
      </div>
      <details open>
        <summary>ASCII reference table</summary>
        <div className="ascii-table" role="table" aria-label="ASCII reference">
          {reference.map((r) => (
            <div key={r.char} role="row" className="ascii-row mono">
              <span role="cell" className="ascii-char">
                {r.char}
              </span>
              <span role="cell">{r.code}</span>
              <span role="cell">{r.bits}</span>
            </div>
          ))}
        </div>
      </details>
      <div style={{ maxWidth: 320 }}>
        <label htmlFor="msg">Decoded message</label>
        <input id="msg" type="text" className="mono" value={text} maxLength={12} onChange={(e) => setText(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} autoComplete="off" />
      </div>
      <div>
        <button className="btn btn--primary" onClick={check} disabled={finished}>
          Check
        </button>
      </div>
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}
