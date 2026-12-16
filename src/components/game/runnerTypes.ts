import type { Challenge, EngineSpec } from '@/types/challenge';

export interface CompleteInfo {
  /** Solved in the fewest gates / states / comparisons. */
  efficient?: boolean;
  clue?: string;
}

/** Contract between the challenge shell and an engine UI. */
export interface RunnerProps<S extends EngineSpec = EngineSpec> {
  challenge: Challenge & { spec: S };
  /** Per-player, per-attempt seed. Generated puzzles derive from it deterministically. */
  seed: string;
  /** Previously saved workspace state, if any (untrusted: validate before use). */
  draft: unknown;
  saveDraft: (data: unknown) => void;
  onComplete: (info?: CompleteInfo) => void;
  /** Automata builder: show extra scaffolding. */
  scaffold: boolean;
  setScaffold: (on: boolean) => void;
  /** Challenge was already completed earlier (replay). */
  replay: boolean;
}
