import { useRef } from 'react';
import type { Grid } from '@/engines/pixels/pixels';

interface Props {
  grid: Grid;
  label: string;
  /** When provided the grid is editable; called with the cell and the value being painted. */
  onPaint?: (x: number, y: number, value: 0 | 1) => void;
  /** Cell size in px. */
  cell?: number;
  /** Highlight mismatches against another grid (only after a check). */
  mismatch?: Grid | null;
}

/** Pixel grid. Editable cells are buttons so the grid is keyboard accessible. Pointer drag paints. */
export function PixelGrid({ grid, label, onPaint, cell = 40, mismatch }: Props) {
  const painting = useRef<0 | 1 | null>(null);
  const size = grid.length;

  const cellFrom = (el: Element | null): { x: number; y: number } | null => {
    const c = el?.closest<HTMLElement>('[data-px]');
    if (!c) return null;
    return { x: Number(c.dataset.x), y: Number(c.dataset.y) };
  };

  const style = { gridTemplateColumns: `repeat(${size}, ${cell}px)`, ['--px' as string]: `${cell}px` } as React.CSSProperties;

  if (!onPaint) {
    return (
      <div className="pixel-grid pixel-grid--static" style={style} role="img" aria-label={label}>
        {grid.flatMap((row, y) => row.map((v, x) => <div key={`${x},${y}`} className={`px${v ? ' px--on' : ''}`} />))}
      </div>
    );
  }

  return (
    <div
      className="pixel-grid"
      style={style}
      role="group"
      aria-label={label}
      onPointerMove={(e) => {
        if (painting.current === null || e.buttons === 0) return;
        const c = cellFrom(document.elementFromPoint(e.clientX, e.clientY));
        if (c && grid[c.y]![c.x] !== painting.current) onPaint(c.x, c.y, painting.current);
      }}
      onPointerUp={() => (painting.current = null)}
      onPointerCancel={() => (painting.current = null)}
      onPointerLeave={() => (painting.current = null)}
    >
      {grid.flatMap((row, y) =>
        row.map((v, x) => {
          const bad = mismatch && mismatch[y]?.[x] !== v;
          return (
            <button
              key={`${x},${y}`}
              type="button"
              data-px
              data-x={x}
              data-y={y}
              className={`px${v ? ' px--on' : ''}${bad ? ' px--bad' : ''}`}
              aria-pressed={v === 1}
              aria-label={`Row ${y + 1}, column ${x + 1}: ${v ? 'lit' : 'dark'}`}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                const next = (v ^ 1) as 0 | 1;
                painting.current = next;
                onPaint(x, y, next);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPaint(x, y, (v ^ 1) as 0 | 1);
                }
              }}
            />
          );
        }),
      )}
    </div>
  );
}
