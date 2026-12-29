C22/MIG15/TASK02/G43/DEFENSE/SEAT-CARD-MATCH/01

# Offline seat-card correction

## Diagnosis from frozen inputs

The original operator package and its pins are from seq9144–9149. The 9144 host artifact is `scratch/host-9144-a/result.json` (4,595 bytes; SHA-256 `f6a06dc01c06dbc48f89471283b913015cd1aece34a429089ca29cdc63857c8c`). Its screenshot is on wizard step 4, “Ustawienia Rozgrywki.” Visible `GRECY` and other labels are under the opponent selector. Frozen source builds that area as `.ai-civ-grid`, while player cards are `.civ-layout > .civ-grid:not(.ai-civ-grid) > .card` with a nested `.cn` label. The CSS uppercases `.cn`; matching therefore normalizes visible labels and does not rely on their display case.

The start flow was one step too far. Frozen `newGameFlow.ts` wires the intro `.cta-hero` to set `curStep = 2`; the first `.nb.next` then advances to step 3, “Wybór Cywilizacji.” The OP clicked two `.nb.next` controls after the CTA, advancing from step 2 through step 3 into settings. Its named Greek-card search correctly found zero player cards there; the visible Greek card was an AI candidate and was explicitly excluded from the player selector.

The frozen `gra/data/e-start-params.json` default is `player_civ_id: rzymianie`. `showNewGameFlow` loads that into `selCiv`, then the player may explicitly select Grecy on the step 3 screen. In the seat 2 screen, source disables the selected seat 1 civilization and leaves other epoch-available cards selectable. With Grecy selected for seat 1, Rzymianie remains a valid seat 2 choice. The runner resolves both by exact visible `.cn` label and rejects duplicates, missing cards, disabled cards, or a mismatched screen heading.

## Correction and evidence boundaries

The corrected runner verifies the active heading before each player-card search. It removes the extra next click, checks the frozen default seat 1 label, selects Grecy by visible label, enables hot-seat, verifies the “Fotel 2 — Drugi Gracz” heading, and selects Rzymianie by visible label. No card is selected by index or random choice.

The independent evaluator reported `PASS_OFFLINE_PACKAGE_ONLY; UI/PRODUCT UNQUALIFIED` (seq9185 and seq9217–9222). It specifically noted that the old package did not require a nonempty turn label, did not reject a visible hot-seat handoff overlay, and lacked generic send/commit selector guards. The corrected package now rejects an overlay, requires rendered text matching `Tura N`, and routes each click through a guard that refuses map, end-turn, send, submit, commit, accept, and confirmation selectors. Offline tests cover these cases. No host/browser/UI qualification is inferred from those tests.

## Offline commands

```powershell
node defense.test.cjs
node launcher.cjs --offline-check
```

These commands exercise fixtures and verify the four pinned frozen build files. They do not bind a socket, use transport 8892, open a browser, launch Chrome, click the map, change a turn, or send/commit anything. No `--host-run` command was run in this defense.

The runner remains host-only and must be treated as unqualified for product behavior until separately authorized and independently evaluated host evidence exists. The evaluator also noted that `C22_HOST_FLOCK_HELD` and `C22_DISPOSABLE_COPY_ID` are trusted host-provided environment claims; this package does not independently prove those host facts.

## Frozen identifiers

- Tree: `cfbe3ae0`; `gra/src` subtree: `fa48f4cad9ee345819df5bf6f790a10f09df7502`.
- `gra/src/ui/newGameFlow.ts` blob: `a525d3571bae5a39ead76a4204015fa9111f1459`.
- `gra/data/e-start-params.json` blob: `2186f87f102275eb2b72c2f95d6c413018fec6a7`.
- Build files are pinned to the same four size/SHA-256 pairs as the original OP.

See [RESULT.md](RESULT.md) and [artifact-pins.json](artifact-pins.json) for the offline verdict and artifact pins.
