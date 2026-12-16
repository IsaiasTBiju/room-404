/**
 * Short classroom lessons shown BEFORE each puzzle.
 * Concept first, then apply — written for a high-school demo.
 */
import { GATE_INFO, type GateType } from '@/engines/circuits/model';
import type { Challenge, Topic } from '@/types/challenge';

export interface Lesson {
  headline: string;
  /** 2–4 plain-language teaching points for the board / projector. */
  points: string[];
  /** One concrete example the facilitator can talk through. */
  example: string;
  /** Optional tip only for the teacher (small text). */
  demoTip?: string;
}

const TOPIC_OPENERS: Record<Topic, string> = {
  logic: 'Logic gates',
  binary: 'Binary numbers',
  pixels: 'Pixels and colour',
  search: 'Binary search',
  graphs: 'Networks and graphs',
  automata: 'State machines',
};

function gateLesson(gate: GateType, outputName: string): Lesson {
  const info = GATE_INFO[gate];
  const examples: Record<GateType, string> = {
    AND: `Both switches ON → ${outputName} ON. Any switch OFF → OFF.`,
    OR: `Solar ON, battery OFF → ON. Both OFF → OFF. Both ON → still ON.`,
    NOT: `Alarm ON → system OFF. Alarm OFF → system ON.`,
    XOR: `Exactly one key present → unlock. Both or neither → stay locked.`,
    NAND: `Opposite of AND: both ON → OFF. Everything else → ON.`,
    NOR: `Opposite of OR: only both OFF → ON.`,
    XNOR: `Inputs the same → ON. Inputs different → OFF.`,
  };
  return {
    headline: `Meet the ${gate} gate`,
    points: [
      `A gate looks at input wires (0 = off, 1 = on) and sets one output wire.`,
      info.rule,
      `In plain words: ${info.short}.`,
    ],
    example: examples[gate],
    demoTip: 'Project this page. Flip the switches together with the class after you press Start the puzzle.',
  };
}

/** Hand-tuned lessons for key challenges; others fall back to a simple template. */
const SPECIAL: Partial<Record<string, Lesson>> = {
  c04: {
    headline: 'Numbers as switches',
    points: [
      'Computers store numbers using bits: each switch is worth a place value.',
      'From the left (or top): 8, then 4, then 2, then 1.',
      'Add the weights of every switch that is ON — that sum is the number.',
    ],
    example: 'Switches 1 0 1 1 → 8 + 0 + 2 + 1 = 11.',
    demoTip: 'Ask the class: “How do we make 6?” (4+2).',
  },
  c05: {
    headline: 'Pictures are grids of bits',
    points: [
      'A screen is a grid of tiny lights called pixels.',
      'In a binary image, 1 means lit and 0 means dark.',
      'Flip pixels to rebuild the damaged picture.',
    ],
    example: 'A 3×3 smile might light the corners of the mouth and leave the middle dark.',
  },
  c06: {
    headline: 'Networks are graphs',
    points: [
      'A node is a computer (a circle). An edge is a cable (a line).',
      'A path is a sequence of connected computers.',
      'Click neighbouring computers to build a route from START to DESTINATION.',
    ],
    example: 'A → B → D is a path of two connections.',
  },
  c07: {
    headline: 'Shortest route = fewest hops',
    points: [
      'When every cable costs the same, the best route uses the fewest connections.',
      'Count edges, not computers.',
      'Several routes can tie — any shortest one is fine.',
    ],
    example: 'A path of 2 edges beats a path of 4 edges, even if the long one looks “straighter”.',
  },
  c08: {
    headline: 'Binary search: keep cutting in half',
    points: [
      'The records are sorted. Each guess tells you “too low” or “too high”.',
      'Always try near the middle of what is still possible.',
      'That halves the search space every time — very fast.',
    ],
    example: 'Among 1–16, guess 8. If the file is higher, only 9–16 remain.',
    demoTip: 'Contrast with guessing 1, 2, 3… (linear search) after they finish.',
  },
  c12: {
    headline: 'Eight-bit numbers',
    points: [
      'Eight bits: 128, 64, 32, 16, 8, 4, 2, 1.',
      'You will convert both ways: decimal → bits, and bits → decimal.',
      'Same idea as the four-bit register — just more places.',
    ],
    example: '200 = 128 + 64 + 8 → bits 11001000.',
  },
  c14: {
    headline: 'A machine with memory (a DFA)',
    points: [
      'A deterministic finite automaton (DFA) is always in exactly one state.',
      'Reading a 0 or 1 moves it along an arrow to the next state.',
      'After the whole input, if it sits in a double-circle (accepting) state, the input is accepted.',
    ],
    example: 'Start → read 1 → state B → read 0 → state A. Check if A is accepting.',
  },
  c21: {
    headline: 'Colour is three numbers',
    points: [
      'Screens mix red, green and blue light (RGB).',
      'Each channel is a number from 0 (off) to 255 (full).',
      'Match the target colour with the three sliders — numbers are shown for accessibility.',
    ],
    example: 'Pure yellow ≈ red 255, green 255, blue 0.',
  },
  c25: {
    headline: 'Build your own circuit',
    points: [
      'Drag (or tap) gates from the toolbox onto the canvas.',
      'Connect an output port to an input port to make a wire.',
      'The light updates live. Any correct arrangement is accepted — not one drawing.',
    ],
    example: 'Two ANDs feeding an OR is fine if the truth table matches.',
    demoTip: 'Do one placement slowly on the projector before students try.',
  },
  c31: {
    headline: 'Design a DFA yourself',
    points: [
      'Add states, draw arrows labelled 0 or 1, mark start and accepting states.',
      'The language here: every binary string that ends in 1.',
      'We check the language, not your state names or layout.',
    ],
    example: 'After reading …1 you must be in an accepting state; after …0 you must not.',
  },
  c37: {
    headline: 'Why binary search scales',
    points: [
      'One million records still need only about 20 clever guesses.',
      'You will not see a million buttons — just the remaining number range.',
      'Linear search could need up to a million checks; binary search does not.',
    ],
    example: 'log₂(1_000_000) ≈ 20.',
  },
  c40: {
    headline: 'Final authentication: an NFA',
    points: [
      'A nondeterministic machine can follow several arrows at once.',
      'It accepts if at least one path ends in an accepting state.',
      'Build a machine that accepts strings ending in 00 or 11 — then the exit opens.',
    ],
    example: 'Branch on the first symbol, then check the last two bits.',
  },
};

function fallback(c: Challenge): Lesson {
  return {
    headline: TOPIC_OPENERS[c.topic] + ': ' + c.title,
    points: [
      c.learningObjective,
      ...c.instructions.slice(0, 2),
    ],
    example: c.explanation,
    demoTip: 'Read the headline aloud, then press Start the puzzle and solve it with the class.',
  };
}

export function getLesson(c: Challenge): Lesson {
  if (SPECIAL[c.id]) return SPECIAL[c.id]!;
  if (c.spec.engine === 'circuit' && c.spec.kind === 'explore') {
    return gateLesson(c.spec.gate, c.spec.outputName);
  }
  return fallback(c);
}
