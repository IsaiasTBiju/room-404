# ROOM 404: Exit Not Found

*To escape the machine, you must learn to think like one.*

A browser-based computer science escape room for a ~45-minute workshop. Students restore a malfunctioning system by solving 50 progressive challenges across six puzzle engines — no accounts, no backend, no installs.

## Features

- Six reusable engines: logic circuits, binary representation, pixels/RGB, binary search, graphs, DFA/NFA
- 40 core + 10 bonus challenges across five acts
- Workshop, Full Escape and Practice modes
- Free-form circuit and automata construction editors
- Local facilitator dashboard with QR join codes and projector countdown
- Progress persistence in the browser (export / import)
- Static deploy to GitHub Pages

## Requirements

- Node.js 20+ (CI uses Node 24)
- npm 10+

## Local setup

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://127.0.0.1:5173/`).

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server with HMR |
| `npm run build` | Typecheck + production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Unit / integration tests (Vitest) |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run typecheck` | TypeScript project references check |
| `npm run lint` | ESLint |
| `npm run check:dist` | Audit `dist/` for source maps / leaks |

## GitHub Pages deployment

The repository includes `.github/workflows/ci-pages.yml`:

1. Push to `main` (or run the workflow manually).
2. In the GitHub repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. After a green deploy, the site is at `https://<user>.github.io/room-404/` (HashRouter routes use `#/…`).

The Vite `base` is `./`, so assets resolve under a repository subdirectory. No Netlify, Vercel, Supabase or Firebase account is required.

### First-time Pages enablement

If Pages has never been enabled on this repository, a maintainer must select **GitHub Actions** as the Pages source once. Private-repo Pages availability depends on your GitHub plan.

## Workshop quick start

1. Open `#/facilitator`.
2. Choose duration and route; copy the join URL or show the QR on `#/projector`.
3. Students open the link, enter a nickname and play independently.
4. Optionally collect self-reported results codes into the local facilitator board.

See [WORKSHOP_GUIDE.md](./WORKSHOP_GUIDE.md) for session pacing.

## Documentation

- [PROJECT_SPEC.md](./PROJECT_SPEC.md) — authoritative requirements
- [ARCHITECTURE.md](./ARCHITECTURE.md) — engines, schema, persistence
- [CHALLENGES.md](./CHALLENGES.md) — challenge catalogue (no answer key)
- [FACILITATOR_ANSWERS.md](./FACILITATOR_ANSWERS.md) — teacher-only Q&A for fixed seeds (regenerate with `npx vite-node scripts/dump-facilitator-answers.mts`)
- [DESIGN.md](./DESIGN.md) — narrative and visual identity
- [SECURITY.md](./SECURITY.md) — static-hosting limitations
- [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) — milestone progress

## Troubleshooting

- **Blank page on GitHub Pages:** confirm Pages source is GitHub Actions and the latest workflow succeeded.
- **404 on refresh:** use HashRouter URLs (`#/play`). Do not expect history-mode deep links without a server rewrite.
- **Playwright cannot find Chrome locally:** install Google Chrome, or set `CI=true` so Playwright uses bundled Chromium.
- **Stale progress:** Settings → reset progress, or clear `localStorage` key `room404.save`.

## Licence / use

Built for an educational workshop at Heriot-Watt University Dubai. Treat scores as recreational and self-reported.
