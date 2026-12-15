# Campaign and learning map

Each mission adds a capability the ferry needs. The number in the left column is a permanent mission ID. Display names can change. A completed build gives the learner a part they can use or open later. A challenge on a fresh board checks whether the idea travels.

## Act I · Count what is waiting

| Mission | Build and purpose | Evidence to pass | New situation |
| --- | --- | --- | --- |
| M01 · One light | Join one shed switch to a roof lamp. Learn to follow a signal from source to destination. | The lamp tracks both switch positions. Unplugging gives a visible missing signal. | Find the loose lead in a rearranged board. |
| M02 · A switch moves a switch | Use a controlled contact to report an empty shed, then report either shed. Keep an inverter and an OR part. | Invert both input values. Verify OR on all four pairs. | Swap the two data contacts and predict which position changes the lamp. |
| M03 · The missing crate | Count two independent arrivals with two lamps. Keep the half adder. | Pass all four pairs, including two arrivals giving lamps **10**. | Reuse the part with passenger inputs and the lamp positions exchanged. |

**First playable boundary.** Stop here for the first learner trial. If a player can copy the wiring but cannot explain the two-lamp, revise the arrival demonstration before adding more bits.

## Act II · Add and remember

| Mission | Build and purpose | Evidence to pass | New situation |
| --- | --- | --- | --- |
| M04 · One more from next door | Add a carry input. Combine two half adders and an OR, or build another valid full adder. | For each of eight triples, the low lamp plus twice the high lamp equals the number of active inputs. | Predict both outputs for three active inputs, then find an omitted carry lead. |
| M05 · Four lamps | Chain four full adders, starting at weight 1. Keep a four-bit adder with a separate carry output. | Test all 256 operand pairs with initial carry fixed low. Explain the probe beyond weight 8. | Trace 3 + 5 across all four columns. Compare 15 + 1 with 0 + 0 at the carry probe. |
| M06 · Hold the count | Try a one-bit clocked cell. Select new data or feed its old value back to make a hold control. Repeat for four bits. | With Load low, hold the old count even as inputs change. With Load high, capture all four bits on the same edge. | Connect two cells in series and predict when a single pulse reaches the second output. |

## Act III · Choose the next job

| Mission | Build and purpose | Evidence to pass | New situation |
| --- | --- | --- | --- |
| M07 · Next row | Feed a three-bit count through the adder with one. Keep the low three bits. Select hold, next or a chosen address for the counter. | Show all eight increments including 7 to 0, every jump target and a hold. | Find the faulty connection that makes the counter wrap to row 0 after row 3. |
| M08 · Read a row | Make an eight-way selector from two-way contacts. Repeat across six columns so one address selects a complete switch row. | Read every address across all 256 patterns of a single column. Confirm row and bit order across all six columns. | Vary a switch in an unselected row. Predict when its value will appear. |
| M09 · Choose an action | Decode the top two bits into four operations. Detect a nonzero total, then use it to decide a jump. | Exactly one operation is active. For all 16 values, only zero makes the nonzero signal low. Check both outcomes of a conditional jump. | Compare values **0001** and **1000** to expose a detector that checks only one lamp. |
| M10 · Close the loop | Connect the program store, action signals, adder, accumulator, counter and halt cell. Wire what each state input receives on the next pulse. | Pass the next-state and assembled-board checks in the [machine specification](machine.md). Demonstrate a load, add, taken jump, skipped jump and halt. | Step a program with a jump to row zero. Identify the active row before and after the edge. |

## Act IV · Change the program

| Mission | Build and purpose | Evidence to pass | New situation |
| --- | --- | --- | --- |
| M11 · Last three crossings | Enter a countdown with switches. Repair a copy that repeats after reaching zero. | Capture the eight-edge reference trace, including the unchanged accumulator on jump edges and a halt at row 3. | Find the first bad decision when the jump condition is stuck high. Restore a tested component in the faulty copy. |
| M12 · A different manifest | Freeze the assembled hardware. Enter a program that adds 3 and 5 and stops. Then solve a fresh dispatch request. | Same hardware, distinct program rows. First job ends at 8. For the new job the checker compares all requested readings and the halt, including order. | One sample job starts at 4, adds 3 twice and stops. The readings are 4, 7, 10. Allow any legal program that produces them under the stated rules. |

### How to judge a new dispatch

The panel lists events, so a run that happens to finish on the right number cannot pass by accident. For the sample dispatch the required events are one load of 4, two additions of 3 and a halt. Show each event's resulting value. Allow intervening jumps that leave the expected event sequence intact. The broader machine checks already cover jump correctness. A run must halt within the displayed 64-edge allowance.

For assessment, give the learner a **different** starting value and increment small enough for both results to fit in four lamps. Tell them the events and target values up front. Save the chosen job with the attempt. Check that the hardware revision stayed fixed. The transfer task is to work out the program, so keep the completed example on a different board.

## What the player may reuse

A learner can revisit any earned part. Offer the next job as soon as its needed parts pass their own checks. Learners familiar with electronics can go directly to each required check. A prerequisite opens with its last working version. A hint never locks the next mission.

| New capability | Parts it uses |
| --- | --- |
| Half adder | Controlled contacts and the inverter from M02. The OR part supplies the initial failing example. |
| Full adder and four-bit addition | M03 and M02, then repeated M04. |
| Held register | Controlled contacts and the supplied clocked bit introduced at M06. |
| Counter | M05 and M06. Zero-extend the address for the four-bit adder. |
| Program store | M02's controlled-contact skill. M07 provides the first live address source. |
| Control and integration | M02 and M05–M09. M10 connects these verified parts. |
| Program challenges | A checked M10 board for M11. Both jobs in M12 reuse that board. |

The game may recommend a sequence while letting a returning player focus on a failed prerequisite. Never force a replay of a whole act because a draft changed.

## Connection to the original guide

Use the numbered sections of the [18-playlist watchlist](https://github.com/Jishnu-M-P/computer-from-scratch) as optional further study. The sources provide context for the activities. A completed video never counts as proof that a circuit works.

| Guide sections | Use in this plan |
| --- | --- |
| 01 · Overview | Offer a tour of where the inputs, sum, memory and next address live. Revisit the same tour after M10. |
| 02–03 · Materials and circuits | Explain the supply and return hidden by the switch symbols in M01. Reserve physical measurements and materials for a separate lab. |
| 04–05 · Relays, logic, storage | Connect M02–M06 to moving contacts and electronic switches. The clocked bit is the one supplied memory element. |
| 06–08 · Breadboard CPU | Use M04–M11 to prepare for registers, arithmetic and control. The larger eight-bit computer is a later step. |
| 09–10 · Processor board and peripherals | Future board with an address map and an input device. |
| 11 · First program | M08 and M11–M12 use manual switches. A loader requires writable memory later. |
| 12–14 · Assembler, compiler, runtime | Future software path. First translate named operations back to the switch rows the learner already knows. |
| 15–16 · Modern hardware and operating systems | Later comparisons once a machine can address data memory and perform input and output. |
| 17 · Chip fabrication | Optional explanation of how physical devices can implement the controlled switch. |
| 18 · Networking | Future challenge to transfer a reading between two independently clocked boards. |

## The next machine, if the first one teaches well

Start with a job the four-bit board genuinely cannot do, such as remembering a changing total for each of four sheds. Add writable data memory and explicit read and write phases. Next introduce an instruction register so the original instruction survives a multi-step operation. Only then introduce a shared bus, a wider datapath and an eight-bit program. Ask the learner to show why the extra storage and timing are necessary at each step.

Keep the original machine playable. New timing, bus ownership and instruction formats need a new machine specification and separate saved boards. The first campaign has a complete ending of its own.
