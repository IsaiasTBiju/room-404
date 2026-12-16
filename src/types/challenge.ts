import type { GateType } from '@/engines/circuits/model';
import type { LanguageSpec } from '@/engines/automata/language';
import type { GraphGenOptions } from '@/generators/graph';

export type Topic = 'logic' | 'binary' | 'pixels' | 'search' | 'graphs' | 'automata';

export const TOPIC_LABEL: Record<Topic, string> = {
  logic: 'Logic gates',
  binary: 'Binary numbers',
  pixels: 'Pixels & colour',
  search: 'Binary search',
  graphs: 'Graph theory',
  automata: 'Automata',
};

/** Physical object in the room that a challenge restores. */
export type SystemId =
  'power' | 'terminal' | 'display' | 'archive' | 'network' | 'auth' | 'workstation' | 'exit';

export type Act = 1 | 2 | 3 | 4 | 5;
export type Difficulty = 1 | 2 | 3 | 4 | 5;

// ---------------------------------------------------------------- engine specs

export type CircuitSpec =
  | {
      engine: 'circuit';
      kind: 'explore';
      gate: GateType;
      /** Output state the student must reach after experimenting. */
      goal: 0 | 1;
      /** Number of "predict the output" rounds after free experimentation. */
      predictRounds: number;
      /** Wording for inputs/output, e.g. ["Solar panel", "Battery"], "Emergency power". */
      inputNames: string[];
      outputName: string;
    }
  | { engine: 'circuit'; kind: 'identify'; rounds: number; pool: GateType[] }
  | { engine: 'circuit'; kind: 'missing'; rounds: number; family: 'basic' | 'security' | 'override' }
  | { engine: 'circuit'; kind: 'debug' }
  | {
      engine: 'circuit';
      kind: 'build';
      /** Which requirement generator to use. */
      requirement:
        | 'twoGate'
        | 'emergencyOverride'
        | 'nandNot'
        | 'nandAnd'
        | 'nandOr'
        | 'truthTable'
        | 'halfAdder'
        | 'fullAdder'
        | 'optimise';
      tutorial?: boolean;
    };

export type BinarySpec =
  | { engine: 'binary'; kind: 'setValue'; width: 4; min: number; max: number }
  | { engine: 'binary'; kind: 'convert'; width: 8; rounds: number }
  | { engine: 'binary'; kind: 'add'; width: 4 }
  | { engine: 'binary'; kind: 'overflow'; width: 4; rounds: number }
  | { engine: 'binary'; kind: 'ascii'; words: string[] };

export type PixelSpec =
  | { engine: 'pixels'; kind: 'paint'; size: 3 | 4 | 5; icons: string[] }
  | { engine: 'pixels'; kind: 'decode' }
  | { engine: 'pixels'; kind: 'rgbMix' }
  | { engine: 'pixels'; kind: 'rgbDecode' };

export type SearchSpec = {
  engine: 'search';
  n: number;
  /** Extra visual guidance towards the middle of the remaining interval. */
  guidance: boolean;
  /** Show a linear vs binary comparison after completion. */
  compareLinear: boolean;
};

export type GraphSpec =
  | { engine: 'graph'; kind: 'route'; goal: 'any' | 'fewest' | 'cheapest'; gen: GraphGenOptions }
  | { engine: 'graph'; kind: 'costQuiz'; gen: GraphGenOptions }
  | { engine: 'graph'; kind: 'disruption'; gen: GraphGenOptions };

export type AutomataSpec =
  | { engine: 'automata'; kind: 'explore' }
  | { engine: 'automata'; kind: 'accept' }
  | { engine: 'automata'; kind: 'repair' }
  | { engine: 'automata'; kind: 'nfaTrace' }
  | {
      engine: 'automata';
      kind: 'build';
      mode: 'DFA' | 'NFA';
      language: LanguageSpec;
      requireNondeterminism?: boolean;
      /** 'min' = minimal DFA size for the language, otherwise explicit number. */
      maxStates?: number | 'min';
      /** Start from a redundant machine that must be simplified. */
      optimise?: boolean;
      tutorial?: boolean;
    };

export type EngineSpec = CircuitSpec | BinarySpec | PixelSpec | SearchSpec | GraphSpec | AutomataSpec;

// ---------------------------------------------------------------- challenge

export interface ChallengeBase {
  id: string;
  /** 1..50 */
  number: number;
  title: string;
  topic: Topic;
  /** Room object this challenge restores. */
  system: SystemId;
  act: Act;
  difficulty: Difficulty;
  /** One or two sentences of story context. */
  narrative: string;
  /** One line telling the student what to achieve. */
  objective: string;
  learningObjective: string;
  /** Short instructions shown beside the workspace. */
  instructions: string[];
  /** Up to three progressive hints: concept, strategy, partial guidance. */
  hints: [string, string?, string?];
  success: string;
  /** Short explanation shown after completion. */
  explanation: string;
  /** Optional longer explanation for curious students. */
  deeper: string;
  /** Real-world connection. */
  realWorld: string;
  /** Rough completion estimate in minutes (a design target, not a measurement). */
  minutes: number;
  prerequisites: string[];
  /** In the default curated workshop route. */
  workshop: boolean;
  bonus: boolean;
  /** Story clue gained on completion (shown in the inventory). */
  clue?: { title: string; text: string };
  /** Story milestone message shown on completion. */
  milestone?: string;
}

export type Challenge = ChallengeBase & { spec: EngineSpec };

export const BASE_POINTS: Record<Difficulty, number> = { 1: 10, 2: 20, 3: 40, 4: 80, 5: 150 };

export type EngineId = EngineSpec['engine'];

export const ENGINE_LABEL: Record<EngineId, string> = {
  circuit: 'Logic circuits',
  binary: 'Binary representation',
  pixels: 'Pixels & colour',
  search: 'Binary search',
  graph: 'Graph theory',
  automata: 'Finite automata',
};
