# Implementation plan

**Current stage — planning.** Begin future coding at P1. The first deliverable a learner should try is P2. The first complete computer arrives at P4. Each phase tests a different claim about what learners can do for themselves.

## Order of work

| Phase | Depends on | Deliverable | Decision before moving on |
| --- | --- | --- | --- |
| P1 · Circuit rules | [Machine contract](machine.md) | A headless, deterministic switch and clock model | Can it show a real mistake and identify the original pin? |
| P2 · First session | P1 | M01–M03, playable and resumable | Can a beginner explain the second lamp and reuse the part? |
| P3 · Arithmetic and storage | P2 | M04–M06 plus nested inspection | Can a learner distinguish a live wire from a saved bit? |
| P4 · Working computer | P3 | M07–M10 plus a single-step panel | Does the player's assembled machine agree with the paper model? |
| P5 · Independent programming | P4 | M11–M12, fault repair and a fresh job | Can the learner change the task using only the switches? |
| P6 · First campaign release | P5 | Recovery, performance and learning evidence | Can learners finish and return on target devices? |

Each phase ends with a working example, a deliberately broken example and a short record of which checks passed. The [verification plan](verification.md) defines the cases. Keep game behaviour changes, their checks and any changes to the relevant specification together.

## P1 · Make a reliable bench without a screen

1. Establish the root TypeScript package and headless test runner. Define the pin vocabulary and board identities in [circuit and simulator](architecture.md#planned-folder-structure). Start with a manual switch, a lamp and one missing wire.
2. Define valid connections and errors before adding a renderer. A structural error must identify the affected instance and pin and leave the draft recoverable.
3. Settle contacts for all input combinations. Build a half adder from contacts in a test fixture. Compare it against the count of two independent inputs. Also run a deliberately wrong OR board.
4. Introduce one clocked bit and a shared pulse. Demonstrate hold, two-stage delay, simultaneous capture and reset. Prove that reordering instances cannot change an observation.
5. Expand a named part into two separate instances. Trace an output back through both levels. Reject recursive definitions and loops made solely of wires and contacts.

**Exit evidence.** The good and broken boards produce different results on the same two-crate case. The failure names the exact input and observed pair. A two-cell chain delays by two edges from initial input to final capture even if the drawing order is reversed.

## P2 · Give a beginner the first three jobs

Build this as three small increments. Use the exact scene in [Game design](game-design.md).

| Increment | Work | Acceptance demonstration |
| --- | --- | --- |
| One lamp | Add a minimal session, one mission definition, selectable endpoints, wire removal, undo and a lamp. Make the keyboard connection list use the same commands. | Wire, unplug and restore a lamp using touch alone and keyboard alone. Each control reports 0, 1 or missing correctly. |
| A useful part | Add a contact view, rail labels, live probes, comparison cases, and checks for inversion and OR. Save a verified part and restore its revision. | A new draft can use a saved inverter. A bad circuit remains available to edit after a failed check. |
| Two arrivals | Run the ferry scene from the actual lamps. Add a replay of the failing input, the hint sequence, part reuse and a saved next action. | Complete the half adder, close the game, reopen and reuse it with swapped output locations. Inspect the saved wiring. |

Use plain shapes and short labels until the interaction works. Watch a fresh learner try the task. If the learner knows the answer but struggles to connect pins, repair the controls. If they can connect pins but cannot explain a carry, revise the scene. Keep these failures separate.

## P3 · Make the player's parts scale

1. Let the player combine two saved half adders into a full adder and compare the eight input cases. Make the first differing bit traceable through child instances.
2. Add labelled ribbons and repeated instances. Preserve bit order across a split, a join, a save and an edit. Provide a four-column view for tracing 3 + 5.
3. Expose one clocked bit. Display old output and proposed input side by side. Build hold and load, then repeat them to make a register.
4. Support editing a part on a copy and opting into a revision upgrade. Recheck downstream behaviour on the new copy. Keep a previously passed board replayable.

**Exit evidence.** Inspect the carry chain for 3 + 5 and the extra carry for 15 + 1. Hold a stored value while the switches change. Two instances of the same register keep different values through a save and reload.

## P4 · Assemble the computer

**Start with two independent bench jobs.** The counter needs a controllable next address. The store needs an address source. Use manual address switches to test the store before connecting it to the counter. This keeps a reversed reader distinguishable from a bad increment.

1. Build the three-bit counter with advance, jump and hold. Build and certify one reader column. Repeat across all six switch columns.
2. Build operation decoding, detection of nonzero and control of the accumulator and halt cell. Keep the signal names and weights visible. Have the player connect the resulting paths themselves.
3. Check the state transition in isolation and the assembled wiring at its boundaries. Use an independent specification to compare every reachable and manually seeded boundary case described in [Verification](verification.md).
4. Add the eight-row switch panel, current and next row indicators, Step, Reset and bounded Run. Keep row decoding as an explanation of the selected switches. The player's circuit determines the next state.
5. Run both reference programs through the assembled board. Replay the same programs by hand and under Run. Compare full traces.

**Exit evidence.** Both programs produce the reference states on the same hardware. Breaking a carry, address wire or condition changes a visible result and yields a repeatable witness. Restoring the original part restores the trace.

## P5 · Show that the player can program it

1. Deliver M11 with an intact board first. Let the player enter the program, step it and save the trace. Then provide a labelled diagnostic copy with the jump condition held high. Allow stepping it even though its behaviour fails certification.
2. Compare the two traces at the first divergence. Let the learner probe the condition and replace the bad connection. Keep the verified machine intact for the final challenge.
3. In M12 lock the hardware revision. Only the program switches and execution controls are editable. Require both the sum job and a fresh dispatch using the [campaign rules](campaign.md).
4. Preserve the paired traces and the learner's final program in the local workshop. Let the player reopen the computer, inspect a part and try another program after the campaign.

**Exit evidence.** Someone can identify the wrong next address before the lamps change and produce a new sequence with unchanged wiring. Copying the final number into a load instruction fails the required event sequence.

## P6 · Decide whether the campaign is ready

- Exercise the primary journeys on a mid-range Android phone and a keyboard-driven laptop. Test small screens, reduced motion, a screen reader, interrupted runs, failed saves and an interrupted upgrade.
- Measure the largest legal assembled design and its check workload. If exhaustive testing interferes with interaction, batch it with cancellation or move only the checker into a worker. Keep the same deterministic rules.
- Validate the local content set with video access disabled. Add portable save recovery and test it against older records before calling progress durable across devices.
- Run the [learning checks](verification.md#learning-checks) with fresh players. Record where a learner can pass by copying and improve the transfer task there. Resolve misgraded circuits, inaccessible controls and loss of progress before expanding the campaign.

## What to decide later

| Uncertainty | Evidence needed | Decision |
| --- | --- | --- |
| Is the switch metaphor clear? | Observe players choosing data pins versus the control pin in P2. | Change labelling and the demonstration before adding more primitives. |
| Is the four-bit view too crowded? | Observe tracing a carry on a narrow phone in P3. | Improve focus and drill-down before adding board area. |
| Does evaluation need parallelism? | Separate interaction delay from verification cost on a real P4 board. | Isolate costly checks only if the measurement warrants it. |
| What should follow the first computer? | Ask successful players which useful job they still cannot program. | Prefer the next missing machine capability, such as writable data memory. |

Keep online accounts, a backend, multiplayer, a full electronics simulator, an eight-bit expansion and automated publishing outside these phases. Each would add a second problem before the main learning loop has been tested.
