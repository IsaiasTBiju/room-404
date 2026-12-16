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
    blurb: 'The room has crashed. Learn these ideas, then repair the systems.',
    concepts: [
      {
        title: 'What is a logic gate?',
        body: 'A gate looks at ON/OFF wires (written as 1 and 0) and sets one output wire using a simple rule.',
        example: 'Think: “turn the light on only when …”',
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
        title: 'Coming up next',
        body: 'After the first gates you will use binary numbers, pixel pictures, network paths, and searching a sorted list.',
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
        title: 'State machines',
        body: 'A machine is always in one state. Reading 0 or 1 moves it to another state.',
      },
    ],
  },
  3: {
    act: 3,
    title: 'Act 3 — Investigation',
    blurb: 'More gates, colour, bigger searches, and machines that can try several paths.',
    concepts: [
      {
        title: 'NAND, NOR, XNOR',
        body: 'These are the opposites of AND, OR, and XOR. Compare each truth table with the gate it flips.',
      },
      {
        title: 'Colour and search',
        body: 'Screens mix red, green and blue. Searching a huge sorted list still works by cutting the range in half.',
      },
    ],
  },
  4: {
    act: 4,
    title: 'Act 4 — Engineering',
    blurb: 'Build circuits and machines from parts.',
    concepts: [
      {
        title: 'Building circuits',
        body: 'Connect gates with wires. The whole circuit still has one truth table.',
      },
      {
        title: 'Building automata',
        body: 'Add states and arrows. An accepting state means “this input is allowed”.',
      },
    ],
  },
  5: {
    act: 5,
    title: 'Act 5 — Escape',
    blurb: 'Harder repairs. Finish these to open the exit.',
    concepts: [
      {
        title: 'Put it together',
        body: 'You will use gates, binary, paths and state machines together to restore the last systems.',
      },
    ],
  },
};
