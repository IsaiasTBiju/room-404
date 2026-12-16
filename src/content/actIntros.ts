/** One-by-one concept cards shown before each act’s challenges. */

export interface ConceptCard {
  title: string;
  body: string;
  example?: string;
}

export interface ActIntro {
  act: 1 | 2 | 3 | 4 | 5;
  title: string;
  blurb: string;
  concepts: ConceptCard[];
}

export const ACT_INTROS: Record<number, ActIntro> = {
  1: {
    act: 1,
    title: 'Act 1 — Awakening',
    blurb: 'The room has crashed. Before you repair anything, learn the first building blocks.',
    concepts: [
      {
        title: 'Logic gates',
        body: 'A gate is a tiny rule that looks at ON/OFF wires (1 and 0) and sets one output wire.',
        example: 'Think of a light switch rule: “turn the light on only when …”',
      },
      {
        title: 'AND',
        body: 'AND is ON only when every input is ON. If any input is OFF, the output is OFF.',
        example: 'Both Switch A and Switch B must be ON.',
      },
      {
        title: 'OR',
        body: 'OR is ON when at least one input is ON. It is OFF only when every input is OFF.',
        example: 'Solar OR battery can start the generator.',
      },
      {
        title: 'Binary numbers',
        body: 'Computers store numbers as bits. Each bit has a weight: 8, 4, 2, 1 (and so on).',
        example: '1 0 1 1 means 8 + 0 + 2 + 1 = 11.',
      },
      {
        title: 'Pixels',
        body: 'A picture is a grid of tiny lights. In a binary image, 1 = lit and 0 = dark.',
      },
      {
        title: 'Paths and search',
        body: 'Networks are dots (computers) joined by lines (cables). Searching a sorted list is fastest if you keep cutting the range in half.',
      },
    ],
  },
  2: {
    act: 2,
    title: 'Act 2 — Discovery',
    blurb: 'New gates and a first look at state machines.',
    concepts: [
      {
        title: 'NOT',
        body: 'NOT flips a single input: ON becomes OFF, OFF becomes ON.',
      },
      {
        title: 'XOR',
        body: 'XOR is ON when the inputs are different — exactly one of them is ON.',
      },
      {
        title: 'Directed networks',
        body: 'Some cables only work one way. Follow the arrows.',
      },
      {
        title: 'State machines (DFA)',
        body: 'A DFA is always in one state. Reading 0 or 1 moves it to another state. Accepting states are marked with a double circle.',
      },
    ],
  },
  3: {
    act: 3,
    title: 'Act 3 — Investigation',
    blurb: 'More gates, colour, bigger searches, and nondeterministic machines.',
    concepts: [
      {
        title: 'NAND, NOR, XNOR',
        body: 'These are the opposites of AND, OR and XOR. Same idea — flipped output.',
      },
      {
        title: 'RGB colour',
        body: 'Screens mix red, green and blue light. Each channel is a number from 0 to 255.',
      },
      {
        title: 'NFA',
        body: 'A nondeterministic machine can follow several arrows at once. It accepts if any path ends in an accepting state.',
      },
    ],
  },
  4: {
    act: 4,
    title: 'Act 4 — Engineering',
    blurb: 'You build circuits and machines yourself. Any correct design counts.',
    concepts: [
      {
        title: 'Building circuits',
        body: 'Place gates, connect wires from outputs to inputs, and test every input combination.',
      },
      {
        title: 'Weighted routes',
        body: 'When cables have costs, the cheapest path is not always the one with the fewest hops.',
      },
      {
        title: 'Building automata',
        body: 'Add states, draw labelled arrows, mark start and accepting states. We check the language, not the drawing.',
      },
    ],
  },
  5: {
    act: 5,
    title: 'Act 5 — Mastery',
    blurb: 'Harder constructions, efficiency, and the final exit.',
    concepts: [
      {
        title: 'Truth tables and adders',
        body: 'A circuit is correct if it matches every row of the required table — including half-adders that make Sum and Carry.',
      },
      {
        title: 'Scale',
        body: 'Binary search still works on a million items because each guess halves the space.',
      },
      {
        title: 'Final authentication',
        body: 'The exit opens when your authentication machine accepts the right language.',
      },
    ],
  },
};
