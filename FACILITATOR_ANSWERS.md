# Facilitator challenge answers

For teachers / facilitators only. Every solo and practice puzzle uses a **fixed seed**
(`fixed|<challengeId>|0`), so these answers match what students see.

> Do not project or hand this file out during a live session. The deployed site does not
> ship this document in the app bundle.

Challenges on the standard workshop route are marked **✓ workshop**.

---

## 01. Emergency Power (`c01`) · **✓ workshop**

- **Topic:** logic
- **Engine:** circuit / explore
- **Question:** Turn the emergency power light ON (1).
- **Story beat:** The lights are dead. A small relay controls the emergency power, but it will not switch on by itself.
- **Gate:** AND · **Goal light:** 1
- **Answer:** Turn **both** switches ON (1), then Done.

---

## 02. Backup Generator (`c02`) · **✓ workshop**

- **Topic:** logic
- **Engine:** circuit / explore
- **Question:** Turn the backup generator light ON (1).
- **Story beat:** A backup generator can run from solar panels or from a battery. It needs at least one of them.
- **Gate:** OR · **Goal light:** 1
- **Answer:** Turn **at least one** switch ON, then Done.

---

## 03. Missing Component (`c03`)

- **Topic:** logic
- **Engine:** circuit / missing
- **Question:** Choose AND or OR so the circuit matches the truth table.
- **Story beat:** A gate has been ripped out of the power controller. The truth table still shows how it should behave.
- **Round 1 — Door controller:** The vault door opens only when both keycard readers confirm.
- **Answer (valid socket fill):** `{"g1":"AND"}`

---

## 04. Power Register (`c04`) · **✓ workshop**

- **Topic:** binary
- **Engine:** binary / setValue
- **Question:** Set the four binary switches so the register shows the target number.
- **Story beat:** The power register stores a number using four switches. It has been wiped, and must be set to the voltage level shown.
- **Target decimal:** **11** (set the 4 switches using weights)

---

## 05. Broken Display (`c05`) · **✓ workshop**

- **Topic:** pixels
- **Engine:** pixels / paint
- **Question:** Light the right pixels to rebuild the stored image.
- **Story beat:** The display terminal shows static. A backup image is stored in memory as a grid of 0s and 1s.
- **Icon to paint:** **lock4** (4×4 grid)

---

## 06. Network Discovery (`c06`) · **✓ workshop**

- **Topic:** graphs
- **Engine:** graph / route
- **Question:** Build a route of connected computers from the START to the DESTINATION.
- **Story beat:** The machine’s computers are connected by cables, but the map is damaged. A message must reach the destination.
- **Goal:** any
- **One optimal route:** G → D → E → C

---

## 07. Quick Transmission (`c07`) · **✓ workshop**

- **Topic:** graphs
- **Engine:** graph / route
- **Question:** Find a route with the fewest possible connections.
- **Story beat:** Every connection a message uses delays it. The urgent transmission must travel through as few connections as possible.
- **Goal:** fewest
- **One optimal route:** H → G → B → A

---

## 08. Missing File (`c08`) · **✓ workshop**

- **Topic:** search
- **Engine:** search
- **Question:** Find the hidden record number.
- **Story beat:** The main computer needs a lost file. The archive holds 16 records in sorted order. Each guess tells you whether to go higher or lower.
- **Target record number:** **4** (search 1…16)
- **Strategy:** always guess the midpoint of the remaining range (binary search).

---

## 09. Reverse Signal (`c09`) · **✓ workshop**

- **Topic:** logic
- **Engine:** circuit / explore
- **Question:** Turn the ventilation light ON (1).
- **Story beat:** The ventilation system should run only while the fire alarm is NOT ringing. The controller needs to reverse the alarm signal.
- **Gate:** NOT · **Goal light:** 1
- **Answer:** Flip the single input until the light is ON, then Done.

---

## 10. Exclusive Access (`c10`) · **✓ workshop**

- **Topic:** logic
- **Engine:** circuit / explore
- **Question:** Open the maintenance hatch (light ON).
- **Story beat:** A maintenance hatch has two keycard slots. For safety it opens only if exactly ONE card is used, never both.
- **Gate:** XOR · **Goal light:** 1
- **Answer:** Turn **exactly one** switch ON (not both), then Done.

---

## 11. Gate Detective (`c11`)

- **Topic:** logic
- **Engine:** circuit / identify
- **Question:** Name the gate that matches each truth table.
- **Story beat:** Sealed black boxes were found in the wiring. Each hides a gate. You can only see how it behaves.
- **Round 1 answer:** **NOT**
- **Round 2 answer:** **OR**

---

## 12. Administrator Code (`c12`)

- **Topic:** binary
- **Engine:** binary / convert
- **Question:** Complete the conversions between decimal and 8-bit binary.
- **Story beat:** The administrator terminal stores codes as eight binary digits. Convert between binary and decimal to unlock it.
- **Round 1:** decimal **230** → binary
- **Round 2:** binary → decimal **54**
- **Round 3:** decimal **189** → binary

---

## 13. One-Way Network (`c13`) · **✓ workshop**

- **Topic:** graphs
- **Engine:** graph / route
- **Question:** Find a route from START to DESTINATION without travelling against an arrow.
- **Story beat:** Some links in the damaged network only carry traffic in one direction. Arrows show the allowed direction.
- **Goal:** any
- **One optimal route:** A → H → G → D

---

## 14. Sequence Terminal (`c14`) · **✓ workshop**

- **Topic:** automata
- **Engine:** automata / explore
- **Question:** Play the machine, then correctly predict its next state twice.
- **Story beat:** The authentication terminal wakes up as a tiny state machine. It accepts codes that end in 1 — press buttons, then predict its next state.
- **Language:** accepts strings that ends with 1
- **Prediction 1:** after `(empty)`, press `1` → **q1**
- **Prediction 2:** after `1`, press `0` → **q0**

---

## 15. Find the Password (`c15`) · **✓ workshop**

- **Topic:** automata
- **Engine:** automata / accept
- **Question:** Discover a sequence of 0s and 1s that the machine accepts.
- **Story beat:** The terminal accepts a password only if the machine finishes in an accepting state after reading the whole sequence.
- **One accepting password:** `1`

---

## 16. Security Controller (`c16`) · **✓ workshop**

- **Topic:** logic
- **Engine:** circuit / missing
- **Question:** Choose the missing gate so the circuit matches the rule.
- **Story beat:** A gate burned out in the security panel. Fill the empty socket so the door rule works again — then a memory fragment appears.
- **Round 1 — Door controller:** The vault door opens only when both keycard readers confirm.
- **Answer (valid socket fill):** `{"g1":"AND"}`

---

## 17. Inverted Power (`c17`) · **✓ workshop**

- **Topic:** logic
- **Engine:** circuit / explore
- **Question:** Turn the cooling relay OFF (0).
- **Story beat:** A cooling relay is wired backwards: it switches OFF exactly when you expect it to switch ON.
- **Gate:** NAND · **Goal light:** 0
- **Answer:** Goal is often OFF: turn **both** ON so the light goes OFF, then Done.

---

## 18. Silent Alarm (`c18`) · **✓ workshop**

- **Topic:** logic
- **Engine:** circuit / explore
- **Question:** Turn the silent alarm ON (1).
- **Story beat:** The silent alarm must trigger only when BOTH motion sensors are inactive: nothing should be moving.
- **Gate:** NOR · **Goal light:** 1
- **Answer:** Turn **both** switches OFF so the light is ON, then Done.

---

## 19. Matching Signals (`c19`) · **✓ workshop**

- **Topic:** logic
- **Engine:** circuit / explore
- **Question:** Turn the comparator ON (1).
- **Story beat:** Two redundant sensors must agree before the system trusts a reading. The comparator should light up when both signals match.
- **Gate:** XNOR · **Goal light:** 1
- **Answer:** Make both switches the **same** (both 0 or both 1) so the light is ON, then Done.

---

## 20. Corrupted Circuit (`c20`)

- **Topic:** logic
- **Engine:** circuit / debug
- **Question:** Inspect the failing tests and repair the circuit.
- **Story beat:** A compound circuit has been corrupted. One part is wrong, and the circuit no longer matches its specification.
- **Puzzle:** Docking clamp — The clamp releases when the two arm sensors disagree (A differs from B), or when both B and C are active.
- **Answer:** Repair the circuit (gates/wires) until every truth-table row matches the rule.

---

## 21. Colour Recovery (`c21`) · **✓ workshop**

- **Topic:** pixels
- **Engine:** pixels / rgbMix
- **Question:** Reproduce each target colour using the RGB controls.
- **Story beat:** The display can show colours again, but every colour must be mixed from red, green and blue light.
- **Round 1 target RGB:** (64, 255, 255)
- **Round 2:** make colour **cyan**
- **Round 3:** match the swatch (tolerance 40)

---

## 22. Expanded Archive (`c22`)

- **Topic:** search
- **Engine:** search
- **Question:** Locate the hidden record within seven guesses.
- **Story beat:** The archive now holds 100 records. You have only seven comparisons before the security lock engages.
- **Target record number:** **28** (search 1…100)
- **Strategy:** always guess the midpoint of the remaining range (binary search).

---

## 23. Broken State Machine (`c23`) · **✓ workshop**

- **Topic:** automata
- **Engine:** automata / repair
- **Question:** Repair the transitions so the machine accepts exactly the required strings.
- **Story beat:** The authentication machine is damaged: some transitions are missing or point to the wrong state.
- **Must accept strings that:** ends with 1
- **Check examples:** `010` reject; `1100` reject; `10101` accept; `0010` reject; `01011` accept

---

## 24. Branching Authentication (`c24`) · **✓ workshop**

- **Topic:** automata
- **Engine:** automata / nfaTrace
- **Question:** Step through the inputs, identify the active states, and decide if each string is accepted.
- **Story beat:** A second authentication machine is different: on some inputs it can take more than one transition at once.
- **Trace these inputs in order:** `1110`, `00111`, `1010`
- **Answer:** For each string, select the final active state set, then accept/reject correctly.

---

## 25. Circuit Workshop (`c25`) · **✓ workshop**

- **Topic:** logic
- **Engine:** circuit / missing
- **Question:** Place the missing gate so the beacon follows the rule.
- **Story beat:** The engineering desk has one empty socket left. Fill it so the beacon rule matches — no free-form wiring needed.
- **Round 1 — Emergency override:** The override fires when button A or button B is pressed, and only while lock C is OFF.
- **Answer (valid socket fill):** `{"s1":"OR","s2":"AND"}`

---

## 26. Emergency Override (`c26`) · **✓ workshop**

- **Topic:** logic
- **Engine:** circuit / missing
- **Question:** Choose gates for both empty sockets so the override rule holds.
- **Story beat:** Panic buttons A and B should fire the override, but never while lock C is engaged. Fill the two empty sockets.
- **Round 1 — Safety lamp:** The lamp turns on when sensor A is OFF or sensor B is ON.
- **Answer (valid socket fill):** `{"g1":"OR"}`

---

## 27. Restricted Toolbox (`c27`)

- **Topic:** logic
- **Engine:** circuit / build
- **Question:** Build NOT using only NAND gates.
- **Story beat:** The toolbox is nearly empty. Only NAND gates remain. Surely a NOT gate can be made from them?
- **Build:** Build a NOT gate. Only NAND gates are allowed.
- **Answer:** Any circuit on inputs A matching that behaviour passes.

---

## 28. Binary Arithmetic (`c28`)

- **Topic:** binary
- **Engine:** binary / add
- **Question:** Add the two 4-bit numbers, including the carry bits.
- **Story beat:** The processor’s arithmetic unit is broken. Before repairing its hardware, practise adding binary numbers by hand.
- **Add:** 7 + 7 = **14** (enter 4-bit sum and carries)

---

## 29. Transmission Costs (`c29`) · **✓ workshop**

- **Topic:** graphs
- **Engine:** graph / costQuiz
- **Question:** Work out the total cost of each route, then decide which one is better.
- **Story beat:** Each cable now has a cost: transmission time or energy. The total cost of a route is the sum of its edge costs.
- **Goal:** cost quiz
- **One optimal route:** F → G → E

---

## 30. Cheapest Route (`c30`) · **✓ workshop**

- **Topic:** graphs
- **Engine:** graph / route
- **Question:** Find the minimum-cost route from START to DESTINATION.
- **Story beat:** Cost matters more than hops now. Find the cheapest way to deliver the transmission.
- **Goal:** cheapest
- **One optimal route:** D → A → B → H → G

---

## 31. Build a DFA (`c31`) · **✓ workshop**

- **Topic:** automata
- **Engine:** automata / build
- **Question:** Build a DFA that accepts every binary string that ends in 1.
- **Story beat:** The authentication module needs a new recogniser, and the blueprint is gone. You must design it from scratch.
- **Build a DFA that:** ends with 1
- **Hint size:** about 2 states for a minimal DFA of this language.

---

## 32. Build an NFA (`c32`)

- **Topic:** automata
- **Engine:** automata / build
- **Question:** Build an NFA that accepts exactly the strings 00 and 01, using a real branch.
- **Story beat:** Optional lab: build a branching machine that accepts exactly the codes 00 and 01.
- **Build a NFA that:** is exactly 00 or 01
- **Hint size:** about 4 states for a minimal DFA of this language.

---

## 33. Logic Synthesis (`c33`)

- **Topic:** logic
- **Engine:** circuit / build
- **Question:** Build a circuit that reproduces the truth table.
- **Story beat:** A mystery chip is specified only by its truth table. Nobody remembers how it was built.
- **Build:** Build a circuit that matches this truth table for inputs A, B and C.
- **Answer:** Any circuit on inputs A, B, C matching that behaviour passes.

---

## 34. Build a Processor Component (`c34`)

- **Topic:** logic
- **Engine:** circuit / build
- **Question:** Build a circuit with outputs Sum and Carry that adds bits A and B.
- **Story beat:** The processor cannot add. Rebuild its smallest adding unit: a half-adder that adds two single bits.
- **Build:** Add two single bits A and B. Sum is the right-hand digit of A + B. Carry is the left-hand digit.
- **Answer:** Any circuit on inputs A, B matching that behaviour passes.

---

## 35. Hidden Instructions (`c35`)

- **Topic:** binary
- **Engine:** binary / ascii
- **Question:** Decode the bytes into text using the ASCII table.
- **Story beat:** A message from the machine’s original engineers is hidden in a block of bytes.
- **Decoded word:** **KEY**

---

## 36. Final Image (`c36`)

- **Topic:** pixels
- **Engine:** pixels / decode
- **Question:** Rebuild the 8×8 image from its binary rows and read the clue.
- **Story beat:** The display holds an image containing an access clue, but only as raw binary rows.
- **Hidden digit:** **5**

---

## 37. Million-File Archive (`c37`)

- **Topic:** search
- **Engine:** search
- **Question:** Find the hidden record within 20 comparisons.
- **Story beat:** The central archive holds one million sorted records. You have 20 guesses.
- **Target record number:** **697531** (search 1…1,000,000)
- **Strategy:** always guess the midpoint of the remaining range (binary search).

---

## 38. Final Network Route (`c38`) · **✓ workshop**

- **Topic:** graphs
- **Engine:** graph / route
- **Question:** Find the minimum-cost route that obeys every arrow.
- **Story beat:** The exit door’s controller sits at the far end of a one-way, costly network. Find the best route.
- **Goal:** cheapest
- **One optimal route:** F → D → A → H → B

---

## 39. Advanced Recogniser (`c39`)

- **Topic:** automata
- **Engine:** automata / build
- **Question:** Build a DFA that accepts every binary string ending in 01.
- **Story beat:** The exit lock listens for a specific ending pattern. The recogniser must be rebuilt with almost no help.
- **Build a DFA that:** ends with 01
- **Hint size:** about 3 states for a minimal DFA of this language.

---

## 40. Master Override (`c40`) · **✓ workshop**

- **Topic:** automata
- **Engine:** automata / build
- **Question:** Build an NFA for strings ending in 00 or 11, then authenticate to open the exit.
- **Story beat:** This is the final lock. The authentication machine must recognise any string that ends in 00 or 11. Then, the recovered fragments will open the exit.
- **Build a NFA that:** ends with 00 or 11
- **Hint size:** about 5 states for a minimal DFA of this language.

---

## 41. Universal Gates I (`c41`)

- **Topic:** logic
- **Engine:** circuit / build
- **Question:** Build AND using only NAND gates.
- **Story beat:** Bonus lab: the parts store holds only NAND gates. Can you still build an AND gate?
- **Build:** Build an AND gate. Only NAND gates are allowed.
- **Answer:** Any circuit on inputs A, B matching that behaviour passes.

---

## 42. Universal Gates II (`c42`)

- **Topic:** logic
- **Engine:** circuit / build
- **Question:** Build OR using only NAND gates.
- **Story beat:** Bonus lab: now build OR from NAND gates alone.
- **Build:** Build an OR gate. Only NAND gates are allowed.
- **Answer:** Any circuit on inputs A, B matching that behaviour passes.

---

## 43. Circuit Optimisation (`c43`)

- **Topic:** logic
- **Engine:** circuit / build
- **Question:** Rebuild the circuit’s behaviour using fewer gates.
- **Story beat:** Bonus lab: a circuit works but wastes components. Reproduce its behaviour with fewer gates.
- **Build:** The loaded circuit implements a mystery gate, built the long way. Reproduce exactly the same behaviour using fewer than 4 gates.
- **Answer:** Any circuit on inputs A, B matching that behaviour passes.

---

## 44. Full Adder (`c44`)

- **Topic:** logic
- **Engine:** circuit / build
- **Question:** Build a circuit with inputs A, B, Carry In and outputs Sum, Carry Out.
- **Story beat:** Bonus lab: a half-adder cannot accept a carry from the previous column. Build the full adder.
- **Build:** Add three bits: A, B and Carry In. Sum is the right-hand digit; Carry Out is the left-hand digit.
- **Answer:** Any circuit on inputs A, B, Cin matching that behaviour passes.

---

## 45. Overflow Warning (`c45`)

- **Topic:** binary
- **Engine:** binary / overflow
- **Question:** For each addition, predict the stored result and whether overflow occurred.
- **Story beat:** Bonus lab: the register is only 4 bits wide. If a sum does not fit, the extra bit is lost.
- **Answer:** Complete the overflow rounds for seed `fixed|c45|0`.

---

## 46. Colour Decoder (`c46`)

- **Topic:** pixels
- **Engine:** pixels / rgbDecode
- **Question:** Decode the binary channels and reproduce the colour.
- **Story beat:** Bonus lab: the display receives colours as raw binary channel values.
- **Answer:** Match the on-screen colour / bitmap target.

---

## 47. Network Failure (`c47`)

- **Topic:** graphs
- **Engine:** graph / disruption
- **Question:** Find the cheapest route in the network that remains.
- **Story beat:** Bonus lab: a cable on the old route has failed. Traffic must be rerouted.
- **Answer:** Compare routes before/after the failed cable as shown on screen.

---

## 48. Pattern Recognition (`c48`)

- **Topic:** automata
- **Engine:** automata / build
- **Question:** Build a DFA that accepts every binary string containing 11.
- **Story beat:** Bonus lab: the intrusion detector must flag any traffic that contains two consecutive 1s.
- **Build a DFA that:** contains 11 somewhere
- **Hint size:** about 3 states for a minimal DFA of this language.

---

## 49. Parity Machine (`c49`)

- **Topic:** automata
- **Engine:** automata / build
- **Question:** Build a DFA that accepts every binary string with an even number of 1s (including the empty string).
- **Story beat:** Bonus lab: a parity check verifies whether a signal contains an even number of 1s.
- **Build a DFA that:** has an even number of 1s
- **Hint size:** about 2 states for a minimal DFA of this language.

---

## 50. Automata Optimisation (`c50`)

- **Topic:** automata
- **Engine:** automata / build
- **Question:** Build an equivalent machine with fewer states than the original.
- **Story beat:** Bonus lab: this recogniser works, but it wastes states. Some of them behave identically.
- **Build a DFA that:** ends with 01
- **Hint size:** about 3 states for a minimal DFA of this language.

---
