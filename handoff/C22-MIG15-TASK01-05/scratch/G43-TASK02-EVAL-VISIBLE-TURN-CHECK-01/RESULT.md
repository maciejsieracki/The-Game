# C22/MIG15/TASK02/G43/EVAL/VISIBLE-TURN-CHECK/01

## Verdict

`PASS_OFFLINE_VISIBLE_TURN_AND_GUARD_CHECKS; FIXTURE_ONLY; NO LIVE QUALIFICATION`

## Evidence

Recomputed every entry in the defense package `artifact-pins.json` and `input-pins.json`; all paths, byte counts, and SHA-256 values matched. Also recomputed the supplied `scratch/host-9702-dom/result.json` pin: 211 bytes, SHA-256 `f3d5496d3b1081434f28aaf879c7fe1801fc4adfbc12f66cb17db19056b94c7e`. The pinned report describes a visible `DIV.et-turn-lbl` directly inside `.civ-bottom-bar`, and separately reports `WORLD_READINESS_TIMEOUT`; this is inspected evidence only, not a host action.

Ran the defense package's `existing-page.test.cjs` offline; it returned `PASS_OFFLINE_EXISTING_PAGE_WRAPPER_TESTS`. My independent check executed the exact wrapper `readVisibleTurnLabel` and confirmed the query `.civ-bottom-bar > .et-turn-lbl:visible` parsed dynamic turn 23 from a visible, noninteractive DIV. Six negative cases rejected missing/hidden evidence, ambiguity, button or button-descended nodes, and invalid turn text. Five end, map, send, commit, and offer-submit targets are classified as forbidden; opening diplomacy remains permitted.

Source inspection and the package suite confirm the map proof still requires exactly one full-size canvas and `mapUncovered`, stable valid turn evidence, bounded loader wait, and the previous no-map-click/no-offer-send behavior. Covered map, missing turn, generation loader timeout, hotseat handoff, foreign overlay, disabled offer control, and failed hit test remain blocked by existing suite cases.

The raw frozen `main.ts` pin is `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`. The defense package's documented older claimed SHA `b7c6aef55c8afa97aa6499326e5851c4ba074ecd517baa8bf3353150222ada78` does not match; I independently confirmed the exact raw blob hash, and do not treat the older claim as valid.

## Limits

All checks were offline against pinned source, package fixtures, and the supplied host report. No Chrome, browser, host, product runtime, build, or product edits were used. This confirms fixture behavior and source contracts only, and does not qualify UI/product behavior.
