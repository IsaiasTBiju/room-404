# IMPLEMENTATION_PLAN

Living progress log for ROOM 404. Read this first when resuming in a new context window.

## Environment

- macOS (Apple Silicon), Node v25.x locally (CI uses Node 24), npm 11.
- Stack: React 19, TypeScript 5.9 (strict), Vite 8, Vitest 5, React Router (HashRouter), Zustand, lucide-react, qrcode, Playwright.
- Custom SVG circuit/automata editors (XYFlow removed — not required).
- GitHub remote: `origin` → https://github.com/IsaiasTBiju/room-404.git
- Pushing to the existing remote is authorised; **never** create new repos, force-push, or rewrite history.

## Milestones

- [x] M0 Inspect environment, install dependencies, lockfile committed
- [x] M1 Foundation (config, routing, design system, schema, store, persistence, room shell)
- [x] M2 Logic circuit engine (pure + editor + runners + e2e)
- [x] M3 Automata engine (pure + editor + runners + e2e)
- [x] M4 Remaining engines (graphs, binary, pixels, search UI + e2e)
- [x] M5 Challenge bank (40 core + 10 bonus), generators, hints, workshop routes
- [x] M6 Escape room integration (room scene, scoring, modes, final escape)
- [x] M7 Facilitator experience (dashboard, QR, projector, results board)
- [~] M8 Security + QA (SECURITY.md, check-dist, e2e; a11y/mobile polish ongoing)
- [~] M9 GitHub Pages deployment (workflow added; enable Pages source + push to deploy)
- [ ] M10 Final audit against PROJECT_SPEC.md

## Milestone log

### Pure engines + challenge bank + app shell (prior commits)
- Circuits, automata, graphs, binary, pixels, search pure logic + Vitest.
- 50 challenge definitions with seeded generators and solvability tests.
- App shell, room scene, modes, save/results services.
- Circuit + automata editors and runners with e2e.

### M4 Remaining engine UIs (this session)
- BinaryRunner: setValue, convert, add, overflow, ascii.
- PixelRunner + PixelGrid: paint, row encoding, RGB, binary RGB.
- SearchRunner: guided/interval/million-scale search.
- GraphRunner + GraphView: route building, cost quiz, disruption.
- Graph generator: `requireAlternate` for fewest-path challenges.
- E2E: engines.spec + all-50 smoke (Suspense wait fix).
- Tests: vitest 172 passed; playwright desktop engines/circuits/automata/all-50 passed after fixes.

### M7 Facilitator (this session)
- Facilitator dashboard: duration, route, bonus/extras, seed, QR, join URL, local results board.
- Projector: QR, countdown with pause/resume, educational theme cards.
- E2E: facilitator.spec.ts.

### M8/M9 (this session)
- `scripts/check-dist.mjs`, `.github/workflows/ci-pages.yml`.
- README, SECURITY, DESIGN, ARCHITECTURE, CHALLENGES, WORKSHOP_GUIDE.

## Known bugs / limitations
- Mobile-specific Playwright project only matches `mobile.spec.ts` (file not yet added).
- GitHub Pages deploy requires repo Settings → Pages → Source: GitHub Actions (one-time), then push to `main`.
- Local facilitator leaderboard is recreational / self-reported only.

## Next steps
1. Run full e2e including facilitator; commit milestones.
2. Push to `main` when builds are green to trigger Pages (after Pages source enabled).
3. M10 final audit pass; add mobile.spec if time.
