# ROOM 404: EXIT NOT FOUND
## Complete Project Specification and Autonomous Implementation Instructions

Act as a senior software architect, frontend engineer, educational game developer, UI/UX designer, computer science educator, security engineer and quality assurance engineer.

Your assignment is to independently design, implement, test, refine and prepare for deployment a complete browser-based educational escape room called:

**ROOM 404: Exit Not Found**

Tagline: *To escape the machine, you must learn to think like one.*

Design philosophy: **Easy to learn. Difficult to master.**

You are responsible for the entire implementation, not merely generating a plan, suggesting code snippets, creating a landing page or producing a visual prototype.

Use your available coding tools to create actual files, install dependencies, execute terminal commands, run tests, inspect the application, identify bugs and fix them.

Continue working through the implementation milestones until the application is complete.

---

# 1. Project background

I am a final-year Computer Science student at Heriot-Watt University Dubai.

I have been invited to deliver a 40–45-minute interactive workshop introducing high school students to computer science.

Most participants will have no prior knowledge of programming, digital logic, graph theory or automata theory.

The workshop should demonstrate that computer science is intellectually stimulating, creative, practical and enjoyable.

I do not want:

- A conventional lecture.
- A generic coding tutorial.
- A multiple-choice quiz website.
- A generic artificial intelligence demonstration.
- A collection of unrelated mini-games.
- An excessively complicated simulation.
- A website that looks impressive but contains superficial gameplay.

I want a cohesive digital escape room in which students progressively discover computer science concepts by interacting with a malfunctioning computer system.

The first challenges should be extremely approachable.

The later challenges should be genuinely difficult, including independent construction of logic circuits, deterministic finite automata and nondeterministic finite automata.

Students should gradually progress from experimenting with existing systems to designing systems themselves.

---

# 2. Non-negotiable technical constraints

I currently do not have a Netlify account, Supabase account, Firebase account or any other external hosting or database service account.

The entire core application must therefore work:

- Locally on my computer.
- On GitHub Pages using a github.io URL.
- Without a backend server.
- Without a database service.
- Without API keys.
- Without paid services.
- Without external authentication.
- Without external AI APIs.
- Without requiring students to install software.
- Without requiring students to create accounts.

The application must be a static, client-side web application.

All mathematical simulations must execute locally in the browser.

Use GitHub Pages as the primary deployment target.

Do not make Netlify, Supabase, Firebase, Vercel or any other service a dependency.

Optional future backend integration may be documented, but do not spend implementation time building unused backend integrations.

The project must be fully usable without them.

My development environment is a MacBook Air with an Apple Silicon M1 processor.

Use standard cross-platform Node.js tooling.

Cursor should inspect the existing environment and handle project setup, dependency installation and configuration wherever possible.

Only request my intervention when genuinely necessary, such as authenticating to my GitHub account or authorising repository creation and deployment.

---

# 3. Recommended technology stack

Use:

- React.
- TypeScript with strict type checking.
- Vite.
- Tailwind CSS or a maintainable equivalent CSS architecture.
- React Flow / XYFlow for interactive circuit and automata construction.
- SVG for graph visualisation.
- Zustand or an equivalent lightweight state-management solution.
- React Router with HashRouter, or another GitHub Pages-compatible routing approach.
- Lucide icons.
- Vitest for unit and integration testing.
- React Testing Library.
- Playwright for end-to-end browser testing.
- ESLint.
- Prettier.
- GitHub Actions for automated testing and GitHub Pages deployment.

Use mutually compatible stable package versions.

Commit the dependency lockfile.

Avoid unnecessary libraries.

Do not introduce Next.js server-side rendering, Express servers, Python servers, Docker containers or other infrastructure that cannot run directly on GitHub Pages.

Bundle all required assets locally.

Do not depend on external CDNs for essential scripts, fonts, icons, images or gameplay functionality.

---

# 4. Game concept and narrative

The player finds themselves trapped inside a malfunctioning computer system.

The machine has suffered a critical failure.

Its emergency exit is locked because three interconnected subsystems are damaged:

1. Power system.
2. Information system.
3. Navigation and authentication system.

The player must restore these systems to unlock the exit.

Every challenge should contribute meaningfully to the restoration process.

For example:

- Logic gates restore electrical circuits.
- Binary representation restores numerical registers.
- Pixel representation restores damaged displays.
- Binary search retrieves missing system files.
- Graph puzzles restore communication networks.
- Automata restore authentication protocols.

The room should visibly recover as challenges are completed.

Lights turn on.

Terminals become operational.

Previously locked systems become accessible.

The exit mechanism gradually activates.

Keep the narrative simple, coherent and easy to understand.

Do not introduce unnecessary villains, characters, elaborate lore or lengthy dialogue.

The intellectual challenge should come from computer science, not complicated storytelling.

---

# 5. Educational scope

Implement six reusable puzzle engines:

1. Logic gates and circuit construction.
2. Binary number representation.
3. Pixel and colour representation.
4. Binary search.
5. Graph theory.
6. DFA and NFA simulation and construction.

The game must introduce all seven logic gates:

- AND
- OR
- NOT
- XOR
- NAND
- NOR
- XNOR

Introduce them progressively:

- AND and OR first.
- NOT and XOR later.
- NAND, NOR and XNOR after students understand the preceding gates.
- Compound circuits and independent construction towards the end.

Graph concepts must progress through:

- Nodes and edges.
- Paths.
- Unweighted undirected graphs.
- Shortest unweighted paths.
- Directed graphs.
- Weighted undirected graphs.
- Minimum-cost paths.
- Weighted directed shortest paths.
- Network disruptions as an advanced bonus challenge.

Automata concepts must progress through:

- States.
- Transitions.
- Starting states.
- Accepting states.
- Input sequences.
- Deterministic finite automata.
- Nondeterministic finite automata.
- Multiple active states.
- Acceptance and rejection.
- Repairing machines.
- Constructing machines independently.

Do not require students to memorise formal mathematical definitions or execute advanced algorithms manually.

Students should learn through interaction.

---

# 6. Overall game structure

Implement exactly 50 meaningful challenges:

- 40 core challenges.
- 10 optional bonus challenges.
- Five acts.
- Eight core challenges per act.

Each act should represent an increase in difficulty.

## Act I — Awakening

Difficulty: 1/5.

Discover basic rules through experimentation.

## Act II — Discovery

Difficulty: 2/5.

Apply familiar rules and introduce new concepts.

## Act III — Investigation

Difficulty: 3/5.

Solve multi-step problems, repair existing systems and investigate unfamiliar behaviour.

## Act IV — Engineering

Difficulty: 4/5.

Construct circuits and automata independently.

## Act V — Mastery

Difficulty: 5/5.

Solve advanced problems, optimise systems and complete the final escape.

Bonus challenges should provide additional opportunities for particularly capable students.

Do not make difficulty increase solely by increasing numbers, adding more repetitive actions or enlarging grids.

Difficulty should increase through deeper reasoning, reduced assistance, more complex requirements and independent construction.

The educational progression should follow:

Discover → Predict → Apply → Repair → Construct → Optimise.

Interleave the six topic families throughout the game.

Do not exhaust one entire topic before moving to the next.

---

# 7. Complete core challenge sequence

Implement the following 40 challenges.

Every challenge must be fully functional, independently playable and mathematically validated.

## ACT I — AWAKENING

### Challenge 01 — Emergency Power

Topic: AND gate.

Present two input switches connected to an AND gate and an output light.

Allow the student to experiment with the switches.

Introduce the rule that both inputs must be active for the output to activate.

Require the student to restore emergency power by satisfying the circuit.

### Challenge 02 — Backup Generator

Topic: OR gate.

Introduce OR through a backup power supply.

The generator should activate when at least one of two power sources is available.

Require students to experiment with multiple input combinations.

### Challenge 03 — Missing Component

Topic: AND and OR.

Present a circuit with a missing gate.

Provide a simple behavioural requirement or input-output examples.

Students must select the correct gate.

Validate its behaviour rather than merely accepting a button click.

### Challenge 04 — Power Register

Topic: Four-bit binary representation.

Introduce positional weights of 8, 4, 2 and 1.

Generate a target decimal number.

Students must configure four binary switches to represent it.

Display the live numerical value during introductory play.

### Challenge 05 — Broken Display

Topic: Binary pixel representation.

Present a small binary image using a 3×3 or 4×4 grid.

Students reconstruct the image by toggling pixels.

Explain that 0 and 1 represent different pixel states.

Use a meaningful symbol or story-related image.

### Challenge 06 — Network Discovery

Topic: Basic graph theory.

Introduce nodes, edges and paths using a small computer network.

Students identify connections and construct any valid path between two specified computers.

### Challenge 07 — Quick Transmission

Topic: Unweighted shortest paths.

Present an undirected graph with approximately five or six nodes.

Students must find a path containing the minimum number of edges.

Accept all equally short valid paths.

### Challenge 08 — Missing File

Topic: Binary search.

Hide a target among 16 sorted records.

Provide higher/lower feedback after each guess.

Visually eliminate impossible candidates.

Guide the student towards repeatedly halving the remaining search space.

Story milestone: Emergency power is restored and the main computer becomes accessible.

---

## ACT II — DISCOVERY

### Challenge 09 — Reverse Signal

Topic: NOT gate.

Introduce the inverter.

Students must use NOT to activate a system only when an alarm is inactive.

### Challenge 10 — Exclusive Access

Topic: XOR gate.

Introduce the rule that a two-input XOR outputs 1 when exactly one input is 1.

Students must satisfy an exclusive-access requirement.

Include an example distinguishing XOR from OR.

### Challenge 11 — Gate Detective

Topic: Logic gate identification.

Present an unknown gate and its observed input-output behaviour.

Students identify the gate from AND, OR, NOT and XOR.

Respect the different input arity of NOT.

Randomise the selected gate and presentation order.

### Challenge 12 — Administrator Code

Topic: Eight-bit binary representation.

Generate a decimal-to-binary or binary-to-decimal conversion challenge.

Provide positional weights as optional assistance.

### Challenge 13 — One-Way Network

Topic: Directed graphs.

Introduce one-way connections.

Students must construct a valid path without travelling against arrows.

Keep the graph visually simple.

### Challenge 14 — Sequence Terminal

Topic: Introduction to DFA.

Present a small deterministic finite automaton.

Introduce states, transitions, starting states and accepting states through interactive execution.

Students press 0 or 1 and observe the active state moving.

### Challenge 15 — Find the Password

Topic: DFA acceptance.

Present a small DFA.

Students must discover an input sequence accepted by the machine.

The entire sequence must be consumed before acceptance is determined.

Do not accept merely because an accepting state was visited temporarily.

### Challenge 16 — Security Controller

Topic: Compound logic circuits.

Present a partially completed circuit containing multiple gates.

Students must insert missing gates to satisfy a security requirement.

Use only gates introduced so far.

Story milestone: The security system is partially restored and the authentication terminal becomes operational.

---

## ACT III — INVESTIGATION

### Challenge 17 — Inverted Power

Topic: NAND.

Introduce NAND as the inverse of AND.

Allow students to experiment with its behaviour.

### Challenge 18 — Silent Alarm

Topic: NOR.

Introduce NOR as the inverse of OR.

Students must satisfy a system requirement involving two inactive inputs.

### Challenge 19 — Matching Signals

Topic: XNOR.

Introduce XNOR as the inverse of XOR.

Students must activate an output when two input signals match.

### Challenge 20 — Corrupted Circuit

Topic: Circuit debugging.

Present a compound circuit containing an incorrect gate or connection.

Students inspect the behaviour and repair it.

Automatically validate all input combinations.

### Challenge 21 — Colour Recovery

Topic: RGB colour representation.

Introduce additive red, green and blue colour channels.

Students reproduce target colours using RGB controls.

Include numerical values and labels for accessibility.

### Challenge 22 — Expanded Archive

Topic: Binary search.

Hide a target among 100 sorted records.

Students must locate it within seven comparisons.

Provide search history and remaining interval information.

### Challenge 23 — Broken State Machine

Topic: DFA repair.

Present a DFA with missing or incorrectly labelled transitions.

Provide a simple language requirement and examples.

Students repair the transitions.

Validate the resulting language.

### Challenge 24 — Branching Authentication

Topic: Introduction to NFA.

Present a small NFA with a nondeterministic transition.

Animate multiple active states.

Require students to identify active states or determine whether a given string is accepted.

Explain that an NFA accepts when at least one valid path finishes in an accepting state after all input has been consumed.

Story milestone: The player gains access to the machine's engineering workstations.

---

## ACT IV — ENGINEERING

### Challenge 25 — Circuit Workshop

Topic: Free-form circuit construction.

Introduce the full circuit editor.

Provide input switches, output bulbs and a toolbox.

Students must place gates and create wires themselves.

Use a simple two-gate requirement.

Provide a brief interactive tutorial explaining how to place and connect components.

### Challenge 26 — Emergency Override

Topic: Compound circuit construction.

Students must construct a circuit implementing the following behaviour:

The output activates when either A or B is active, provided C is inactive.

Equivalent Boolean expression:

(A OR B) AND NOT C.

Do not provide a predefined circuit arrangement.

Accept any logically equivalent circuit.

### Challenge 27 — Restricted Toolbox

Topic: Universal gates.

Students must construct NOT using only NAND gates.

Teach that a single signal can connect to both inputs of a NAND gate.

Do not reveal the final arrangement immediately.

Validate the resulting Boolean function and permitted gate types.

### Challenge 28 — Binary Arithmetic

Topic: Binary addition.

Introduce simple unsigned binary addition and carry bits.

Students solve a small addition problem using an interactive representation.

Prepare them for the later half-adder challenge.

### Challenge 29 — Transmission Costs

Topic: Weighted graphs.

Introduce edge weights representing transmission time or energy consumption.

Students calculate the total cost of a route.

Demonstrate that fewer edges do not necessarily mean lower cost.

### Challenge 30 — Cheapest Route

Topic: Weighted undirected shortest paths.

Students find the minimum-cost path in a small weighted graph.

Ensure the optimal weighted path differs from the path containing the fewest edges.

### Challenge 31 — Build a DFA

Topic: Independent DFA construction.

Students construct a DFA accepting every binary string ending in 1.

Provide an editable canvas.

Allow students to add states, connect transitions and mark starting and accepting states.

Provide a short editor tutorial.

Validate language equivalence, not a particular state arrangement.

### Challenge 32 — Build an NFA

Topic: Independent NFA construction.

Students construct an NFA accepting exactly the strings 00 and 01.

Require meaningful nondeterministic branching.

The constructed machine must reject all other strings.

The validator must check exact language equivalence and the challenge's branching requirement.

Story milestone: The player obtains engineering-level access to the system.

---

## ACT V — MASTERY

### Challenge 33 — Logic Synthesis

Topic: Circuit construction from truth tables.

Provide a generated Boolean truth table.

Students independently construct a circuit implementing the required behaviour.

Use a manageable number of inputs.

Do not expose the generating circuit.

Validate all possible input combinations.

### Challenge 34 — Build a Processor Component

Topic: Half-adder construction.

Students construct a circuit adding two binary digits.

Provide inputs A and B.

Provide two outputs:

- Sum.
- Carry.

Explain the required arithmetic behaviour.

Students must discover or construct the appropriate Boolean functions.

Validate all four input combinations.

Do not reveal the completed circuit arrangement.

### Challenge 35 — Hidden Instructions

Topic: Binary character representation.

Generate a short ASCII-encoded message containing a story-related clue.

Provide an ASCII reference table.

Students decode the message.

Use readable, age-appropriate words or codes.

### Challenge 36 — Final Image

Topic: Advanced pixel representation.

Students reconstruct or decode a meaningful binary image containing an access clue.

Use an efficient row-based interaction for larger grids.

Do not require excessive repetitive clicking.

### Challenge 37 — Million-File Archive

Topic: Binary search and algorithmic efficiency.

Hide a target among one million sorted records.

Students must find it within 20 comparisons.

Use an interval visualisation rather than rendering one million elements.

After completion, explain the difference between linear and binary search.

### Challenge 38 — Final Network Route

Topic: Weighted directed shortest paths.

Students find the minimum-cost route through a graph containing both direction and weight.

Use approximately six to eight nodes.

Display route cost and selected edges.

Accept all equally optimal valid paths.

### Challenge 39 — Advanced Recogniser

Topic: Advanced DFA construction.

Students construct a DFA accepting all binary strings ending in 01.

Provide a blank or minimally scaffolded editor.

Validate exact language equivalence.

### Challenge 40 — Master Override

Topic: Advanced NFA construction and final escape.

Students construct an NFA accepting all binary strings ending in either 00 or 11.

Require meaningful nondeterministic branching.

The machine must reject strings that do not satisfy the language.

Use the authentication machine as the final exit mechanism.

Combine the successful authentication with previously recovered story clues.

When completed, the exit opens and the player escapes.

Display a satisfying final animation and educational summary.

---

# 8. Bonus challenges

Implement exactly 10 optional bonus challenges.

Unlock them progressively when their prerequisite concepts have been introduced.

### Challenge 41 — Universal Gates I

Construct AND using only NAND gates.

### Challenge 42 — Universal Gates II

Construct OR using only NAND gates.

### Challenge 43 — Circuit Optimisation

Reproduce the behaviour of an existing circuit using fewer gates.

### Challenge 44 — Full Adder

Construct a binary adder with three inputs and two outputs.

Inputs: A, B and Carry In.

Outputs: Sum and Carry Out.

Validate all eight possible input combinations.

### Challenge 45 — Overflow Warning

Detect unsigned binary arithmetic overflow for a fixed-width register.

### Challenge 46 — Colour Decoder

Decode binary RGB channel values and reproduce the corresponding colour.

### Challenge 47 — Network Failure

Find a new optimal route after an edge fails in a weighted directed graph.

Ensure the disrupted graph still contains a valid route.

### Challenge 48 — Pattern Recognition

Construct a DFA accepting every binary string containing 11.

### Challenge 49 — Parity Machine

Construct a DFA accepting every binary string containing an even number of ones.

Include the empty string as an accepted input.

### Challenge 50 — Automata Optimisation

Construct an equivalent automaton using fewer states.

Provide a machine containing unnecessary or redundant states.

Validate language equivalence and the state-count requirement.

---

# 9. Game modes

Implement three fully functional modes.

## Workshop Mode

Designed for the 40–45-minute school session.

Suggested structure:

- 3 minutes: Introduction.
- 37 minutes: Gameplay.
- 5 minutes: Educational reflection.

Provide a curated route containing approximately 24–28 essential challenges from the 40 core challenges.

This route must cover:

- All seven logic gates.
- Binary representation.
- Pixel representation.
- Binary search.
- Unweighted graphs.
- Directed graphs.
- Weighted graphs.
- Weighted directed shortest paths.
- DFA simulation.
- NFA simulation.
- Genuine circuit construction.
- Genuine DFA construction.
- Genuine NFA construction.

Do not remove construction challenges merely to make the workshop easier.

Allow faster students to attempt additional core and bonus challenges.

Use adaptive progression and optional scaffolding so students can experience the later concepts even if they struggle with earlier exercises.

Provide a meaningful workshop ending even if the player has not completed every challenge.

Clearly distinguish full escape completion from partial system recovery.

The timing estimates are design targets, not verified beginner completion times.

Make the workshop duration configurable.

## Full Escape Mode

- All 40 core challenges.
- All five acts.
- All 10 progressively unlocked bonus challenges.
- No compulsory time limit.
- Persistent progression.
- Full escape completion requires the core objectives to be satisfied.

## Practice Mode

- Select any topic.
- Select any available challenge.
- Replay completed challenges.
- Experiment freely with circuits.
- Experiment freely with DFA and NFA construction.
- No competitive penalties.
- No mandatory timer.

---

# 10. Logic circuit engine

This is one of the two flagship features.

Build a genuinely functional, Logisim-inspired digital logic simulator.

It must be significantly more beginner-friendly than conventional engineering software.

## Supported components

- Binary input switches.
- Output bulbs.
- AND gates.
- OR gates.
- NOT gates.
- XOR gates.
- NAND gates.
- NOR gates.
- XNOR gates.
- Wires.
- Branching connections.

Use recognisable conventional logic gate symbols.

Do not represent every gate as an identical generic rectangle in the final implementation.

## Simulation behaviour

Implement:

- Correct Boolean evaluation.
- Live signal propagation.
- Distinct visual representations for logical 0, logical 1 and undefined signals.
- Multiple interconnected gates.
- Multiple inputs.
- Multiple outputs.
- Fan-out.
- Connecting one output to multiple input ports.
- Connecting one signal to both inputs of a gate.
- Automatic reevaluation when inputs change.
- Detection of invalid connections.
- Detection of combinational cycles.
- Detection of disconnected required inputs.

Do not introduce clocks, flip-flops or sequential circuits.

## Interaction modes

Support:

1. Interactive demonstration.
2. Output prediction.
3. Gate identification.
4. Missing component completion.
5. Circuit debugging.
6. Free-form construction.
7. Restricted gate construction.
8. Circuit optimisation.

## Full construction editor

Students must be able to:

- Add gates from a toolbox.
- Drag gates onto a canvas.
- Tap or click to place gates as an alternative.
- Move gates.
- Connect output ports to input ports.
- Create branching connections.
- Delete wires.
- Delete components.
- Toggle input switches.
- Observe live output signals.
- Undo and redo changes.
- Reset the circuit.
- Zoom and pan.
- Fit the circuit to the available screen.
- Run automated tests.
- View component counts.
- Inspect failing test cases.

The editor must support mouse, trackpad and touchscreen interaction.

Use React Flow / XYFlow or a suitable equivalent.

Provide sufficiently large connection targets for touch devices.

Avoid requiring precise dragging gestures as the only method of interaction.

## Circuit validation

Do not validate solutions by comparing the student's circuit against a stored reference circuit.

Instead:

1. Determine the required Boolean behaviour from the challenge specification.
2. Enumerate every possible input combination.
3. Evaluate the student's circuit.
4. Compare the actual outputs with the required outputs.
5. Accept any logically equivalent circuit.

For n inputs, test all 2^n combinations.

For an incorrect solution, display a useful counterexample:

- Input values.
- Required output.
- Actual output.

For restricted challenges, validate permitted gate types.

For optimisation challenges, validate component-count constraints.

Reject invalid or cyclic circuits gracefully.

Never require the student to reproduce one specific visual arrangement.

---

# 11. DFA and NFA engine

This is the second flagship feature.

Build a fully functional finite automata simulator and editor inspired by JFLAP.

The interface should be designed for complete beginners.

## Visual conventions

- States represented by circles.
- Starting states indicated by incoming arrows.
- Accepting states represented by double circles.
- Transitions represented by directed arrows.
- Transition labels containing 0 or 1.
- Clearly visible self-loops.
- Highlighted active states.
- Animated input processing.

## DFA behaviour

Implement:

- Exactly one active state during deterministic execution.
- One transition per alphabet symbol per state for complete DFAs.
- Step-by-step execution.
- Full-string execution.
- Reset.
- Empty-string support.
- Correct final acceptance and rejection.

For incomplete introductory DFAs, clearly indicate missing transitions and handle them using an implicit rejecting dead state.

## NFA behaviour

Implement:

- Zero, one or multiple transitions for the same symbol.
- Multiple simultaneously active states.
- Correct propagation of active-state sets.
- Acceptance when at least one active state is accepting after the complete input has been consumed.
- Rejection when no accepting path exists.
- Clear visualisation of branching.

Epsilon transitions are not required for the core application.

Do not introduce them unless all required functionality is already complete and thoroughly tested.

## Interaction modes

Support:

1. Follow highlighted transitions.
2. Predict the next state.
3. Predict the final state.
4. Determine acceptance or rejection.
5. Discover accepted input sequences.
6. Identify active NFA states.
7. Repair missing transitions.
8. Repair incorrect transitions.
9. Construct machines using predefined states.
10. Construct machines entirely from scratch.
11. Optimise equivalent machines.

## Full construction editor

Students must be able to:

- Add states.
- Move states.
- Delete states.
- Create directed transitions.
- Edit transition labels.
- Delete transitions.
- Create self-loops.
- Create multiple transitions between states.
- Mark the starting state.
- Mark accepting states.
- Switch between DFA and NFA sandbox modes.
- Undo and redo.
- Reset.
- Zoom and pan.
- Test arbitrary binary strings.
- Execute input strings step by step.
- Observe active states.
- View acceptance or rejection.
- Inspect failed test cases.

Do not replace free-form construction with dropdown-only exercises.

The later challenges must genuinely require students to create and connect their own states.

## Exact automata validation

Finite sample tests alone are insufficient for validating construction challenges.

Implement exact language-equivalence checking.

For DFAs:

- Compare the submitted automaton with the required language using a product-automaton traversal.
- Handle incomplete transitions using an implicit dead state.
- Detect whether an input exists that one machine accepts and the other rejects.

For NFAs:

- Use subset construction or an equivalent on-the-fly subset traversal.
- Compare the resulting language with the required language.
- Avoid unnecessary construction of the entire powerset when possible.

Generate a short counterexample string when languages differ.

Use breadth-first traversal where appropriate to obtain a shortest counterexample.

Apply sensible state limits to prevent browser performance problems.

If a computation exceeds a resource limit, report that validation could not finish. Do not incorrectly mark the solution as valid.

For challenges requiring genuine nondeterminism, validate that:

- A reachable state has multiple distinct destinations for the same symbol.
- The branching contributes meaningfully to the recognised language or satisfies a clearly specified construction constraint.

Do not accept a purely deterministic machine merely because it was created in NFA mode.

Accept alternative valid machines.

Do not require specific state names, positions or visual arrangements.

---

# 12. Graph engine

Build a reusable interactive graph puzzle engine.

Keep graph layouts simple and readable.

Generally use four to eight nodes.

## Supported graph types

- Unweighted undirected.
- Unweighted directed.
- Weighted undirected.
- Weighted directed.

## Features

- Clearly labelled nodes.
- Clearly visible edges.
- Readable edge weights.
- Unambiguous arrowheads.
- Start and destination markers.
- Click or tap adjacent nodes to construct paths.
- Highlight selected edges.
- Display the current route.
- Count traversed edges.
- Calculate total cost.
- Undo the previous step.
- Reset.
- Display failed connections.
- Prevent invalid movements.
- Prevent travelling against directed edges.

## Validation

Use breadth-first search internally for unweighted shortest paths.

Use Dijkstra's algorithm internally for non-negative weighted shortest paths.

Students do not need to know these algorithms formally.

Validate the actual submitted route.

Accept every equally optimal valid path.

Ensure generated graphs are solvable.

For advanced weighted challenges, deliberately create graphs where:

- The path with the fewest edges is not the minimum-cost path.

For disrupted graphs, verify that a valid alternative route exists.

Do not expose a precomputed optimal route in production challenge configuration.

Compute optimality from the graph at validation time.

---

# 13. Binary representation engine

Implement a reusable binary interaction system.

Support:

- Three-bit, four-bit and eight-bit numbers.
- Interactive bit switches.
- Positional weights.
- Decimal-to-binary conversion.
- Binary-to-decimal conversion.
- Live numerical values.
- Optional removal of assistance.
- Binary addition.
- Carry bits.
- Unsigned overflow.
- ASCII decoding.

Generate suitable values dynamically.

Avoid trivial or repetitive values in advanced challenges.

Provide visual explanations showing how positional weights contribute to the decimal value.

Use an ASCII reference table when character decoding is introduced.

Do not require memorisation of ASCII codes.

Do not introduce floating-point representation or signed two's complement in the compulsory game.

---

# 14. Pixel representation engine

Implement an interactive pixel editor.

Support:

- 3×3 grids.
- 4×4 grids.
- 5×5 grids.
- 8×8 grids.
- Binary pixel values.
- Click-to-toggle.
- Drag-to-paint.
- Touch painting.
- Row-based binary input.
- Live image preview.
- Undo and redo.
- Reset.
- RGB colour controls.
- Numerical colour values.
- Binary RGB decoding.

Use meaningful images and symbols.

Examples include:

- Keys.
- Locks.
- Arrows.
- Letters.
- Numbers.
- Computer icons.
- Access clues.

Avoid meaningless random pixel patterns.

For larger grids, provide efficient interaction methods rather than forcing students to toggle every pixel individually.

Use numerical labels so students with colour vision differences can complete RGB challenges.

---

# 15. Binary search engine

Implement a reusable binary search simulator.

Support:

- Sorted numbered records.
- Dynamically generated targets.
- Higher/lower feedback.
- Visual elimination of impossible candidates.
- Remaining search intervals.
- Search history.
- Attempt counters.
- Attempt limits.
- Reset and retry.
- Optimal next-guess guidance.
- Comparison with linear search.

Use appropriate dataset sizes, including:

- 16.
- 100.
- 1,000,000.

Do not render one million individual elements.

Use a number line, interval representation or compact range interface.

The worst-case number of comparisons for standard successful binary search over n sorted items is:

floor(log2(n)) + 1.

Therefore:

- 16 items require at most 5 comparisons.
- 100 items require at most 7 comparisons.
- 1,000,000 items require at most 20 comparisons.

Validate attempt limits correctly.

Do not accidentally count the final successful comparison twice.

For early challenges, provide visual guidance towards the middle of the remaining interval.

For advanced challenges, remove this assistance.

---

# 16. Answer security and anti-cheating

This is a particularly important requirement.

Some participants may be technically skilled and may inspect the website using browser developer tools, View Source, JavaScript files, localStorage or network inspection.

Design the application to avoid unnecessarily exposing solutions.

However, recognise the fundamental limitation:

A fully static client-side application cannot guarantee secret answers, trusted scoring or tamper-proof progression against a determined user.

Do not claim otherwise.

Do not implement fake security mechanisms and describe them as secure.

## Mandatory requirements

Do not include:

- A complete answer-key file in the production bundle.
- Hard-coded arrays containing every challenge's solution.
- Public JSON files containing expected circuit arrangements.
- Public JSON files containing completed DFA or NFA solutions.
- Precomputed optimal graph routes in production challenge data.
- Hidden HTML elements containing answers.
- CSS-hidden solution text.
- Answer data embedded in DOM attributes.
- Full solution objects in localStorage.
- Development-only debug panels in production.
- Console logs revealing solutions.
- Public production source maps.
- Reference solutions copied into the public assets directory.
- Unnecessary solution-reveal buttons.

Do not use Base64 encoding, simple encryption or JavaScript obfuscation as a substitute for actual security.

## Algorithmic validation

Where possible, validate mathematical properties rather than comparing against a stored answer.

Examples:

- Binary conversion: calculate the numerical value of the submitted bits.
- Circuits: evaluate Boolean behaviour across all input combinations.
- Graphs: calculate optimal path cost algorithmically.
- Automata: validate recognised-language equivalence.
- RGB: calculate the submitted channel values.
- Pixel puzzles: derive the target image from the presented encoding.
- Binary arithmetic: calculate the expected arithmetic result.

For automata challenges, the required language is necessarily known to the client because the application must validate it.

Avoid including a readily extractable completed reference-machine arrangement when an equivalent language predicate or dynamically constructed validator can be used.

For binary search, acknowledge that the hidden target or equivalent comparison state is necessarily available somewhere in client-side execution.

Avoid unnecessarily displaying or persisting it, but do not pretend it is impossible to inspect.

## Randomised challenge instances

Generate suitable variations for each player wherever educationally appropriate.

Randomise:

- Binary target numbers.
- Gate identification examples.
- Circuit requirements where appropriate.
- Truth tables.
- Graph layouts.
- Graph edge weights.
- Starting and destination nodes.
- Search targets.
- Pixel symbols.
- ASCII messages.
- Automata test strings.
- Presentation order of selectable components.

Use controlled generation rather than unrestricted randomness.

Every generated challenge must be:

- Solvable.
- Appropriate for its difficulty.
- Educationally meaningful.
- Mathematically correct.

Use a per-player seed to make generated challenges reproducible.

Persist only the information needed to resume the game.

Acknowledge that a client-visible seed is not a secret.

Do not generate a different puzzle every time the player refreshes the page.

## Hints

Provide progressively helpful conceptual hints.

Do not expose complete construction solutions through hints.

Hints should help students understand the next step, not provide a copyable answer arrangement.

For workshop mode, strong scaffolding may simplify the task or partially complete a construction, but must not silently award completion.

## Production build

Configure Vite to disable production source maps.

Ensure production builds exclude:

- Test fixtures.
- Development reference solutions.
- Debug utilities.
- Internal development documentation.
- Unnecessary mock data.

Minification may be used as normal production optimisation, but do not present it as answer protection.

## GitHub repository security

Do not assume that hiding answers from the deployed website hides them from a public GitHub repository.

Keep development-only reference solutions out of the deployed site.

Where possible, write tests using algorithmically generated fixtures rather than publishing a complete answer bank.

Document that if the repository is public, students can inspect the source repository itself.

Recommend a private repository where GitHub Pages availability permits it.

If a public repository is required, assume all committed source files are publicly readable.

Never commit credentials or secrets.

## Security documentation

Create SECURITY.md explaining:

- What protections are implemented.
- What information is necessarily available to the browser.
- Why client-side validation cannot be fully tamper-proof.
- Why randomisation reduces answer sharing but does not guarantee secrecy.
- Why a trusted backend would be required for secure competitive scoring.
- Why this application should be treated as an educational game rather than a high-stakes assessment platform.

---

# 17. Scoring and progression

Implement a local scoring system.

Suggested base scores:

- Difficulty 1: 10 points.
- Difficulty 2: 20 points.
- Difficulty 3: 40 points.
- Difficulty 4: 80 points.
- Difficulty 5: 150 points.

Optional bonuses may reward:

- Efficient search strategies.
- Optimal routes.
- Minimal circuits.
- Successful advanced constructions.
- Completion without hints.
- Bonus challenge completion.

Do not make speed the dominant scoring factor.

Do not heavily punish experimentation.

Allow unlimited retries.

Hints may reduce optional bonuses but must never prevent progression.

Prevent ordinary replay of completed challenges from awarding unlimited additional points.

Because scoring is local, do not describe it as tamper-proof.

## Progress persistence

Use localStorage or IndexedDB.

Persist:

- Player nickname.
- Selected game mode.
- Current act.
- Completed challenges.
- Current challenge.
- Current challenge instance seed.
- Score.
- Hints used.
- Unlocked bonuses.
- Timer state.
- Relevant construction drafts.
- Game settings.

Use versioned save data.

Validate saved data when loading.

Handle corrupted or incompatible save data gracefully.

Provide:

- Continue game.
- Start new game.
- Reset progress with confirmation.
- Export progress.
- Import progress.

Treat imported progress as untrusted.

Do not execute imported code.

Clearly indicate that imported progress and scores are self-reported.

---

# 18. Workshop facilitator mode without a backend

Implement a useful local facilitator interface without requiring a server.

Do not create a fake live multiplayer system.

A GitHub Pages-only application cannot synchronise participants' progress in real time across independent devices without an external communication service.

Instead, implement a practical static workshop experience.

## Facilitator dashboard

Allow the facilitator to:

- Choose workshop duration.
- Select a predefined challenge route.
- Configure optional challenge availability.
- Generate a workshop seed.
- Generate a shareable workshop URL.
- Generate a QR code locally.
- Display the workshop instructions.
- Start a projector countdown.
- Pause or resume the local projector countdown.
- Display the educational summary.
- Preview any challenge.
- Access facilitator guidance.

Use a locally bundled QR code generation library.

Do not rely on an external QR code API.

## Participant joining

Students scan the QR code or open the shared URL.

They enter a nickname or team name.

They receive the configured workshop settings through the URL or another appropriate static mechanism.

Each participant's game runs independently.

Where appropriate, derive participant-specific puzzle variations from the workshop seed and a locally generated participant identifier.

The facilitator may include a shared future start timestamp in the URL to approximately coordinate initial timers.

Document that subsequent host timer changes do not automatically synchronise across student devices.

## Projector view

Create a clean, large-format display containing:

- ROOM 404 title.
- Workshop QR code.
- Join URL.
- Workshop instructions.
- Countdown.
- Current educational theme.
- Optional manually controlled milestone announcements.

Do not display fabricated live participant counts or completion statistics.

## End-of-session results

Provide a results screen on each student's device showing:

- Nickname.
- Completed challenges.
- Score.
- Highest act reached.
- Topics encountered.
- Bonus challenges completed.
- Time spent.
- Escape status.

Allow students to export a compact results summary.

The facilitator may manually import results into a local recreational leaderboard.

Clearly label such results as self-reported and unverified.

Do not require a leaderboard for successful gameplay.

## Future live functionality

Document that genuine real-time multiplayer, remote host control and trusted scoring would require additional infrastructure.

Do not implement or require that infrastructure in this release.

---

# 19. Escape room environment

Create one cohesive visual environment.

The room should contain:

- Central computer terminal.
- Power control panel.
- Circuit engineering workstation.
- Display recovery terminal.
- File archive.
- Network navigation terminal.
- Authentication terminal.
- Final exit door.

Use a polished two-dimensional environment.

SVG, CSS and locally bundled original visual assets are suitable.

Do not use a complicated 3D engine.

Do not require students to navigate a complex virtual environment.

Students should be able to:

- Inspect available objects.
- Open challenge interfaces.
- Return to the room.
- See locked and unlocked systems.
- See completed systems.
- Access recovered clues.
- View progress.
- Continue to the next challenge.

The room should visually improve as the player progresses.

Avoid making students spend excessive time searching for hidden clickable objects.

Provide a clear current objective and a direct route to the next challenge.

The escape room should feel like a game, not a dashboard containing six unrelated topic buttons.

---

# 20. Visual design and UI/UX

Create a distinctive, polished and professional visual identity.

## Design direction

- Retro-futuristic computer laboratory.
- Restrained science-fiction aesthetic.
- Dark navy and charcoal backgrounds.
- Electric cyan, violet and green accents.
- Amber or red for warnings.
- Terminal-inspired headings.
- Clean, highly readable body typography.
- Subtle animated circuitry.
- Clear visual hierarchy.
- Meaningful environmental restoration effects.

## Avoid

- Generic SaaS dashboard aesthetics.
- Excessive gradients.
- Excessive glassmorphism.
- Excessively rounded cards.
- Emoji-heavy interfaces.
- Tiny text.
- Cluttered layouts.
- Unnecessary decorative animations.
- Excessive text.
- Stock illustrations that do not match the visual identity.

The game should feel appropriate for teenagers without looking childish.

## Main game interface

Include:

- Game title.
- Current act.
- Current objective.
- Progress indicator.
- Timer when applicable.
- Score.
- Hint control.
- Inventory or recovered clues.
- Return-to-room control.
- Settings.
- Sound controls.

## Challenge interface

Each challenge should have:

- Short narrative context.
- Clear objective.
- Interactive workspace.
- Relevant controls.
- Immediate feedback.
- Hint control.
- Validation or submission control where appropriate.
- Reset control.
- Concise educational explanation after completion.

Keep instructions visible but unobtrusive.

Avoid forcing students to read long modal dialogs before every challenge.

## Animations

Use animations to communicate meaningful changes:

- Signals travelling through wires.
- Active automata states.
- Selected graph routes.
- Pixels illuminating.
- Search intervals shrinking.
- Systems being restored.
- Exit door opening.

Respect reduced-motion preferences.

Do not introduce animation delays that unnecessarily consume workshop time.

## Audio

Optional subtle sound effects may be included.

Audio must be disabled or unobtrusive by default.

No challenge should require sound.

Use locally bundled assets with appropriate licensing.

---

# 21. Educational design

Every new mechanic should begin with a short interactive demonstration.

Do not assume prior knowledge.

Introduce terminology after students have observed the behaviour.

For example:

First allow students to toggle two switches and observe an output.

Then explain that the component is an AND gate and that both inputs must be active.

Use progressive scaffolding:

- Guided experimentation.
- Simple prediction.
- Independent application.
- Repair.
- Construction.
- Optimisation.

Every challenge should include up to three progressive hints.

Hint 1: Conceptual reminder.

Hint 2: More specific strategy.

Hint 3: Strong partial guidance.

Do not provide complete copyable construction solutions.

After completion, display a concise explanation of what the student learned.

Connect concepts to real-world technologies.

Examples:

- Logic gates: processors and electronic devices.
- Binary: computer memory and data storage.
- Pixels: smartphone displays and computer graphics.
- Binary search: efficient information retrieval.
- Graphs: navigation and communication networks.
- Automata: pattern recognition, input validation and software behaviour.

Keep explanations brief enough to maintain gameplay momentum.

Provide a more detailed optional explanation for curious students.

## Final educational reveal

At the end, explain that students have encountered genuine computer science topics, including:

- Boolean algebra.
- Digital logic.
- Computer architecture.
- Binary arithmetic.
- Data representation.
- Computer graphics.
- Searching algorithms.
- Algorithmic efficiency.
- Graph theory.
- Network routing.
- Formal languages.
- Deterministic finite automata.
- Nondeterministic finite automata.
- Computational thinking.

Celebrate what students have learned rather than only displaying a numerical score.

---

# 22. Challenge configuration architecture

Do not implement 50 unrelated hard-coded React pages.

Build six reusable engines and configure challenges through structured TypeScript data.

Use a discriminated-union challenge schema.

Each challenge definition should contain:

- Unique ID.
- Title.
- Topic.
- Act.
- Difficulty.
- Narrative context.
- Learning objective.
- Instructions.
- Engine type.
- Instance-generation parameters.
- Validation requirements.
- Hints.
- Success feedback.
- Educational explanation.
- Points.
- Estimated completion time.
- Prerequisites.
- Workshop inclusion status.
- Bonus status.

Separate challenge requirements from generated instance data.

Avoid embedding completed solutions.

Create pure generation and validation functions where appropriate.

Make it straightforward to add additional challenges in the future.

---

# 23. Suggested project structure

room-404/

- public/
  - assets/
  - icons/
  - sounds/
- src/
  - app/
  - components/
    - ui/
    - room/
    - game/
    - educational/
  - engines/
    - circuits/
    - automata/
    - graphs/
    - binary/
    - pixels/
    - search/
  - challenges/
    - act-1/
    - act-2/
    - act-3/
    - act-4/
    - act-5/
    - bonus/
  - generators/
  - validators/
  - pages/
  - hooks/
  - stores/
  - services/
  - types/
  - utils/
  - styles/
- tests/
- e2e/
- .github/
  - workflows/
- README.md
- PROJECT_SPEC.md
- DESIGN.md
- CHALLENGES.md
- ARCHITECTURE.md
- SECURITY.md
- IMPLEMENTATION_PLAN.md
- WORKSHOP_GUIDE.md
- package.json
- vite.config.ts

This structure is a recommendation.

Improve it if necessary while maintaining separation of concerns.

Mathematical simulation logic must be separated from visual components.

All six engines should have independently testable pure TypeScript functions.

---

# 24. Application routes

Provide GitHub Pages-compatible routes for:

- Landing page.
- Game mode selection.
- Workshop joining.
- Main escape room.
- Individual challenges.
- Practice mode.
- Circuit sandbox.
- Automata sandbox.
- Progress.
- Results.
- Facilitator dashboard.
- Projector display.

Use HashRouter or an equivalent static-host-compatible routing solution.

Direct links and page refreshes must work on GitHub Pages.

For example:

https://USERNAME.github.io/room-404/#/play

Do not assume the application is deployed at the root of a domain.

Correctly support repository subdirectory deployment.

---

# 25. GitHub Pages deployment

GitHub Pages is the primary deployment platform.

Configure the project so that deployment requires no external hosting account.

## Local development

Provide working commands:

npm install

npm run dev

npm run build

npm run preview

npm run test

npm run test:e2e

Use npm ci for reproducible CI installations.

## Vite configuration

Configure the correct base path for GitHub Pages.

Support repository subdirectory deployment.

A relative base path may be used if appropriate and thoroughly tested.

Ensure all assets, lazy-loaded chunks, icons and fonts resolve correctly.

Disable production source maps.

## GitHub Actions

Create a deployment workflow that:

1. Checks out the repository.
2. Configures Node.js.
3. Installs dependencies using npm ci.
4. Runs type checking.
5. Runs linting.
6. Runs unit tests.
7. Builds the application.
8. Uploads the production dist directory as the Pages artifact.
9. Deploys it using the official GitHub Pages deployment actions.

Use appropriate minimal GitHub Actions permissions.

Use a deployment concurrency group.

Configure the workflow to run on pushes to the main branch and manual invocation.

Use current compatible versions of official GitHub Actions.

Do not deploy the complete source directory as the website.

Deploy only the production build output.

## Repository setup

If GitHub CLI is already installed and authenticated, inspect its status.

If repository creation or deployment requires my authorisation, ask me before performing it.

Do not create a public repository without my explicit approval.

Provide clear instructions for:

- Creating a GitHub repository.
- Pushing the project.
- Enabling GitHub Pages.
- Selecting GitHub Actions as the deployment source.
- Locating the deployed URL.

Explain any GitHub plan limitations affecting Pages deployment from private repositories.

Do not require Netlify.

## Deployment verification

Verify:

- The production build succeeds.
- The application works under a repository subdirectory.
- Direct hash-based routes work.
- Refreshing does not cause a 404.
- Assets load correctly.
- No backend credentials are required.
- All gameplay works on the deployed static site.

Do not claim the site is publicly deployed unless deployment has actually succeeded.

---

# 26. Accessibility and device compatibility

Support:

- Desktop browsers.
- Laptop browsers.
- Tablets.
- Mobile browsers.
- Mouse.
- Trackpad.
- Touchscreen.
- Keyboard navigation where practical.

Ensure:

- Large touch targets.
- Readable typography.
- Visible focus indicators.
- Accessible control labels.
- Sufficient colour contrast.
- Reduced-motion support.
- Responsive layouts.
- Clear instructions.
- No audio-dependent puzzles.
- No colour-only puzzles.

Circuit and automata construction should provide alternatives to precise dragging.

For narrow mobile screens, provide a full-screen editor mode.

Support portrait and landscape layouts.

Do not simply shrink a desktop interface until it becomes unusable.

Test on representative mobile viewport sizes.

---

# 27. Performance and reliability

The application should load quickly on ordinary student devices.

Avoid unnecessary dependencies and oversized assets.

Use lazy loading for complex engines where appropriate.

Avoid rendering excessive SVG elements.

Do not render enormous binary search datasets directly.

Apply sensible bounds to circuit size and automata state counts.

Prevent expensive validation from freezing the interface.

Use a Web Worker for computationally expensive validation if necessary.

Do not mark a solution correct when validation fails or times out.

Handle:

- Invalid user input.
- Disconnected circuits.
- Cyclic circuits.
- Invalid automata.
- Unreachable states.
- Corrupted saved data.
- Browser refreshes.
- Unexpected navigation.
- Missing assets.
- Temporary connectivity loss.

Once loaded, gameplay should not require ongoing internet requests.

If offline caching is implemented, ensure updates do not leave students stuck on stale application versions.

Offline caching is optional and must not delay the core implementation.

---

# 28. Testing requirements

Write comprehensive automated tests.

Do not treat testing as an optional final step.

## Logic circuit tests

Test:

- All seven gate truth tables.
- NOT input arity.
- Compound circuits.
- Multiple outputs.
- Fan-out.
- Branching connections.
- Disconnected inputs.
- Invalid connections.
- Combinational cycle detection.
- Equivalent circuits.
- Restricted gate sets.
- NAND-only constructions.
- Half-adder correctness.
- Full-adder correctness.
- Circuit optimisation validation.

## Automata tests

Test:

- DFA transitions.
- DFA acceptance and rejection.
- Empty strings.
- Incomplete transitions.
- Dead states.
- NFA branching.
- Multiple active states.
- Acceptance after complete input consumption.
- Subset traversal.
- Language equivalence.
- Counterexample generation.
- Meaningful nondeterminism requirements.
- State-count optimisation.
- Validation resource limits.

## Graph tests

Test:

- Valid paths.
- Invalid paths.
- Unweighted shortest paths.
- Weighted shortest paths.
- Directed edges.
- Equal-cost optimal paths.
- Disconnected graphs.
- Failed connections.
- Generated graph solvability.

## Binary tests

Test:

- Binary-to-decimal conversion.
- Decimal-to-binary conversion.
- Positional weights.
- Binary addition.
- Carry bits.
- Unsigned overflow.
- ASCII decoding.

## Pixel tests

Test:

- Binary grid matching.
- Row encoding.
- RGB values.
- Colour matching.
- Generated image consistency.

## Binary search tests

Test:

- Search interval updates.
- Higher/lower feedback.
- Attempt counting.
- Successful comparisons.
- Attempt limits.
- Worst-case comparison calculations.
- Large dataset behaviour.

## Challenge generation tests

Verify all 50 challenge definitions:

- Have unique IDs.
- Have valid schemas.
- Have appropriate prerequisites.
- Are playable.
- Are solvable.
- Have valid generation parameters.
- Have mathematically correct validators.
- Have appropriate hints.
- Have educational explanations.
- Have valid completion conditions.

Test multiple deterministic seeds for randomised challenges.

Use property-based testing where useful.

Do not publish a complete solution bank merely to facilitate tests.

## End-to-end tests

Use Playwright to test:

- Starting a new game.
- Selecting workshop mode.
- Selecting full escape mode.
- Completing introductory challenges.
- Constructing a compound circuit.
- Constructing a half-adder.
- Constructing a valid DFA.
- Constructing a valid NFA.
- Solving a weighted directed graph.
- Completing binary search.
- Saving progress.
- Restoring progress after refresh.
- Unlocking bonus challenges.
- Completing the final escape.
- Opening the results page.
- Generating a workshop QR code.
- Opening a workshop URL.
- Mobile layouts.
- GitHub Pages-compatible routing.

## Production security checks

Inspect the production dist directory.

Verify:

- No production source maps.
- No test directories.
- No development-only answer banks.
- No reference-solution fixtures.
- No debug interfaces.
- No credentials.
- No unnecessary answer-revealing console logs.

Do not claim tests passed unless they were actually executed successfully.

---

# 29. Documentation requirements

Create and maintain:

## README.md

Include:

- Project overview.
- Features.
- Local installation.
- Development commands.
- Testing commands.
- GitHub Pages deployment instructions.
- Troubleshooting.

## PROJECT_SPEC.md

Preserve this specification.

Use it as the authoritative requirements document.

## DESIGN.md

Document:

- Narrative.
- Visual identity.
- Interaction principles.
- Educational progression.
- UI/UX decisions.

## CHALLENGES.md

Document:

- All 40 core challenges.
- All 10 bonus challenges.
- Learning objectives.
- Prerequisites.
- Difficulty.
- Workshop inclusion.

Do not include a public complete answer key.

## ARCHITECTURE.md

Document:

- Six reusable engines.
- Challenge schema.
- Generation.
- Validation.
- Persistence.
- Routing.
- Application structure.

## SECURITY.md

Document the static-hosting security limitations and implemented anti-cheating measures.

## IMPLEMENTATION_PLAN.md

Maintain a checklist of implementation milestones.

Record completed work, remaining work, known bugs and test results.

## WORKSHOP_GUIDE.md

Provide a practical facilitator guide covering:

- Session preparation.
- Opening the website.
- Generating the workshop QR code.
- Introducing the activity.
- Managing the 45-minute session.
- Helping struggling students.
- Handling different ability levels.
- Conducting the final educational reveal.
- Handling connectivity issues.
- Understanding the limitations of local scoring.

---

# 30. Autonomous implementation instructions

You are responsible for completing the entire project.

Do not stop after producing a plan.

Do not stop after creating the landing page.

Do not stop after implementing a few sample challenges.

Do not leave placeholder engines, fake functionality or unimplemented buttons.

Do not replace difficult requirements with superficial alternatives.

Use your available terminal, file editing and browser-testing capabilities.

Make reasonable technical decisions independently.

Do not ask me to approve every minor design decision.

Ask for clarification only when:

- A genuine technical blocker requires my intervention.
- Account authentication is required.
- A requested feature is fundamentally incompatible with the stated constraints.
- A destructive operation or public repository creation requires approval.

Do not require me to manually copy dozens of code snippets into files.

Create and edit the files yourself.

Install dependencies yourself where permitted.

Execute tests yourself.

Fix failures yourself.

Keep the project runnable throughout development.

If context becomes limited, update IMPLEMENTATION_PLAN.md with the precise current state so subsequent sessions can continue without losing progress.

---

# 31. Implementation milestones

Complete the following milestones in order.

## Milestone 1 — Foundation

- Inspect the project directory.
- Initialise the project if empty.
- Configure React, TypeScript and Vite.
- Configure linting and formatting.
- Establish routing.
- Establish the design system.
- Create the challenge schema.
- Implement game state.
- Implement persistence.
- Create the room shell.
- Configure GitHub Pages-compatible paths.
- Create initial tests.

## Milestone 2 — Logic circuit engine

- Implement pure Boolean simulation.
- Implement all seven gates.
- Write and execute unit tests.
- Build interactive demonstrations.
- Build missing-component challenges.
- Build debugging challenges.
- Build the free-form circuit editor.
- Implement wiring.
- Implement truth-table validation.
- Implement restricted gate validation.
- Implement circuit optimisation.
- Test desktop and mobile interactions.

## Milestone 3 — Automata engine

- Implement DFA simulation.
- Implement NFA simulation.
- Implement step-by-step execution.
- Implement active-state visualisation.
- Build the full automata editor.
- Implement language equivalence.
- Implement counterexample generation.
- Implement meaningful nondeterminism checks.
- Write and execute comprehensive tests.

## Milestone 4 — Remaining engines

- Implement graph engine.
- Implement binary representation engine.
- Implement pixel representation engine.
- Implement binary search engine.
- Implement randomised generation.
- Write and execute tests for all engines.

## Milestone 5 — Complete challenge bank

- Implement all 40 core challenges.
- Implement all 10 bonus challenges.
- Implement prerequisites.
- Implement hints.
- Implement educational explanations.
- Implement challenge generation.
- Verify solvability.
- Verify validation correctness.
- Create workshop route.

## Milestone 6 — Complete escape room

- Integrate all engines.
- Implement narrative progression.
- Implement room restoration.
- Implement clue inventory.
- Implement scoring.
- Implement achievements where appropriate.
- Implement workshop mode.
- Implement full escape mode.
- Implement practice mode.
- Implement final escape.
- Implement educational summary.

## Milestone 7 — Facilitator experience

- Implement facilitator dashboard.
- Implement workshop configuration.
- Implement shareable workshop URLs.
- Implement locally generated QR codes.
- Implement projector display.
- Implement local countdown.
- Implement results export.
- Implement optional local results import.
- Clearly document lack of real-time synchronisation.

## Milestone 8 — Security and quality assurance

- Audit answer exposure.
- Remove production debug utilities.
- Remove development fixtures from production.
- Disable production source maps.
- Run mathematical engine tests.
- Run challenge generation tests.
- Run end-to-end tests.
- Test responsive layouts.
- Test accessibility.
- Test performance.
- Fix identified bugs.

## Milestone 9 — GitHub Pages deployment

- Configure production build.
- Configure GitHub Actions.
- Verify repository subdirectory compatibility.
- Prepare deployment documentation.
- Verify production preview.
- Deploy if authorised and GitHub access is available.
- Verify the deployed website if deployment succeeds.

## Milestone 10 — Final audit

Review the complete application against every requirement in PROJECT_SPEC.md.

Identify:

- Missing features.
- Incomplete features.
- Placeholder interfaces.
- Incorrect mathematical behaviour.
- Broken interactions.
- Security weaknesses.
- Accessibility issues.
- Mobile usability issues.
- Documentation inconsistencies.

Fix all feasible issues.

Run the complete test suite again.

Verify the production build again.

Update all documentation.

Do not declare the project complete merely because the interface looks polished.

---

# 32. Definition of done

The project is complete only when:

- Exactly 40 core challenges are functional.
- Exactly 10 bonus challenges are functional.
- All six reusable puzzle engines work.
- All seven logic gates are correctly simulated.
- Students can construct circuits from scratch.
- Students can connect and disconnect wires.
- Circuit outputs update correctly.
- Circuit validation accepts logically equivalent solutions.
- Students can construct DFA machines from scratch.
- Students can construct NFA machines from scratch.
- Automata validation checks exact language equivalence.
- Weighted directed shortest-path challenges work.
- Randomised challenges remain solvable.
- All five acts work.
- Workshop Mode works.
- Full Escape Mode works.
- Practice Mode works.
- Bonus challenges unlock correctly.
- Progress survives browser refresh.
- The escape room visibly restores itself.
- The final escape sequence works.
- Educational explanations are present.
- Facilitator QR codes work.
- Workshop URLs work.
- The application works without a backend.
- The application requires no API keys.
- The application works locally.
- The application is GitHub Pages-compatible.
- The application is responsive.
- Production source maps are disabled.
- No complete answer bank is exposed in the production build.
- Security limitations are accurately documented.
- Automated tests have actually been executed.
- The production build succeeds.
- Deployment instructions are complete.

Public deployment itself requires appropriate GitHub account access and authorisation.

A visually attractive prototype is not an acceptable final deliverable.

---

# 33. Final instructions

Begin immediately.

First inspect the current project directory and development environment.

Create or preserve PROJECT_SPEC.md.

Create IMPLEMENTATION_PLAN.md.

Establish the project architecture.

Then proceed directly into implementation.

Do not respond with only an implementation proposal.

At the end of each milestone, briefly record:

- What was implemented.
- What tests were executed.
- What passed.
- What failed.
- Known limitations.
- What remains.

Continue automatically to the next milestone wherever possible.

Your responsibility is to deliver a complete, polished, mathematically correct and genuinely playable educational game.

The finished application should allow a high school student to begin with no computer science knowledge and progressively reach the point where they can construct a functioning digital circuit, design a finite automaton and solve a weighted directed network problem.

The game should be intellectually stimulating, visually engaging, accessible and memorable.

**ROOM 404: Exit Not Found**

**To escape the machine, you must learn to think like one.**

**Easy to learn. Difficult to master.**

Start building the application now.