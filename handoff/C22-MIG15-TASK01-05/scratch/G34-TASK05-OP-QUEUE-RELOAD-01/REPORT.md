# C22/MIG15/TASK05/G34/OP/QUEUE-RELOAD/01

Status: BLOCK (preparation and source review complete; no runtime claim)
Created: 2026-12-28 UTC

## Scope and linkage

G33's `scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/g30-task05-queue-probe.cjs` is a public-DOM queue/leader observation probe. Its launcher verifies a 340-file Playwright Core manifest before launching that existing probe. It does not exercise production completion or save/load. R4 TASK18 supplies the closest queue intent/save/load scenario (`pending-queue-save-load.cjs`), but its own result is BLOCK: candidate HEAD/worktree/index do not meet the pinned clean-tree prerequisites. Its current assertions capture queued intent immediately after ordering and after reload; they do not prove completed production.

The candidate test hooks expose `selectedGeneral`, `ensureAndSelectGeneral`, `clearGeneralSelection`, `selectGeneral`, `queueIntents(cityId)`, `quickSave(slot)`, `loadSlot(slot)`, and `clearQueues`. These provide a route to observe queue intents per city, selected leader, loss of UI selection, and save/load persistence. The R4 fixture's `order(unitId, count)` performs production order acceptance; it is not a completed-turn production hook. Therefore the requested “after production” completion comparison needs a dedicated host implementation/fixture or an explicit narrowed definition before it can be claimed.

## Focused offline checks

- Read and compared G33 queue probe/launcher and R4 TASK18 queue scenario and result.
- Confirmed R4's saved result says BLOCK with pinned HEAD `0168941e3d084207402bd8fc4c21457764b3f703`, committed tree `10fd803ef6645120d6a27eb916aa055e84a8fcd5`, index tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`, and dirty worktree (38 status lines).
- Confirmed R4 `gra/node_modules` is an explicit gate prerequisite. G33's manifest records the required `playwright-core` package as 340 files and content SHA-256 `167ba45d12bc0d2bf40cac487929ed19ef00a21c45abc48da03e93eac450bf47`; the referenced package directory is absent in this workspace (`scratch/G33-host-pw1561/node_modules/playwright-core`).
- No Chrome, WSL, Codex CLI, build, game runtime, save, or host command was run.

## Required scenario assertions for host follow-up

1. Capture per-city queue intents and selected general before ordering.
2. Order in two distinct cities; verify each city's `(id, followGeneral, rallyGeneralId)` and selected leader.
3. Clear leader selection and verify stored queue intent is unchanged, with current selected leader null.
4. Save, clear queues, reload, and compare the normalized intent tuples city-by-city and the restored selection.
5. Capture again after actual production completion only if the host fixture can advance the relevant queue deterministically; otherwise record the step as unavailable, not PASS.
6. Use a fresh, separate result path and require approved host flock, muted headless sandboxed Chrome, and loopback-only routing. Browser must not be launched from this offline worker.

## Host command

Not executable from this worker: approved host Chrome, flock ownership, pinned clean candidate build, dependencies, and a production-completion fixture are not available here. The exact host invocation must be authored by the host owner around the above assertions. Existing R4 invocation (`node scratch\C22-MIG15-R4\TASK18\pending-queue-save-load.cjs`) writes beside an old report and does not satisfy this task's separate-result, mute, sandbox, and loopback requirements, so it is intentionally not presented as the host command.

## Source pins

Byte counts and SHA-256 values for the reviewed source files are listed in `source-pins.txt` in this directory. They pin reviewed inputs only; no source or product files were changed.