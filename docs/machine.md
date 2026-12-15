# The four-lamp machine

This document fixes the behaviour that the editor, simulator, lesson checks and replay must agree on. It also gives a person enough information to run a program on paper.

## Where the model starts

Two physical ideas are supplied. An ideal controlled contact chooses a signal. A clocked bit remembers a signal. The player builds everything between these ideas and a programmable machine. Constant rails, user switches, wires, probes, lamps and a common clock are bench equipment.

| Part | Contract |
| --- | --- |
| Low and high rails | Provide stable 0 and 1. A manual switch drives one value at a time. |
| Controlled contact | One control, two data inputs, one output. A low control copies the first input. A high control copies the second. All three inputs are required. |
| Clocked bit | Shows its saved value continuously. Samples its data input once at a common rising edge. Reset sets it to zero. |
| Wire and tap | One driver may feed many listeners. A probe or lamp observes a value without changing it. |
| Ribbon | An ordered bundle of individual wires. Each lane has a visible index and weight. Joining or splitting a bundle preserves that mapping. |

The relay drawing presents an ideal, directional selector. Supply, return and the clock distribution are built into the bench. No contact bounce, electrical loading, propagation delays or analog quantities are simulated. Opening a supplied cell ends at its timing diagram. This is the point to explain the limits of the model to the learner.

### Buildable with these parts

| Desired behaviour | Contact control | Data when low | Data when high |
| --- | --- | --- | --- |
| Invert X | X | 1 | 0 |
| X AND Y | X | 0 | Y |
| X OR Y | X | Y | 1 |
| X XOR Y | X | Y | Inverted Y |
| Hold or load | Load | Old cell output | New data |

For a half adder use XOR for the ones lamp and AND for the carry. For a full adder, first add the two input bits, then add the incoming carry to the first sum. Either half adder producing a carry sets the outgoing carry. Chain columns from weight 1 through 8. At the last column retain the extra carry as a probe.

## A legal circuit and a clock edge

1. Resolve each instance to an exact part revision. Each copy gets its own state. Expand nested boards into their internal pin connections while retaining a path back to every visible pin.
2. Check directions, widths, mandatory inputs, instance recursion and single drivers. Treat a clocked output as a source of the previous bit. Only its input is a destination for the next bit. With that separation the remaining data dependencies must be acyclic. A wire from a saved output back through a contact to the same cell's input is legal.
3. While editing, mark undriven inputs and affected outputs **?**. Show unaffected paths. Conservatively mark a contact incomplete even if only its unselected input is missing. Unused outputs are legal. Multiple drivers, unconnected required pins and pure contact loops must be resolved before a check or clock pulse. An incomplete board never earns a part.
4. Freeze the inputs and old cell outputs for a pulse. Settle the combinational paths in dependency order. Collect every next bit, then commit all of them together. Recompute the display from the new state. A change in drawing order cannot change the result.
5. Each trace entry stores the pre-edge state, row read, control decision, state after the edge and a revision reference. Derive finer wire readings by replaying that snapshot. An animation can reveal the decision in stages. Only a pulse changes stored bits.

A **probe** reads a settled value. **Step** advances one edge. **Run** repeats Step, pausing after at most 64 committed edges per request. **Pause** stops at an edge boundary. **Reset** clears all stored bits, including the halt flag, and returns to row zero. It preserves the program switches and the wiring.

## What is stored

| Name | Width | Meaning |
| --- | --- | --- |
| A | 4 bits | Unsigned accumulator, 0 through 15. It directly drives roof lamps 8, 4, 2, 1 from left to right. |
| PC | 3 bits | Program counter, 0 through 7. It names the row about to run. |
| H | 1 bit | Halted when 1. Reset is the only way to resume a halted run. |
| Switch store | 8 rows of 6 contacts | Two operation bits followed by four operand bits, most significant first. The user programs the rows while stopped. |

The eight clocked bits are the entire changing CPU state. The 48 switches keep their positions during execution. The machine has no writable data memory. Fetch, decode and arithmetic settle during one interval, with one instruction committed per pulse.

A new panel starts with eight **11 0000** rows. Dim unused operand contacts while still showing their actual state. Permit edits while stopped. The first program or wiring change after execution starts a new run at reset and archives the previous trace with its revision. Preview this consequence before editing. Moving a drawing or placing a probe is a view change.

## Instruction contract

Let **next** mean the current PC plus one, wrapping from 7 to 0. The operand is the unsigned value of the low four switches. Read all conditions from the state **before** the pulse.

| Bits | Meaning | A after the edge | PC after the edge | H after the edge |
| --- | --- | --- | --- | --- |
| 00 | LOAD | Operand | next | 0 |
| 01 | ADD | Low four bits of A plus operand | next | 0 |
| 10 | JNZ, jump if A is nonzero | Hold | Low three operand bits if A is nonzero, otherwise next | 0 |
| 11 | HALT | Hold | Hold | 1 |

**H takes priority.** For any supplied instruction when H is already 1, the hardware must hold A, PC and H. The interface stops dispatching pulses and appending trace entries once halted. A HALT instruction itself consumes one edge. A budget stop leaves H unchanged. A halt on the last allowed edge wins over the budget message.

ADD discards carry beyond the fourth bit. Thus adding 15 decrements modulo 16, including 0 becoming 15. JNZ ignores operand bit 3, so targets 1 and 9 select the same row. Teach the smaller encoding. HALT ignores the whole operand. A zero lamp pattern alone never stops the clock.

## Assembling the machine

The player wires the data and control paths. The workbench provides labelled boundary sockets so these three questions can be checked independently.

| Boundary | Required construction | What it lets us verify |
| --- | --- | --- |
| Row reader | Select a bit from eight contacts using the three address bits. Repeat that design on each of six columns. A shared address selects the same row in every column. | A single column has only 256 possible settings. Isolating the columns makes the larger store testable. |
| State transition | Starting at the eight old cell outputs and the six row outputs, follow the player's connections to the eight new cell inputs. Include the hold controls inside registers. | Every old state and every instruction can be tried without changing a saved game. |
| Assembly | Only PC selects the store. Only its six outputs carry program data to the transition circuit. Match each next-state bit to the right cell and map the lamps to A. | A good adder cannot hide a reversed program column, a swapped lamp or a connection around the row reader. |

One constructive route for M10 is to select between the operand and the adder result, then enable A only for LOAD or ADD while running. Combine all four A bits to detect nonzero. Select the jump target only for a taken JNZ. Select PC hold for HALT or an existing halt. Keep H set by feeding back the old halt combined with decoded HALT. Other legal circuits that satisfy the same boundary behaviour are valid.

## Paper trace A · Countdown

Program rows 0–3 are **00 0011**, **01 1111**, **10 0001**, **11 0000**. Leave the other rows at HALT. Start from reset.

| Edge | Row read | A before | Decision | A after | Next PC | H |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0 | 0 | LOAD 3 | 3 | 1 | 0 |
| 2 | 1 | 3 | ADD 15 | 2 | 2 | 0 |
| 3 | 2 | 2 | JNZ taken | 2 | 1 | 0 |
| 4 | 1 | 2 | ADD 15 | 1 | 2 | 0 |
| 5 | 2 | 1 | JNZ taken | 1 | 1 | 0 |
| 6 | 1 | 1 | ADD 15 | 0 | 2 | 0 |
| 7 | 2 | 0 | JNZ skipped | 0 | 3 | 0 |
| 8 | 3 | 0 | HALT | 0 | 3 | 1 |

The crew sees the changes 3, 2, 1, 0. The stepper shows eight edges. If the jump condition is stuck high the first divergence occurs at **edge 7**. The next PC becomes 1 while the lamps still show zero. The next addition makes the error visible on the roof.

## Paper trace B · New program, same hardware

Change rows 0–2 to **00 0011**, **01 0101**, **11 0000**. Start from reset.

| Edge | Row read | Decision | A after | Next PC | H |
| --- | --- | --- | --- | --- | --- |
| 1 | 0 | LOAD 3 | 0011 | 1 | 0 |
| 2 | 1 | ADD 5 | 1000 | 2 | 0 |
| 3 | 2 | HALT | 1000 | 2 | 1 |

At edge 2, carries travel from the ones through the twos and fours to the eights column. That lamp is the visible result of the two-crate lesson. The hardware revision must match the countdown run.
