# Evaluator — report 34 DOM-click harness

Date: 2026-12-03 UTC. Read-only review of `7738b0c7456f6b9d945e0fa226c999b1627ecae2` in `/dev/shm/ration-int-github`. Product SHA under test: `2063cf0ae1e87626c52077f11bb9206df8cdee61`; base `main`: `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4`.

## Verdict

**BLOCKED / NOT QUALIFIED** for the full flow. The invalid panel-hidden assertion was corrected accurately: the empire panel stays mounted and `hideEmpireDetailPanel()` clears `.open` on the panel and backdrop. Attempt 34 observed the Spichlerz panel opening, the real checkbox DOM event and OFF→ON state, and a close-button DOM event. It then timed out on the former invalid assertion, before any turn, pause-menu, save or load operation. The corrected close assertion has not yet been run.

## Remaining concrete harness defect

The current load completion assertion is vacuous. Before opening the load dialog, the run already ended turn 1→2 and saved turn 2. At runner lines 156–157 it then clicks Load and waits for `world.turn === turn0 + 1`, which is already true *before* the click. The product's `loadBtn` handler removes the dialog synchronously and calls `opts.onLoad(id)`; the in-game callback starts `void loadGameFromSlot(...)` asynchronously. Thus dialog disappearance and the already-true turn test do not establish that load restoration finished.

The setting persistence assertion is likewise non-discriminating: the game is toggled OFF→ON, saved while ON, and loaded while still ON. `afterLoad === true` can pass if state was never restored. Make post-save state differ from the saved state (e.g. reopen Spichlerz and toggle ON→OFF), then activate Load and wait until the setting returns OFF→ON as a result of the restored save. Confirm turn/load state using an independently observable value that differs before vs after load, and only then claim restoration. The load row visibility does prove that a save entry with the requested label exists, but not that selecting it completed loading.

Other checked visibility semantics look consistent with source: empire panel uses `.open` classes; save/load dialogs are actually removed by `closeDialog()`, so their `hidden` waits are valid. No other definite harness defect found statically.

## Run limit and recorded checks

Report 34 says the one authorized gameplay run was consumed; the prior attempt had a pre-browser ENOSPC start, then the permitted run used `TMPDIR=/dev/shm/ration-integrated-browser-tmp` and reached gameplay. It explicitly says no repeat was made under the one-run instruction. A corrected rerun is therefore **not covered by the existing run authorization/limit** and must remain unrun absent a new owner signal. No Chromium was launched in this evaluation.

Static evidence at current HEAD: report records `node --check` PASS and `git diff --check` PASS; I independently confirmed `node --check dyspozycje/autobot/runs/R-WEB-AUTO-RATIONS-AI-PARITY-Q1/34-dom-click-live-runner.cjs` and `git show --check` PASS. Prior 91/91 Chromium suite and Vite build are separate earlier evidence, not proof of this modified runner's full flow.
