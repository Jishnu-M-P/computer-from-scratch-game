# Four Lamps

**Build a computer from scratch, one working circuit at a time.**

A storm has cut the radio link across a river. The ferry crew can still see four lamps on the workshop roof. Start with a switch and a lamp. By the last crossing, the computer you built will run a countdown. Then the crew will change the job, and you will change only the program.

**Stage — design and planning.** This repository contains the specification for an original, single-player browser game. Implementation starts in a later pass. *Four Lamps* is the working title.

## What the player builds

| At the bench | What it teaches | What carries forward |
| --- | --- | --- |
| Count crates arriving at two sheds, even when they arrive together. | Why one bit cannot show three different totals. | A half adder with a sum and a carry. |
| Add two four-bit counts and hold the total after the switches change. | How carry travels and why a clock edge matters. | A reusable adder and a register. |
| Make eight rows of switches select one another. | How an address chooses an instruction and how a branch changes the order. | A program store, counter and control circuit. |
| Run a countdown, find a bad jump and load a different job. | How the same wiring can perform different tasks. | A four-bit computer the player can open and inspect down to the switches. |

The game keeps the actual circuit behind each part the player earns. A wrong answer can be traced through that circuit to a wire, a stored bit or a program row.

## Start here

| If you are deciding… | Read |
| --- | --- |
| What to build first and when to move on | [Implementation plan](docs/implementation-plan.md) |
| How a turn feels and how to help a stuck player | [Game design and first playable session](docs/game-design.md) |
| What each mission teaches and unlocks | [Campaign and learning map](docs/campaign.md) |
| What a wire, clock edge and instruction mean | [Machine specification](docs/machine.md) |
| Where the code will live and which parts may depend on each other | [Architecture and future folders](docs/architecture.md#planned-folder-structure) |
| How to check the machine and the learning experience | [Verification and playtests](docs/verification.md) |

## Two milestones worth distinguishing

**First playable session.** A beginner can fix a board that counts two simultaneous arrivals as one, test all four input pairs, save the part and use it again after reopening the game. This is the first test of whether the game teaches anything.

**First complete campaign.** On the same wiring, the player counts down from three, adds three and five, then programs a new task without a wiring diagram. The machine has a four-bit accumulator and an eight-row program store. Its two basic logic parts are a controlled switch and a bit that remembers a value on a clock edge.

The [companion watchlist](https://github.com/Jishnu-M-P/computer-from-scratch) provides optional background. The final switch-programmed exercise in the original guide inspired the machine. The game must be playable with the videos closed.
