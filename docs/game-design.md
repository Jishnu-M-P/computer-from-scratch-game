# Playing Four Lamps

A learner who understands what a light switch does should be able to start. A learner who already knows binary should be able to demonstrate a working design and move on. Both should eventually be able to point at a wire and say why the next instruction will run.

## The ferry crossing

Two sheds send crates to a ferry. Their switches report whether a crate is waiting at each shed. At first the far bank needs a count. Later it needs a count that stays visible after a switch is released. Finally the operator must walk away while the board runs a sequence on its own. Each change in the job makes the previous solution insufficient in a way the player can see.

The far bank reads the same output pins the player can probe. For example, when a circuit reports one crate instead of two, the ferry leaves one place empty. Rewind the demonstration and repair it. The ferry never consumes lives, parts or progress.

The reward is a useful new part. Each part retains its wiring, tests and a small icon chosen by its function. Open an adder in a later mission to see the half adders inside, all the way back to a switch. A side bench lets the player try a variation without disturbing the last working design.

**A reason to play the same job twice.** After the first successful delivery, offer a repair with three spare controlled contacts. Let the player reuse the OR signal from the failed counter or start fresh with the inverter. Both routes can fit. For example, make OR and AND, then use AND to select between OR and zero for the ones lamp. The AND output also drives the twos lamp. Count the actual contacts inside saved parts so putting a box around a circuit never changes its cost. This optional challenge leaves the main route open.

## One turn at the workbench

1. **See the job.** The crew demonstrates a situation using a few objects. The player can inspect an example of the required output before seeing terminology.
2. **Predict.** Select a lamp pattern or the next active row. A choice pins a comparison beside the live result. The player can also run the board immediately. Predictions are practice.
3. **Build.** Pick a source and a destination, try a different connection, or open a part. A small tray shows only the parts available in this mission.
4. **Try it.** Toggle switches freely. Later, step one clock edge. Highlight the active path and leave the previous state available for comparison.
5. **Check.** Run the job on an isolated copy. If a case fails, offer to replay the first failure with actual inputs, expected lamps and observed lamps. A replay starts paused and leaves the draft intact.
6. **Keep it.** Save the verified part and try it in a new situation. Show the next use of that part before introducing the next term.

## The first session, in detail

Aim for one short sitting. Measure where beginners pause before setting a time target.

| Moment | What the player sees and does | What the system must reveal |
| --- | --- | --- |
| One shed | Tap the shed's output, then the lamp's input. Move the switch down and up. | A connected low signal reads **0**. An unplugged lead reads **?**. Remove the wire and compare. |
| A remote switch | A relay drawing shows a contact choosing one of two rails. Wire it to light the lamp when the shed is empty, then to report whether either shed is occupied. | Moving the control changes the selected contact. The labels **NOT** and **OR** appear after the behaviours are visible. |
| A bad delivery | Use that OR part to report a count. Try an empty dock, then each shed on its own. Now put a crate in both sheds. | The lamp still shows one. Two outlines on the manifest and one reported place expose the missing count. |
| A second lamp | Give the player a lamp labelled **2** beside **1**. Invite them to show two manually. Then hand the lamps back to the board. | Only the two-lamp should be on when both sheds have a crate. Keeping both lit means three. |
| The repair | Build a signal that means both and one that means exactly one. Let the player name, wire and test the outputs in either order. | The word **carry** belongs to the two-lamp. The ones lamp is the **sum bit**. The two signals together form a **half adder**. |
| Reuse | Save the part. On a fresh board connect the same part to two passenger switches with the output sockets in a different order. | The labels still determine the values. The player can open the saved part and find the same wires they made. |

The first repair has a simple solution with the available parts. Use the west input to control two switches. When west is low, pass east to the ones lamp and low to the twos lamp. When west is high, pass the inverse of east to ones and east to twos. Accept any legal circuit with the same behaviour. Keep this construction in the final hint and the design tests.

### What the check shows

The lamps read from left to right in decreasing value. The two input switches here represent separate crates of equal value.

| West | East | Lamp 2 | Lamp 1 | Ferry count |
| --- | --- | --- | --- | --- |
| Off | Off | 0 | 0 | 0 |
| Off | On | 0 | 1 | 1 |
| On | Off | 0 | 1 | 1 |
| On | On | 1 | 0 | 2 |

Start with the objects and values on screen. Offer the table when the player wants to compare attempts. The table becomes the part's record once the check passes.

### Help that responds to the fault

| Evidence | First response | If the player asks for more |
| --- | --- | --- |
| The ones lamp has no driver. | “This lamp has no signal yet.” Focus its input. | Highlight compatible output sockets with their names. |
| The low lamp matches OR on all four rows. | “One crate and two crates look the same. Try the last two cases side by side.” | Ask which lamp should go dark when the second crate arrives. |
| The lamps show three for two crates. | “Both lamps are lit. Together they're worth three.” | Isolate the ones output and compare the two cases where west is on. |
| Both outputs are reversed for every row. | “Check the numbers printed above the lamps.” | Trace each output to its labelled destination. |
| No known pattern matches. | Show the first failing input and let the player pick a probe. | Offer the smaller switch exercise, then a worked example on a copy. |

Use a specific diagnosis only when its evidence matches. A single wrong total rarely identifies the faulty wire. Let the player step through stronger hints without waiting or losing credit. Record completion separately from whether the player solved a fresh example unaided.

## Growing the interface with the machine

- **Bench.** Keep the job, the circuit and the current result visible together. Let the player select a wire to read its driver, value and destinations. Preserve positions across checks. A reset clears machine state. Undo reverses an edit. Replaying a check returns to the original bench on exit.
- **Parts.** Show named sockets and weights on a collapsed part. A breadcrumb opens each inner board in the context of that instance. Two copies of a register may contain different values. An edit creates a new version on the side bench.
- **Clock.** Introduce Step before Run. Display “now” and “after the next pulse” separately. On a step, show the row that was read, the decision it made and the row selected next. The PC may move while all four roof lamps stay unchanged.
- **Program.** Show the eight rows as switches first. A decoder can label the operation and operand beside a row once the learner has used the bit fields. A halt indicator distinguishes a finished countdown from a live board displaying zero.
- **Resume.** Show the last stable board, the last examined case and one specific next action, such as “Try both sheds together.” A restored running board opens paused.

## Input and access

Every connection can be made by selecting two labelled endpoints. Dragging is a shortcut. On a narrow phone, selecting a source opens a list of compatible destinations grouped by part. Keep a pinned strip for the output lamps while the player moves between the bench, the program and the current step.

Keyboard users can move between parts, enter the pin list, select a source, choose a destination and cancel. Provide a text view of connections with the same edit actions. A screen reader hears changes on demand, such as “Row 2, accumulator zero, jump skipped, next row 3.” Avoid announcing each intermediate wire during Run.

Use shapes, text and numeric values alongside colour. Offer reduced motion and instant step results. Sound is optional. There is no timed input. Keep optional videos behind a deliberate link so a learner can play the campaign on a slow connection.

The [campaign](campaign.md) defines each job. The [verification plan](verification.md) specifies the independent tasks that will tell us whether players can use what they learned.
