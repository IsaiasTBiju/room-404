# Architecture

ROOM 404 is a Vite + React + TypeScript SPA using `HashRouter` so every route works on GitHub Pages subdirectory deploys.

## Engines (pure TypeScript)

| Engine | Location | Responsibility |
| --- | --- | --- |
| Circuits | `src/engines/circuits/` | Gate model, simulation (0/1/undefined, fan-out, cycles), truth-table validation |
| Automata | `src/engines/automata/` | DFA/NFA simulation, subset construction, exact language equivalence |
| Graphs | `src/engines/graphs/` | Route inspection, BFS, Dijkstra, goal checks |
| Binary | `src/engines/binary/` | Bits, ASCII, addition, overflow |
| Pixels | `src/engines/pixels/` | Grids, glyphs, RGB helpers |
| Search | `src/engines/search/` | Binary-search state machine |

UI runners live under `src/components/engines/*` and are code-split from `Runner.tsx`. Editors are custom SVG canvases (no mandatory XYFlow dependency).

## Challenge schema

Discriminated unions in `src/types/challenge.ts`. Definitions in `src/challenges/act*.ts` and `bonus.ts` hold narrative, hints, scoring and `spec` parameters — not reference solutions. Generators in `src/generators/` produce solvable instances from a seed.

## Persistence

Versioned saves in `localStorage` (`src/stores/save.ts`). Drafts store work-in-progress constructions only. Import treats data as untrusted and never executes it.

## Workshop without a backend

`src/services/workshopUrl.ts` encodes duration, route, seed and flags into the hash query. Facilitator QR codes are generated locally with the `qrcode` package. Projector countdown is local to that tab.

## Testing

- Vitest: engines, generators, stores, challenge bank solvability.
- Playwright: editor flows, engine challenges, all-50 smoke, facilitator/projector.
- `scripts/check-dist.mjs`: production hygiene.
