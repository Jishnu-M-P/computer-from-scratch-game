# Four Lamps

**Build a computer from scratch, one working circuit at a time.**

A storm has cut the radio link across a river. The ferry crew can still see four lamps on the workshop roof. Start with a switch and a lamp. By the last crossing, the computer you built will run a countdown. Then the crew will change the job, and you will change only the program.

**Current stage — through the final programming mission.** The browser prototype implements the two-shed counting lesson: build and verify a half adder from selectable logic parts. Progress saves in the current browser. The half-adder rules now live in a deterministic circuit module shared by live output and validation.

## Run it

Requires Node.js 20 or later.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To make a production build, run `npm run build`; to serve that build locally, run `npm run preview`.

Use **Jump to a lesson** near the top of the workshop to return to any available lesson or to the backup controls. Links appear as lessons unlock.

## One light

Connect the shed switch output to the roof lamp input. Flip the switch, then unplug the wire to compare an off signal with a missing signal. Use **Undo wiring** to reverse a connection or disconnection while keeping the current switch position. Passing the first check opens **Find the loose lead**. Follow the signal through the junction to locate the broken connection. The switch position, wiring and unlocked repair exercise survive reload and are included in workshop backups. Undo history lasts until you reload.

## A switch moves a switch

Use Shed A to select one of two data contacts. Wire the contacts to the fixed rails or Shed B to build an inverter and an OR circuit. Test each job, then swap the data contacts to see which cases break. Verified wiring is saved separately from practice edits and included in workshop backups. Use **Restore verified wiring** to copy it back to the practice board. The half-adder bench uses the verified OR circuit when you select OR.

## Two sheds

1. Toggle Shed A and Shed B to create arrivals.
2. Select a logic part and connect it to ONES or TWOS.
3. Use **Test the circuit** to check all four possible input pairs.
4. If a case fails, the game selects the first failing pair and shows the observed and expected outputs.
5. Connect XOR to ONES and AND to TWOS to certify the half adder. The lesson and circuit save locally.

Keyboard users can press `1`–`4` to select Wire, OR, XOR, or AND. Use Tab and Enter to activate the focused button.

Open **Field guide** to see why two outputs are needed. Use **Reset board** to clear the local lesson state.

## Full-adder lesson

Certifying the half adder saves its wiring in the workshop and backups. The full adder uses two copies of that saved part. Later edits to the half-adder draft leave both copies intact. Use **Copy certified wiring to draft** to return the bench to the verified wiring before trying another edit. Open **Inspect both half adders** to follow the signals from each copy to the lamps. When a test fails because a carry wire is missing, the checker points to the copy producing that carry.

Certify the half adder to unlock **One more from next door**. Two copies add A and B, then add the incoming carry. Complete the carry wiring to the OR gate, inspect the two intermediate outputs, and test all eight input combinations. The carry wiring saves in the browser.

## Four-bit addition

Connect both carry wires in the full-adder lesson to open **Four lamps**. Trace 3 + 5 from weight 1 to weight 8, repair the missing carry wire, then test every operand pair. Compare 15 + 1 and 0 + 0 to see how the extra carry distinguishes two results with the same four lamp values. Browser storage preserves the carry wiring.

## Clocked storage

Complete the carry wiring to open **Hold the count**. Use Load to capture the four switches on a single clock pulse. Use Hold to keep the previous value while the switches change. In series mode, reset the cells and trace a 1 from the first cell to the second over two pulses. The table shows both the stored bits and what the next pulse will capture. Stored bits reset when you reload the page.

## Program counter

In **Next row**, pulse the three-bit counter to advance, hold or jump to any of eight addresses. Repair the missing weight-4 wire to stop the premature wrap from row 3 to row 0. **Test counter** checks all 80 transitions and displays the first failure. The counter and its practice wiring reset on reload.

## Program store

In **Read a row**, edit the eight six-bit switch rows and use the manual address to see which row reaches the output. Repair the swapped address wires and run **Test row reader**. The six switches are ordered as two operation bits followed by four data bits. Edits to the switch rows survive reload; the practice address wiring resets.

## Instruction decoder

In **Choose an action**, the word from the row reader drives the LOAD, ADD, JNZ or HALT signal. Set the row’s operation bits to `10` to try JNZ. Compare accumulator values `0001` and `1000`, wire all four lamps to the detector, and use **Test action signals** to check every combination of instruction word and accumulator value. Practice detector wiring resets on reload.

## Assemble and run the CPU

In **Close the loop**, connect accumulator write, the jump path, and the halt latch. **Test wiring** runs a separate fixture without changing your switch rows. Edit the program in **Read a row**, then use **Step** for one pulse or **Run up to 64 pulses** to watch the machine advance. **Pause** stops on the last completed pulse. Step or Run again to continue from that state. The CPU uses the correct row reader wiring and its own three control connections. Editing a program switch or a CPU connection resets the CPU and keeps the last trace for comparison. Reload preserves the switches but clears the live CPU and traces.

## Countdown mission

In **Last three crossings**, enter a countdown in the program switches, connect the CPU wires, and capture the switch rows for practice. Step the intact board to record the eight-pulse reference, then step the diagnostic copy and compare where the address first differs. Restore the nonzero detector and repeat the trace to verify the repair. The verified countdown and repaired trace can be reopened after reload.

## Final programming mission

After verifying the countdown repair, open **A different manifest**. Lock the tested CPU wiring and use the switch board to write two programs. First load 3 and add 5. Then program a fresh dispatch that loads 4 and adds 3 twice. Each program must halt. The checker compares the ordered load, add and halt events and permits intervening jumps. Both jobs use the same frozen CPU wiring. Passing program rows are saved separately from the current switch board and replayed when you reopen the workshop.

## Workshop backup

If another tab changes the saved workshop, automatic saves from the older tab are blocked once the change is detected. Download a backup from that tab to keep its unsaved edits before reloading.

Use **Download backup** to transfer your half-adder work, carry wiring and eight program rows to another browser. **Restore backup** validates the JSON and asks before replacing the saved workshop. Older browser saves load automatically and are combined into one record on the next edit. Backups also carry the verified countdown and passing dispatch programs. Live registers and unfinished practice reset on reload.

## Campaign goal

| At the bench | What it teaches | What carries forward |
| --- | --- | --- |
| Count crates arriving at two sheds, even when they arrive together. | Why one bit cannot show three different totals. | A half adder with a sum and a carry. |
| Add two four-bit counts and hold the total after the switches change. | How carry travels and why a clock edge matters. | A reusable adder and a register. |
| Make eight rows of switches select one another. | How an address chooses an instruction and how a branch changes the order. | A program store, counter and control circuit. |
| Run a countdown, find a bad jump and load a different job. | How the same wiring can perform different tasks. | A four-bit computer the player can inspect down to the switches. |

A wrong answer should be traced through the actual circuit to a wire, a stored bit or a program row.

## Design documents

The original project plan remains the target for future implementation:

- [Implementation plan](docs/implementation-plan.md)
- [Game design and first playable session](docs/game-design.md)
- [Campaign and learning map](docs/campaign.md)
- [Machine specification](docs/machine.md)
- [Architecture and future folders](docs/architecture.md)
- [Verification and playtests](docs/verification.md)

The [companion watchlist](https://github.com/Jishnu-M-P/computer-from-scratch) provides optional background. The game should remain playable with the videos closed.

## Current limits

The prototype covers half-adder, full-adder and four-bit arithmetic, clocked storage and the program counter. The reusable part editor, accessibility and playtest evidence are still future work.
