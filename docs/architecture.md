# Architecture and repository layout

Use one small, static browser application. The simulator owns physical behaviour, the lesson checker judges that behaviour, and the interface shows the evidence. The player must be able to make a wrong but legal circuit and see it behave exactly as wired.

## Decisions for the first implementation

| Decision | Reason | Revisit when |
| --- | --- | --- |
| TypeScript, one package, Vite, standard HTML controls and an SVG wire layer | Run the same small logical model in a browser and in fast tests. Labelled controls work with touch and keyboards. Wires can scale independently. | A measured problem on the full board justifies changing the drawing layer. |
| Fixed functional sockets with movable parts and automatic wire paths | The problem is where a signal goes. Make drawing a neat wire optional. A crossing is always cosmetic. Fan-out is explicit at a port. | A later physical breadboard lesson needs topology such as connected strips. |
| Pure, discrete simulation on the main thread initially | One pulse is a short, reproducible transaction. Preview, single-step and headless checks share the same semantics. | Full checking blocks interaction beyond the budget in the [verification plan](verification.md). Move checks behind a worker boundary first. |
| Versioned local lessons and local progress in IndexedDB | A learner can return to a half-built board. Play requires no account or video streaming. | A tested need for cross-device recovery remains after portable saves. |
| One definition for each player's part, private state for each instance | Sharing wiring preserves the learning history. Independent memory permits two identical registers to store different counts. | Keep this invariant even if internal evaluation is optimised. |

The first version targets laptop and phone browsers. It should finish a loaded session with the network disconnected. A guaranteed cold start offline would require separate cache and update rules, so defer that promise.

## Planned folder structure

Only `README.md` and `docs/` belong in the planning commit. Create each remaining directory with its first real use. The paths below are the intended ownership boundaries and the phase that first needs them. See the [build sequence](implementation-plan.md) for the phase gates.

| Path | Owns | First needed |
| --- | --- | --- |
| `README.md` | Project purpose, current stage and reading order | Planning |
| `docs/` | Game, curriculum, machine, architecture, verification and delivery decisions | Planning |
| `src/circuit/` | Board definitions, pins, named bundles, instance expansion, structural diagnostics and source paths | P1 |
| `src/simulator/` | Settling, clock edges, reset, bounded runs and immutable observations | P1 |
| `src/lessons/` | Mission rules, permitted parts, check orchestration, evidence, progress requirements and hints | P2 |
| `content/missions/` | One folder per stable mission ID with the brief, starting board, checks by name, text and transfer task | P2 |
| `src/workbench/` | Connection and part edits, undo history, probes, selection and view coordinates | P2 |
| `src/ui/` | Bench, connection list, lamps, program panel, trace and mission views, including keyboard and touch controls | P2 |
| `src/app/` | Session ownership, command ordering, cancellation, navigation and coordination of saves | P2 |
| `src/progress/` | Drafts, atomic checkpoints, part revisions, migrations, recovery and later export | P2 |
| `src/machine/` | Four-lamp port names, row format, instruction labels and diagnostic presentation | P4 |
| `tests/fixtures/` | Independently specified valid and broken boards, traces and save versions | P1 |
| `tests/model/` | Circuit legality, arithmetic, state transitions and the independent instruction oracle | P1 |
| `tests/journeys/` | Browser checks across lessons, accessibility, input, save and recovery | P2 |
| `tests/content/` | Mission dependencies, available parts, solvability and hint evidence | P2 |

Keep a single dependency manifest and build entry point at the root when implementation begins. Introduce test tools with their first checks. A fast TypeScript test runner and browser automation are sufficient. Declare the browser-facing contract before choosing additional UI libraries.

## Who may call whom

The arrows show allowed calls. The session passes observed results back to the views. It also supplies the checker with the exact board revision to test. Content is data selected by the lesson layer.

```mermaid
flowchart TD
    U["Bench and text views"] --> A["Session"]
    A --> W["Workbench edits"]
    A --> L["Lessons and checks"]
    A --> S["Simulator"]
    A --> P["Progress store"]
    W --> C["Circuit definitions"]
    L --> S
    L --> M["Machine vocabulary"]
    S --> C
    L --> D["Mission content"]
```

- The session is the only writer of live session state. The simulator receives a fixed board and explicit inputs. It never reads a clock, browser storage, lesson ID or animation frame.
- The lesson layer exercises the same simulator as the player on a separate copy. Expected answers come from the mission's mathematical contract. A separate test oracle audits both. Keeping the expected instruction result out of the execution path prevents the simulator from silently fixing bad wiring.
- The workbench can reject an impossible connection, such as two drivers tied to one input. It cannot reject a legal design merely because a solution checker dislikes it.
- The UI can animate a recorded decision, even in reverse. Animation callbacks cannot commit a pulse or unlock a mission. Both the graphical bench and the connection list use the same edit operations.
- The progress store accepts versioned snapshots and returns validated data. Its job is durability. The session decides which board is active.

## Data that must survive changes

| Record | Stable identity and contents | Lifetime |
| --- | --- | --- |
| Part definition | Part ID, immutable revision, interface pins, internal board and exact child revisions | Shared by every instance using that version |
| Board revision | Instance IDs, parts, ports, wires, exported pins and local bench inputs | New semantic edit creates a revision. Positions and camera changes have a separate layout. |
| Machine snapshot | Board revision, program revision, manual switch values, logical edge, state bits keyed by instance path and cell ID | Valid only for matching revisions. Compiled array positions are transient. |
| Attempt | Mission ID and content version, current goal, job parameters, draft, layout, last check and assistance used | Resume on a stable action boundary. |
| Completion | Mission ID, rule version, tested board revision, earned part revision and transfer evidence | Preserve earlier evidence even after the learner begins a new draft. |
| Trace | Starting snapshot and ordered observations, including the first failed check if any | Keep the active bounded trace and the most recent comparison. Retain the two final job summaries separately. |

Stable pin IDs carry meaning. A translated label, changed display order or moved chip cannot redirect a signal. Keep program changes separate from hardware changes so M12 can prove the same computer ran both jobs. Manual test switches vary as inputs. Rewiring or replacing a part changes the hardware identity.

### Editing a part that another board uses

Suppose a player saves half adder revision 1, uses it twice inside a full adder, then edits the half adder. Make a draft from revision 1. After checking it, offer revision 2. The full adder still names revision 1 in both positions. Let the player upgrade either position on a copy, recheck the affected board and save a fresh revision. Keep old versions while any board, checkpoint or retained trace refers to them. Prevent a definition from including itself through its children.

### Running, checking and retrying

1. Finish an in-flight edge before accepting an edit. An edit pauses a run. Cancel future scheduled steps when the player resets, leaves or opens a replay.
2. Tag every check with the mission rule version, attempt, board, relevant inputs, job and program revision. Stop or discard an older result after any of those changes. A layout move alone preserves a valid result.
3. Run each test case from its specified starting state. Capture a minimal failure witness. Replay on a copy with probes enabled. Restore the actual draft and live snapshot on exit.
4. Commit the passed evidence, new part and next unlock in one transaction. Retrying the same success reuses the award. If storage fails, keep the working board in memory, label it unsaved and offer a retry.
5. Persist a stable draft after an edit, a step, a pause, a lesson transition and before leaving when possible. During Run, checkpoint bounded batches at edge boundaries. Resume paused at the last completed checkpoint. Never depend on a final unload event.

### Recovery expectations

- Give a checkpoint a save format version, machine version and revision number. Validate references and circuit structure before replacing a good checkpoint. Preserve incomplete but structurally safe drafts.
- Upgrade older records on a copy. Validate before committing. Preserve a readable previous checkpoint if migration or writing fails. An unknown newer format remains available for recovery. Explain the incompatibility.
- Use a revision check in the same transaction as the write. When two tabs edit the same attempt, preserve both drafts and ask which to reopen. Never silently combine wires.
- Portable saves, when introduced, carry the referenced part graph and content versions. Treat imports as bounded data. Reject cycles, missing references, invalid widths or excessive expansion before replacing local work. A format upgrade never grants completion by itself.

## What stays small

Keep authored lessons declarative. Choose from named checks such as a truth table, an edge sequence or a program trace. Add a new check type only when an existing one cannot express the learning goal. Mission text cannot run arbitrary logic. Retain the first failing input and its evidence. Discard passing test traces once the check finishes.

Compile wiring once per semantic revision. Reuse that dependency order when only inputs change. Use labelled hierarchy to render one level at a time. Before considering a second engine, measure how much time goes into drawing, expanding a circuit, settling one step and checking many cases separately.
