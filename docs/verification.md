# Verification and playtests

There are three distinct claims to check. A correct board must work. A broken board must fail for an observable reason. A learner must be able to use the idea on a different job. These are planned checks. No game implementation or playtest results exist at this stage.

## Circuit behaviour

Judge results at the declared ports. Enforce the parts allowed by the mission. Allow different legal layouts and solutions, including changes in gate count and wire order. Every automated failure should return a reproducible input, a named observation, the expected and observed values, and the first differing edge where applicable.

| Check | Evidence required | Deliberate failure to catch |
| --- | --- | --- |
| Signal integrity | A connected low reads 0. Disconnecting it shows missing. Both branches of a fan-out agree. | Unwired pin silently treated as low, output-to-output connection, width mismatch. |
| Dependency ordering | Reordering parts, wire creation or instance IDs preserves behaviour. A pure contact cycle points back to its pins. | Result changes with drawing order or legal feedback through a cell is rejected. |
| Controlled contact | All eight combinations of control and two data inputs. Either data input must be able to affect the output when selected. | Swapped data sockets or control ignored. |
| Half adder | All four pairs. Check both bits against the number of active inputs. Try two structurally different valid boards. | OR as the only result, both lamps high on two arrivals, or reversed weights. |
| Full adder | All eight triples. Check the two-bit count independently of the half-adder design. | Lost incoming carry or omitted carry from the second half adder. |
| Four-bit adder | All 256 pairs. Compare the low four bits and carry out to ordinary addition. | Skipped middle carry, reversed ribbon, 15 + 1 treated as saturation. |
| Hold and load | All eight old-bit, data and enable cases. For a four-bit register, all 512 old-value, input and enable combinations. | Data leaks through while held, or an edge changes only some enabled bits. |
| Simultaneous edge | Two initially clear cells in series receive 1 then 0. After the first edge the pair is 1,0. After the second it is 0,1. | The second cell reads the first cell's new value on the same edge. |
| Counter | Every old address, all eight targets and each of advance, jump and hold. Include a jump to self and wrap at 7. | Increment after a taken jump, lost high address bit or failure to wrap. |
| Operation and condition | Four distinct operations, each selecting exactly one action. Check nonzero for all 16 values. | A detector looks only at the lowest bit or jumps when zero. |

Checks use new fixtures or isolated copies. A failed behaviour check can still be single-stepped whenever the circuit is structurally valid. A structural failure belongs to the editor and gets a location instead of a predicted signal.

## Checking the complete computer without guessing

A flat test of every switch panel would require 2⁴⁸ settings. Split the claim at the interfaces defined in the [machine specification](machine.md). The split is sound only while the connection restrictions hold.

| Claim | Coverage | Why it works |
| --- | --- | --- |
| A single reader column returns its addressed switch. | 8 addresses × 256 patterns = **2,048 cases** per distinct reader design. | Includes every possible setting for that column. |
| The six columns form the correct instruction. | Check the pin map against the labelled switch grid, shared PC and six designated outputs. Check each column's certified revision. Exercise a single high bit at every one of the 48 switch positions across all eight addresses. | The isolation check rules out cross-column shortcuts. The walking bit exposes a transposed row, bit or address. |
| The transition network computes the correct next state. | 16 A values × 8 PCs × 2 halt values × 64 words = **16,384 cases**. Feed the old cell outputs and row bits at the cut, then inspect every next-cell input. | All possible inputs to that combinational network are covered, including ignored operand bits and the halted state. |
| Those two claims describe this assembled board. | Verify the eight named cells, shared clock, reset, exact boundary bindings and lamps. Check every external driver and ensure each certified combinational region contains zero hidden cells. | An extra memory bit, a program wire bypassing the reader or an incorrect cell binding invalidates the decomposition. |

Keep the independent reference simple. For a selected word, use the [instruction table](machine.md#instruction-contract) and arithmetic to predict A, PC and H. Derive expected results independently of the student's gate graph. Hand-written traces test the reference as well. The game must never use the reference to update live outputs.

If a structurally legal board breaks the isolation assumptions, identify the offending boundary and let the player keep experimenting. Withhold the complete-machine certificate until the declared connections can be checked. Cache a result only for the exact circuit, interface map and rule version that earned it.

## End-to-end cases

| Situation | Required outcome |
| --- | --- |
| Countdown from 3 | Rows read in order are 0, 1, 2, 1, 2, 1, 2, 3. The accumulator after each edge is 3, 2, 2, 1, 1, 0, 0, 0. Halt first appears on edge 8. |
| Faulty countdown | Force the jump decision high on the diagnostic copy. First divergence is next PC on edge 7. A becomes 15 on edge 8. The good board is recoverable. |
| Sum on the same machine | LOAD 3, ADD 5, HALT gives A = 8, PC = 2 and H = 1 after three edges. Compare the hardware revision with the countdown. |
| Ignored bits | A nonzero jump with operands 1 and 9 selects row 1. For A = 0 both fall through. Every HALT operand holds PC and A. |
| Loop and boundary | LOAD 1 then JNZ 1 reaches the run limit after 64 pulses, with H clear. Resume can step again. A halt on the final permitted edge reports completion. |
| State controls | Extra steps after HALT produce no new trace. Reset clears all eight cells, preserves the panel and selects row 0. Manual Step and Run agree at every edge. |
| Final dispatch | Compare the ordered LOAD, ADD, ADD and HALT events to the assigned values. Check that a shortcut that simply loads the last value fails. A different legal row layout with correct events passes. |

**A precise boundary case.** Fill rows 0–7 with LOAD 15, ADD 0, ADD 0, ADD 15, JNZ 1, ADD 0, ADD 0 and HALT. One initial load, fifteen laps of four rows and three final instructions consume exactly 64 edges. Both Step and Run should report a halt at row 7.

## Progress and interaction

- **Resume.** Save on a half-wired draft, after a failed case, after a successful check and mid-countdown. Reopen the same draft, job and revision paused. Resume from the recorded edge without executing it twice.
- **Versioning.** Change an inner part used twice. Upgrade one instance on a copy. Compare both originals, both copies and the old trace. Their state must stay independent.
- **Competing changes.** Start Check, edit a wire, then let the previous result finish. Expect no unlock. Repeat a successful write after a simulated interruption and confirm a single award. Preserve both drafts when two tabs save.
- **Recovery.** Exercise an old format, a newer unknown format, exhausted storage and a partially migrated record. Verify visible recovery options and a usable previous checkpoint. Check that a recursive or excessively large import cannot replace a good board.
- **Access.** Complete M01–M03 and a program change using only touch, then only keyboard. Check the connection list and the active row with a screen reader. At a width of 360 CSS pixels, keep the current goal and outputs reachable while wiring. Verify that the same diagnoses survive reduced motion and greyscale.
- **Content.** Each required part must either be supplied at that point or come from an earlier reachable mission. Validate every mission with a known passing board, a plausible broken one and its expected witness. Recheck when a prerequisite or rule changes.

### Initial performance targets

On the chosen mid-range Android reference phone, record the device, browser and board size. Aim for visible feedback within 100 ms at the 95th percentile across repeated wire selections and steps. During the full check, aim to acknowledge cancellation within 200 ms. Measure on a nested M10 board and a small M03 board separately. Use those measurements to decide whether to change scheduling or rendering.

## Learning checks

Start with five beginners per formative round where possible. Use a new layout and withhold solution diagrams during the transfer task. Record which control confused the learner, the prediction, the first failed case, help used and whether they can explain the result. Keep anonymous observation notes. A small round guides redesign and cannot establish general effectiveness.

| Gate | Ask the learner to do this | Look for |
| --- | --- | --- |
| P2 | “Both sheds sent a crate. Show me which lamp should light, and make it work on the passenger board.” | The learner explains why two crates differ from one and uses the weights after the sockets move. |
| P3 | “The input changed while the clock stopped. What will the roof show now, and after a pulse?” | They distinguish current state, incoming data and load control. |
| P4 | “The lamps look right. Which row will run next, and which signal decided that?” | They use the old accumulator, active instruction and condition to predict the next address. |
| P5 | “Send these three readings to the other bank. Keep the wiring.” | They change the program, predict at least one step and produce the requested sequence. |

Use four independent successes out of five as an initial signal to proceed at each gate. A repeated misunderstanding deserves investigation even if other gates pass. If participants need an instructor to operate the bench, resolve the access problem before drawing conclusions about their grasp of the circuit.
