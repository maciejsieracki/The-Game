# Operator checkpoint 37 — prepared live runner

- Parent documentation commit: `aaa051d71ff0c94767f55876a316733589667f7a`.
- Product under qualification: `2063cf0ae1e87626c52077f11bb9206df8cdee61`.
- Build directory: `/dev/shm/ration-integration-output`.
- Runner: `35-dom-click-live-runner.cjs`; restart copy: `35-dom-click-live-runner.checkpoint.cjs`.
- Scope: runner and checkpoint artifacts only; no `gra/` changes.

## Prepared flow

The runner now requires both `.civ-emp-panel.open` and `.civ-emp-backdrop.open` after each Spichlerz open and before any checkbox read or click (initial open, pre-load divergence, and post-load verification). Its EOT selector remains the rendered `.civ-bottom-bar button[data-end]` control. The save/load sequence saves ON at T2, changes the setting ON→OFF, advances to T3, loads, then verifies the restored T2 and ON value.

## Static verification

- `node --check .../35-dom-click-live-runner.cjs`: PASS.
- `git diff --check`: PASS.
- Product source selector spot-check: `hud.ts` emits `[data-act="menu"]`; `bottomBarHud.ts` emits `[data-end]`; `empireDetailPanel.ts` emits the stockpile checkbox, close button, panel/backdrop nodes, and `.open` styles. Full selector review and save/load flow assessment are recorded in `36-evaluator-current-hud.md`.
- Chromium/live run: NOT RUN; waiting for coordinator to release the SAVESTATEFIX slot. Do not treat this checkpoint as live qualification evidence.

## Handoff

Working tree is prepared for the one authorized live attempt once the coordinator releases the slot. No product edits and no push were made.
