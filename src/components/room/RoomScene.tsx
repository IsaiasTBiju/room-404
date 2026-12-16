import type { KeyboardEvent } from 'react';
import type { SystemId } from '@/types/challenge';
import type { SystemProgress } from '@/stores/progress';

export const SYSTEM_LABEL: Record<SystemId, string> = {
  power: 'Power control panel',
  terminal: 'Central computer',
  display: 'Display terminal',
  archive: 'File archive',
  network: 'Network terminal',
  workstation: 'Engineering workstation',
  auth: 'Authentication terminal',
  exit: 'Exit door',
};

interface Props {
  progress: Record<SystemId, SystemProgress>;
  locked: Partial<Record<SystemId, boolean>>;
  overall: number;
  exitOpen: boolean;
  selected: SystemId | null;
  onSelect: (id: SystemId) => void;
  highlight?: SystemId | null;
}

type State = 'locked' | 'broken' | 'partial' | 'done';

function stateOf(p: SystemProgress, locked: boolean): State {
  if (p.total > 0 && p.done === p.total) return 'done';
  if (locked && p.done === 0) return 'locked';
  if (p.done > 0) return 'partial';
  return 'broken';
}

const STATE_TEXT: Record<State, string> = {
  locked: 'locked',
  broken: 'damaged',
  partial: 'partly restored',
  done: 'fully restored',
};

function Leds({
  x,
  y,
  count,
  lit,
  cols = 6,
}: {
  x: number;
  y: number;
  count: number;
  lit: number;
  cols?: number;
}) {
  return (
    <g>
      {Array.from({ length: count }, (_, i) => (
        <circle
          key={i}
          cx={x + (i % cols) * 16}
          cy={y + Math.floor(i / cols) * 16}
          r={4.5}
          className={i < lit ? 'led led--on' : 'led'}
        />
      ))}
    </g>
  );
}

export function RoomScene({ progress, locked, overall, exitOpen, selected, onSelect, highlight }: Props) {
  const st = (id: SystemId) => stateOf(progress[id], !!locked[id]);
  const lit = (id: SystemId, count: number) => Math.round(progress[id].fraction * count);
  const power = progress.power.fraction;
  const lamps = [0.15, 0.4, 0.65, 0.9].map((t) => power >= t || overall >= t);

  const obj = (id: SystemId) => ({
    className: `obj obj--${st(id)}${selected === id ? ' obj--selected' : ''}${highlight === id ? ' obj--next' : ''}`,
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': `${SYSTEM_LABEL[id]}: ${STATE_TEXT[st(id)]}, ${progress[id].done} of ${progress[id].total} challenges done`,
    'aria-pressed': selected === id,
    onClick: () => onSelect(id),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect(id);
      }
    },
  });

  const darkness = 0.4 * (1 - Math.pow(overall, 0.7));

  return (
    <svg
      viewBox="0 0 1000 540"
      className="room-scene"
      role="group"
      aria-label="The malfunctioning computer room"
    >
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#111b33" />
          <stop offset="1" stopColor="#0b1224" />
        </linearGradient>
        <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d1528" />
          <stop offset="1" stopColor="#070b15" />
        </linearGradient>
        <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bff4ff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#bff4ff" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="1000" height="540" fill="url(#wall)" />
      {/* wall panel seams */}
      <g stroke="#1a2745" strokeWidth="2">
        {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="330" />
        ))}
        <line x1="0" y1="60" x2="1000" y2="60" />
      </g>
      <rect y="330" width="1000" height="210" fill="url(#floor)" />
      <line x1="0" y1="330" x2="1000" y2="330" stroke="#2a3a63" strokeWidth="3" />

      {/* ceiling lamps */}
      {lamps.map((on, i) => {
        const x = 130 + i * 250;
        return (
          <g key={i}>
            {on && (
              <polygon
                points={`${x - 28},34 ${x + 28},34 ${x + 90},330 ${x - 90},330`}
                fill="url(#cone)"
                className="lamp-cone"
              />
            )}
            <rect x={x - 32} y="18" width="64" height="16" rx="3" className={on ? 'lamp lamp--on' : 'lamp'} />
          </g>
        );
      })}

      {/* cables on the floor */}
      <g fill="none" strokeWidth="3" stroke="#24345a">
        <path d="M200 470 C 300 520, 420 450, 540 480" />
        <path d="M160 330 V 400" />
        <path d="M860 330 V 400 C 860 450, 700 500, 560 495" />
      </g>

      {/* ---------- power panel ---------- */}
      <g {...obj('power')}>
        <rect x="30" y="110" width="180" height="210" rx="6" className="body" />
        <rect x="44" y="124" width="152" height="46" rx="3" className="screen" />
        <text x="120" y="153" textAnchor="middle" className="screen-text">
          {progress.power.fraction === 0 ? 'NO POWER' : `${Math.round(progress.power.fraction * 100)}%`}
        </text>
        <Leds x={52} y={192} count={12} lit={lit('power', 12)} />
        <g className="levers">
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={56 + i * 46} y="236" width="12" height="54" rx="3" className="slot" />
              <rect
                x={52 + i * 46}
                y={progress.power.fraction > i / 3 ? 240 : 268}
                width="20"
                height="16"
                rx="3"
                className="knob"
              />
            </g>
          ))}
        </g>
        <text x="120" y="338" textAnchor="middle" className="label">
          POWER
        </text>
      </g>

      {/* ---------- archive ---------- */}
      <g {...obj('archive')}>
        <rect x="240" y="150" width="140" height="170" rx="4" className="body" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <rect x="250" y={160 + i * 40} width="120" height="32" rx="3" className="drawer" />
            <rect
              x="296"
              y={171 + i * 40}
              width="28"
              height="8"
              rx="2"
              className={progress.archive.fraction * 4 > i ? 'handle handle--on' : 'handle'}
            />
          </g>
        ))}
        <text x="310" y="338" textAnchor="middle" className="label">
          ARCHIVE
        </text>
      </g>

      {/* ---------- central terminal ---------- */}
      <g {...obj('terminal')}>
        <rect x="410" y="90" width="210" height="150" rx="8" className="body" />
        <rect x="424" y="104" width="182" height="122" rx="4" className="screen" />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect
            key={i}
            x="436"
            y={116 + i * 20}
            width={
              (progress.terminal.fraction > 0 ? 60 + ((i * 37) % 90) : 20) *
              (progress.terminal.fraction > 0 ? 1 : 0.5)
            }
            height="7"
            rx="2"
            className={progress.terminal.fraction > 0 ? 'line-on' : 'line-off'}
          />
        ))}
        <rect x="498" y="240" width="26" height="30" className="body" />
        <rect x="470" y="268" width="82" height="12" rx="4" className="body" />
        <text x="515" y="306" textAnchor="middle" className="label">
          COMPUTER
        </text>
      </g>

      {/* ---------- display terminal ---------- */}
      <g {...obj('display')}>
        <rect x="650" y="120" width="150" height="140" rx="6" className="body" />
        <rect x="662" y="132" width="126" height="106" rx="3" className="screen" />
        {progress.display.fraction === 0 ? (
          <g className="static">
            {Array.from({ length: 36 }, (_, i) => (
              <rect
                key={i}
                x={666 + (i % 9) * 13.5}
                y={136 + Math.floor(i / 9) * 25}
                width="9"
                height="9"
                fill={(i * 7) % 3 === 0 ? '#41507a' : '#1d2845'}
              />
            ))}
          </g>
        ) : (
          <g>
            {[
              '..XXXX..',
              '.X....X.',
              'X.X..X.X',
              'X......X',
              'X.X..X.X',
              'X..XX..X',
              '.X....X.',
              '..XXXX..',
            ].map((row, y) =>
              [...row].map((c, x) =>
                c === 'X' ? (
                  <rect
                    key={`${x}${y}`}
                    x={684 + x * 10}
                    y={146 + y * 10.5}
                    width="9"
                    height="9"
                    className={progress.display.fraction >= 1 ? 'px px--done' : 'px'}
                  />
                ) : null,
              ),
            )}
          </g>
        )}
        <text x="725" y="282" textAnchor="middle" className="label">
          DISPLAY
        </text>
      </g>

      {/* ---------- network terminal ---------- */}
      <g {...obj('network')}>
        <rect x="830" y="100" width="150" height="210" rx="6" className="body" />
        <rect x="842" y="112" width="126" height="130" rx="3" className="screen" />
        {(() => {
          const pts = [
            [860, 140],
            [925, 128],
            [950, 180],
            [885, 205],
            [920, 225],
          ] as const;
          const edges = [
            [0, 1],
            [1, 2],
            [0, 3],
            [3, 4],
            [2, 4],
            [1, 3],
          ] as const;
          const up = Math.round(progress.network.fraction * edges.length);
          return (
            <g>
              {edges.map(([a, b], i) => (
                <line
                  key={i}
                  x1={pts[a][0]}
                  y1={pts[a][1]}
                  x2={pts[b][0]}
                  y2={pts[b][1]}
                  className={i < up ? 'edge edge--on' : 'edge'}
                />
              ))}
              {pts.map(([x, y], i) => (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r="6"
                  className={progress.network.fraction > 0 ? 'node node--on' : 'node'}
                />
              ))}
            </g>
          );
        })()}
        <Leds x={846} y={262} count={6} lit={lit('network', 6)} />
        <text x="905" y="332" textAnchor="middle" className="label">
          NETWORK
        </text>
      </g>

      {/* ---------- workstation ---------- */}
      <g {...obj('workstation')}>
        <rect x="40" y="410" width="250" height="20" rx="3" className="body" />
        <rect x="52" y="430" width="10" height="70" className="body" />
        <rect x="268" y="430" width="10" height="70" className="body" />
        <rect x="80" y="350" width="120" height="56" rx="4" className="body" />
        <rect x="88" y="357" width="104" height="42" rx="2" className="screen" />
        <path
          d="M100 392 h18 v-20 h12 M130 380 h8 M150 392 h30 M150 372 h30"
          className={progress.workstation.fraction > 0 ? 'trace trace--on' : 'trace'}
        />
        <rect x="215" y="384" width="56" height="26" rx="3" className="body" />
        <Leds x={224} y={397} count={4} lit={lit('workstation', 4)} cols={4} />
        <text x="165" y="527" textAnchor="middle" className="label">
          WORKSTATION
        </text>
      </g>

      {/* ---------- authentication terminal ---------- */}
      <g {...obj('auth')}>
        <rect x="340" y="370" width="190" height="130" rx="6" className="body" />
        <rect x="354" y="382" width="162" height="40" rx="3" className="screen" />
        <text x="435" y="409" textAnchor="middle" className="screen-text">
          {progress.auth.fraction === 0 ? 'LOCKED' : progress.auth.fraction >= 1 ? 'AUTH OK' : 'AUTH...'}
        </text>
        {Array.from({ length: 9 }, (_, i) => (
          <rect
            key={i}
            x={380 + (i % 3) * 38}
            y={432 + Math.floor(i / 3) * 20}
            width="30"
            height="14"
            rx="3"
            className={i < lit('auth', 9) ? 'key key--on' : 'key'}
          />
        ))}
        <text x="435" y="527" textAnchor="middle" className="label">
          AUTHENTICATION
        </text>
      </g>

      {/* ---------- exit door ---------- */}
      <g {...obj('exit')}>
        <rect x="700" y="340" width="260" height="170" rx="4" className="body" />
        <rect x="716" y="352" width="228" height="158" className={exitOpen ? 'door door--open' : 'door'} />
        {exitOpen ? (
          <g>
            <rect x="716" y="352" width="228" height="158" className="exit-light" />
            <text x="830" y="440" textAnchor="middle" className="exit-text">
              EXIT
            </text>
          </g>
        ) : (
          <g>
            <line x1="830" y1="352" x2="830" y2="510" className="seam" />
            <rect x="806" y="420" width="48" height="30" rx="4" className="screen" />
            <text x="830" y="441" textAnchor="middle" className="screen-text">
              {Math.round(overall * 100)}%
            </text>
          </g>
        )}
        {Array.from({ length: 10 }, (_, i) => (
          <rect
            key={i}
            x={716 + i * 22.8}
            y="332"
            width="18"
            height="6"
            rx="2"
            className={i < Math.round(overall * 10) ? 'seg seg--on' : 'seg'}
          />
        ))}
        <text x="830" y="527" textAnchor="middle" className="label">
          EXIT
        </text>
      </g>

      {/* ambient darkness: lifts as the room is restored */}
      <rect
        width="1000"
        height="540"
        fill="#02050d"
        opacity={darkness}
        pointerEvents="none"
        className="darkness"
      />
    </svg>
  );
}
