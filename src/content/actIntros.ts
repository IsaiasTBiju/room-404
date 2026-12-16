/** One-by-one story beats shown before each act’s challenges — one continuous escape mission. */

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
    title: 'Mission — Power comes first',
    blurb: 'You wake in a crashed computer. Restore emergency power, then follow the trail of memory fragments to the exit.',
    concepts: [
      {
        title: 'Your mission',
        body: 'Repair systems one by one. Each fix lights part of the room and may reveal a word of a hidden message.',
        example: 'Goal phrase: THINK LIKE A MACHINE',
      },
      {
        title: 'Logic gates',
        body: 'Gates are tiny rules on ON/OFF wires (1 and 0). Flip switches and watch the light — that is how the power panel thinks.',
        example: 'AND needs every switch ON. OR needs at least one ON.',
      },
      {
        title: 'Keep moving',
        body: 'Each challenge is a short repair: about a minute. Wrong answers just ask you to try again — nothing locks you out.',
      },
    ],
  },
  2: {
    act: 2,
    title: 'Mission — Follow the signal',
    blurb: 'Power is flickering. Trace the network, wake the authentication terminal, and catch the next memory fragment.',
    concepts: [
      {
        title: 'NOT and XOR',
        body: 'NOT flips a wire. XOR is ON when the two inputs disagree — useful for exclusive access.',
      },
      {
        title: 'State machines',
        body: 'The auth terminal is always in one state. Pressing 0 or 1 moves it along an arrow. Double circles accept a code.',
      },
      {
        title: 'Fragment hunt',
        body: 'Repair the security panel to recover the word LIKE. Later fragments complete THINK LIKE A MACHINE.',
      },
    ],
  },
  3: {
    act: 3,
    title: 'Mission — Dig deeper',
    blurb: 'The room is waking. Use inverted gates, colour, and a damaged recogniser to open the engineering deck.',
    concepts: [
      {
        title: 'Inverted gates',
        body: 'NAND, NOR and XNOR are the opposites of AND, OR and XOR. Same switches — flipped light rule.',
      },
      {
        title: 'Machines that branch',
        body: 'Some auth machines try several paths at once. If any path ends accepting, the code works.',
      },
    ],
  },
  4: {
    act: 4,
    title: 'Mission — Rebuild controls',
    blurb: 'Fill a few empty sockets, fix routes by cost, and design a tiny recogniser that ends in 1.',
    concepts: [
      {
        title: 'Sockets, not blank boards',
        body: 'You will place missing gates into prepared circuits — quick choices, not free-form wiring mazes.',
      },
      {
        title: 'Cheapest path',
        body: 'When cables have costs, the fewest hops is not always cheapest. Add the numbers.',
      },
    ],
  },
  5: {
    act: 5,
    title: 'Mission — Open the exit',
    blurb: 'Last systems before the door. Finish the route, read the full message, and walk out.',
    concepts: [
      {
        title: 'Almost free',
        body: 'One more network repair and the master override. The exit unlocks when the route is complete.',
      },
    ],
  },
};
