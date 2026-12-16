# IMPLEMENTATION_PLAN

Living progress log for ROOM 404. Read this first when resuming in a new context window.

## Environment

- macOS (Apple Silicon), Node v25.8.1 locally (CI uses Node 24), npm 11.
- Stack: React 19, TypeScript 5.9 (strict), Vite 8, Vitest 5, React Router (HashRouter), Zustand, @xyflow/react 12, lucide-react, qrcode, Playwright.
- GitHub remote: `origin` -> https://github.com/IsaiasTBiju/room-404.git (already exists; `gh` authenticated).
- Pushing to the existing remote is authorised; **never** create new repos, force-push, or rewrite history.

## Milestones

- [x] M0 Inspect environment, install dependencies, lockfile committed
- [~] M1 Foundation (config, routing, design system, schema, store, persistence, room shell)
- [~] M2 Logic circuit engine (pure engine + tests done; UI editor pending)
- [~] M3 Automata engine (pure engine + exact equivalence + tests done; UI editor pending)
- [~] M4 Remaining engines (graphs, binary, pixels, search: pure logic + tests done; UI pending)
- [ ] M5 Challenge bank (40 core + 10 bonus), generators, hints, explanations, workshop route
- [ ] M6 Escape room integration (room scene, scoring, modes, final escape)
- [ ] M7 Facilitator experience (dashboard, QR, projector, results)
- [ ] M8 Security + QA (answer audit, dist checks, e2e, mobile, a11y)
- [ ] M9 GitHub Pages deployment (workflow, docs, verify)
- [ ] M10 Final audit against PROJECT_SPEC.md

## Milestone log

### Pure engines (circuits, automata, graphs, binary, pixels, search)
- Implemented: gate model + simulator (fan-out, cycles, undefined signals), truth-table validation with counterexamples,
  restricted-gate and gate-count checks; DFA/NFA simulation, language builders, exact BFS product equivalence with
  resource limit, subset construction, minimisation, meaningful-nondeterminism check; graph route validation, BFS/Dijkstra,
  controlled seeded generation; binary/ASCII/addition/overflow; pixel grids and RGB; binary search state machine.
- Tests executed: `npx vitest run` -> 4 files, 94 tests, all passing.

## Known bugs / limitations
- (none recorded yet)

## Next steps
1. App shell (index.html, main.tsx, routes, styles, stores/persistence).
2. Challenge schema + 50 definitions + generators.
3. Engine UIs, room, modes.
