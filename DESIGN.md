# Design

## Narrative

The player wakes inside a crashed computer laboratory. Three subsystems — power, information, and navigation/authentication — must be restored before the exit unlocks. Challenges advance that restoration; the room visually improves as systems recover. There is no villain and no lengthy lore: the intellectual challenge is computer science itself.

Tagline: *To escape the machine, you must learn to think like one.*

## Visual identity

- Retro-futuristic computer laboratory: dark navy / charcoal grounds, cyan / violet / green accents, amber warnings.
- Terminal-inspired headings (`JetBrains Mono`) with readable body text (`Inter`), both bundled locally.
- Subtle grid background and circuitry accents; restoration effects on the room SVG as progress accumulates.
- Avoid SaaS-dashboard chrome, emoji-heavy UI and colour-only puzzles.

## Interaction principles

- Easy to learn, difficult to master.
- Discover → Predict → Apply → Repair → Construct → Optimise.
- Large touch targets; keyboard alternatives for editors where practical.
- Immediate feedback with useful counterexamples, never silent failure.
- Respect `prefers-reduced-motion` and an in-app motion setting.
- Audio is optional and off/unobtrusive by default.

## Educational progression

Acts I–V raise difficulty through deeper reasoning and independent construction, not by enlarging grids alone. Workshop mode uses a curated route covering every topic family, including genuine circuit and automata construction. Practice mode unlocks free experimentation without competitive pressure.

## UI layout

- Room scene as the hub (not a topic dashboard).
- Challenge pages: narrative, objective, workspace, hints, validation.
- Facilitator / projector: large typography, QR, countdown, theme cards.
