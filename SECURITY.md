# Security notes for ROOM 404

ROOM 404 is a **static, client-side educational game**. It is designed to run on GitHub Pages with no backend, no accounts and no API keys.

## What this means

- All puzzle validation runs in the player's browser.
- Progress and scores are stored in `localStorage` on that device.
- A determined user can inspect the JavaScript bundle, the repository source, or edit saved progress.
- Client-side checks reduce casual answer sharing. They **cannot** provide tamper-proof scoring or secret answers.

Do not treat ROOM 404 as a high-stakes assessment platform.

## Protections that are implemented

- No complete answer-key file is shipped in the production bundle.
- Challenges are validated algorithmically where possible (truth tables, language equivalence, shortest paths, numeric conversions).
- Challenge instances are generated from a per-player seed so classmates do not always share identical puzzles.
- Production source maps are disabled (`vite.config.ts`).
- `npm run check:dist` rejects source maps, credential-like patterns and obvious answer-bank filenames in `dist/`.
- Hints give conceptual guidance, not copyable construction blueprints.
- Imported progress and facilitator leaderboard entries are labelled **self-reported**.
- Facilitator “live” features are intentionally local: QR codes and join URLs carry settings; devices do not sync.

## Information that is necessarily available in the browser

- The rules of each puzzle engine (how gates, automata, graphs and searches work).
- Enough data to generate and validate the current challenge instance.
- For binary search, comparison state for the current target must exist in memory while the puzzle runs.
- For automata construction, the target language (or an equivalent predicate) must be known to the validator.
- Workshop seeds appear in the join URL so devices can reproduce configured settings.

Randomisation reduces answer sharing between classmates. It does not make solutions secret.

## What is deliberately not claimed

- Scores are not trusted or cryptographically signed.
- Progress cannot be proven authentic to a facilitator without an external trusted backend.
- Obfuscation, Base64 encoding or minification are not presented as security.

## If you need trusted competitive scoring

You would need a server that:

1. Issues challenge instances.
2. Accepts submissions.
3. Validates them server-side.
4. Stores verified results.

That infrastructure is out of scope for this GitHub Pages release.

## Repository visibility

If the GitHub repository is public, every committed source file is readable. Prefer a private repository when your GitHub plan allows Pages from private repos. Never commit credentials or secrets.
