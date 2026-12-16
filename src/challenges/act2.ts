import type { Challenge } from '@/types/challenge';

export const ACT2: Challenge[] = [
  {
    id: 'c09',
    number: 9,
    title: 'Reverse Signal',
    topic: 'logic',
    system: 'power',
    act: 2,
    difficulty: 2,
    narrative:
      'The ventilation system should run only while the fire alarm is NOT ringing. The controller needs to reverse the alarm signal.',
    objective: 'Experiment with the alarm input, then predict and activate the ventilation.',
    learningObjective: 'Discover that a NOT gate (inverter) flips its single input.',
    instructions: [
      'Toggle the alarm and watch the ventilation light.',
      'A NOT gate has only one input.',
      'Then answer the prediction questions and switch the ventilation on.',
    ],
    hints: [
      'Look at both rows of the table. Is the output ever the same as the input?',
      'NOT always gives the opposite of its input.',
      'The ventilation is on when the alarm is off.',
    ],
    success: 'Ventilation online. The alarm is quiet.',
    explanation:
      'A NOT gate inverts: 0 becomes 1 and 1 becomes 0. It is the only gate here with a single input.',
    deeper:
      'NOT is the simplest gate. Combining NOT with AND or OR lets you express conditions like "A and not B".',
    realWorld:
      'Active-low signals (where 0 means "go") are everywhere in electronics, and NOT converts between conventions.',
    minutes: 3,
    prerequisites: ['c08'],
    workshop: true,
    bonus: false,
    spec: {
      engine: 'circuit',
      kind: 'explore',
      gate: 'NOT',
      goal: 1,
      predictRounds: 2,
      inputNames: ['Fire alarm'],
      outputName: 'Ventilation',
    },
  },
  {
    id: 'c10',
    number: 10,
    title: 'Exclusive Access',
    topic: 'logic',
    system: 'power',
    act: 2,
    difficulty: 2,
    narrative:
      'A maintenance hatch has two keycard slots. For safety it opens only if exactly ONE card is used, never both.',
    objective: 'Find the rule, make the hatch open, and predict its behaviour.',
    learningObjective:
      'Understand XOR: the output is 1 when exactly one input is 1, and how it differs from OR.',
    instructions: [
      'Flip the card slots and fill in the table.',
      'Compare with OR: which row is different?',
      'Answer the prediction questions, then open the hatch.',
    ],
    hints: [
      'OR is on for 01, 10 and 11. XOR is different in just one of these rows.',
      'XOR means "one or the other, but not both".',
      'Turn on exactly one card slot.',
    ],
    success: 'Hatch open. Safety rule satisfied.',
    explanation:
      'XOR (exclusive OR) outputs 1 when exactly one input is 1. It differs from OR only when both inputs are 1: OR gives 1, XOR gives 0.',
    deeper:
      'XOR is the heart of binary addition: 1 + 1 gives sum digit 0, which is exactly what XOR produces. You will use it to build an adder later.',
    realWorld:
      'XOR is used in error detection and encryption because applying it twice gives back the original value.',
    minutes: 3,
    prerequisites: ['c09'],
    workshop: true,
    bonus: false,
    spec: {
      engine: 'circuit',
      kind: 'explore',
      gate: 'XOR',
      goal: 1,
      predictRounds: 2,
      inputNames: ['Card slot A', 'Card slot B'],
      outputName: 'Maintenance hatch',
    },
  },
  {
    id: 'c11',
    number: 11,
    title: 'Gate Detective',
    topic: 'logic',
    system: 'power',
    act: 2,
    difficulty: 2,
    narrative:
      'Sealed black boxes were found in the wiring. Each hides a gate. You can only see how it behaves.',
    objective: 'Identify the gate in each black box.',
    learningObjective: 'Identify AND, OR, NOT and XOR from observed input-output behaviour.',
    instructions: [
      'Study the observed rows, or flip the box inputs yourself.',
      'Choose which gate could produce this behaviour.',
      'NOT has just one input.',
    ],
    hints: [
      'Count the inputs first. One input means NOT.',
      'Find a row where the inputs differ and look at the output.',
      'The row 1,1 separates AND/OR/XOR: AND gives 1, OR gives 1, XOR gives 0. The row 0,1 separates AND from OR.',
    ],
    success: 'All gates identified.',
    explanation:
      'You reasoned from behaviour to identity. Each gate has a unique truth table, so a few well-chosen tests are enough to tell them apart.',
    deeper:
      'Testing an unknown component using only its inputs and outputs is called black-box testing. It is a core software and hardware skill.',
    realWorld: 'Engineers reverse-engineer unknown chips and verify software with black-box testing.',
    minutes: 4,
    prerequisites: ['c10'],
    workshop: false,
    bonus: false,
    spec: { engine: 'circuit', kind: 'identify', rounds: 3, pool: ['AND', 'OR', 'NOT', 'XOR'] },
  },
  {
    id: 'c12',
    number: 12,
    title: 'Administrator Code',
    topic: 'binary',
    system: 'terminal',
    act: 2,
    difficulty: 2,
    narrative:
      'The administrator terminal stores codes as eight binary digits. Convert between binary and decimal to unlock it.',
    objective: 'Complete the conversions between decimal and 8-bit binary.',
    learningObjective: 'Convert between decimal and eight-bit binary using positional weights.',
    instructions: [
      'Eight switches have weights 128, 64, 32, 16, 8, 4, 2, 1.',
      'Some rounds ask you to set switches, others ask for the decimal value.',
      'Toggle the weights helper if you need it.',
    ],
    hints: [
      'Each switch that is ON adds its weight. Add them up to get the decimal number.',
      'To build a number, go from the largest weight to the smallest and switch on any weight that still fits.',
      'Write the weights above the bits and add only the ones above a 1.',
    ],
    success: 'Administrator code accepted.',
    explanation:
      'Eight bits make one byte, and can store 256 values (0 to 255). Converting is just adding the weights of the bits that are 1.',
    deeper:
      'A byte is the basic unit of computer memory. Larger numbers use more bytes; a modern computer addresses billions of them.',
    realWorld: 'File sizes, IP addresses and colours are all stored using bytes.',
    minutes: 4,
    prerequisites: ['c04'],
    workshop: false,
    bonus: false,
    spec: { engine: 'binary', kind: 'convert', width: 8, rounds: 3 },
  },
  {
    id: 'c13',
    number: 13,
    title: 'One-Way Network',
    topic: 'graphs',
    system: 'network',
    act: 2,
    difficulty: 2,
    narrative:
      'Some links in the damaged network only carry traffic in one direction. Arrows show the allowed direction.',
    objective: 'Find a route from START to DESTINATION without travelling against an arrow.',
    learningObjective: 'Understand directed graphs where edges only work in one direction.',
    instructions: [
      'Arrows show the direction traffic may flow.',
      'You cannot travel against an arrow.',
      'Build a valid route to the destination.',
    ],
    hints: [
      'An arrow from A to B lets you go A → B but not B → A.',
      'Follow the arrows from START. If you get stuck, undo and try another branch.',
      'Some short-looking routes go against an arrow. Check each step.',
    ],
    success: 'Directed route established.',
    explanation:
      'In a directed graph every edge has a direction. A path must follow the arrows, so the shortest-looking route may not be allowed.',
    deeper: 'Directed graphs model one-way streets, web links, task dependencies and the flow of data.',
    realWorld: 'Web pages link to each other in one direction. Search engines analyse this directed graph.',
    minutes: 3,
    prerequisites: ['c07', 'c08'],
    workshop: true,
    bonus: false,
    spec: {
      engine: 'graph',
      kind: 'route',
      goal: 'any',
      gen: { nodes: 6, directed: true, weighted: false, minFewest: 3, requireDirectionMatters: true },
    },
  },
  {
    id: 'c14',
    number: 14,
    title: 'Sequence Terminal',
    topic: 'automata',
    system: 'auth',
    act: 2,
    difficulty: 2,
    narrative:
      'The authentication terminal is a tiny state machine. Pressing 0 or 1 moves it between states.',
    objective: 'Press the input buttons, watch the machine move, then predict its next step.',
    learningObjective: 'Learn states, transitions, the start state and accepting states of a DFA.',
    instructions: [
      'The arrow from nowhere marks the start state.',
      'Double circles are accepting states.',
      'Press 0 or 1 and watch the active state move along a transition.',
    ],
    hints: [
      'Each arrow is labelled with the input that makes the machine follow it.',
      'From the highlighted state, find the arrow labelled with your input.',
      'Predict first, then press the button to check yourself.',
    ],
    success: 'Terminal responding. You can read a state machine.',
    explanation:
      'A deterministic finite automaton (DFA) has states, labelled transitions, one start state and some accepting states. At every moment exactly one state is active.',
    deeper:
      'A DFA has no memory except its current state. Yet with enough states it can recognise surprisingly rich patterns.',
    realWorld: 'Vending machines, traffic lights and text editors use state machines.',
    minutes: 4,
    prerequisites: ['c08'],
    workshop: true,
    bonus: false,
    spec: { engine: 'automata', kind: 'explore' },
  },
  {
    id: 'c15',
    number: 15,
    title: 'Find the Password',
    topic: 'automata',
    system: 'auth',
    act: 2,
    difficulty: 2,
    narrative:
      'The terminal accepts a password only if the machine finishes in an accepting state after reading the whole sequence.',
    objective: 'Discover a sequence of 0s and 1s that the machine accepts.',
    learningObjective:
      'Understand acceptance: the whole input must be consumed and end in an accepting state.',
    instructions: [
      'Build an input sequence with the 0 and 1 buttons.',
      'Watch the machine step through your input.',
      'Submit when you think it will finish in an accepting state.',
    ],
    hints: [
      'Passing through an accepting state is not enough. You must END there.',
      'Find a path of arrows from the start state to a double circle, then read the labels along that path.',
      'Follow the arrows, write down each label, and enter them in order.',
    ],
    success: 'Password accepted.',
    explanation:
      'A string is accepted only if the machine ends in an accepting state after consuming every symbol. Visiting one earlier does not count.',
    deeper:
      'The set of all accepted strings is the machine’s language. Different machines recognise different languages.',
    realWorld:
      'Input validation, such as checking an email or phone format, often uses automata-like pattern matchers.',
    minutes: 3,
    prerequisites: ['c14'],
    workshop: true,
    bonus: false,
    spec: { engine: 'automata', kind: 'accept' },
  },
  {
    id: 'c16',
    number: 16,
    title: 'Security Controller',
    topic: 'logic',
    system: 'power',
    act: 2,
    difficulty: 2,
    narrative:
      'The security controller is a partly rebuilt circuit with empty gate sockets. It must satisfy a security rule.',
    objective: 'Place a gate in every empty socket so the circuit follows the rule.',
    learningObjective: 'Complete a compound circuit with AND, OR, NOT and XOR by reasoning about behaviour.',
    instructions: [
      'Read the security rule.',
      'Choose a gate for each empty socket.',
      'Test the circuit against every input combination.',
    ],
    hints: [
      'Break the rule into small parts and work out which gate matches each part.',
      'Look at what each socket receives, and what the rule wants at the final output.',
      'Work backwards from the output: what must the last gate do with its two inputs?',
    ],
    success: 'Security controller partly restored. The authentication terminal is now live.',
    explanation:
      'Compound circuits chain gates together so the output of one becomes the input of another. Complex behaviour comes from simple parts.',
    deeper:
      'Any Boolean rule can be built from AND, OR and NOT. Designers combine them hierarchically, just as you combined three gates here.',
    realWorld: 'Door access systems and alarm panels use exactly this kind of logic.',
    minutes: 5,
    prerequisites: ['c10', 'c03'],
    workshop: true,
    bonus: false,
    clue: { title: 'Fragment 2', text: 'LIKE' },
    milestone:
      'The security system is partially restored and the authentication terminal becomes operational.',
    spec: { engine: 'circuit', kind: 'missing', rounds: 1, family: 'security' },
  },
];
