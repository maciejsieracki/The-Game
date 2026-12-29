C22/MIG15/TASK02/G43/DEFENSE/SEAT-CARD-MATCH/01 RESULT — PASS_OFFLINE_DEFENSE_PACKAGE_ONLY; UI/PRODUCT UNQUALIFIED

## Exact issue and correction

The frozen wizard’s intro CTA already advances to step 2 (epoch). The OP then clicked two `.nb.next` buttons, skipping step 3 and landing on step 4 settings. The 9144 screenshot proves that the visible `GRECY` label was in the settings opponent AI picker. The OP’s player-card query excludes `.ai-civ-grid`, so zero matching player cards was the correct result for the wrong active screen.

The corrected runner verifies each visible screen heading, uses one next action to reach the player civilization screen, checks default Rzymianie from frozen Panel-E data, then selects Grecy and Rzymianie by normalized visible `.cn` label. It checks seat 2 availability and rejects duplicates, missing cards, disabled cards, and unexpected headings.

## Offline checks

- Syntax: `entry.cjs`, `launcher.cjs`, and `defense.test.cjs` pass `node --check`.
- `node defense.test.cjs`: `PASS_OFFLINE_DEFENSE_CHECKS`, including a pre-fix count-zero reproduction, settings screen/AI-grid distinction, default and named selection, second-seat availability, duplicate/disabled/missing refusals, overlay rejection, nonempty turn evidence, and map/end-turn/send/commit/accept/confirm guards.
- `node launcher.cjs --offline-check`: four frozen build pins pass.
- No host, transport, browser, Chrome, map click, turn change, send, commit, or product interaction occurred. UI/product remains unqualified.

## Inputs

- Original 9144 UI BLOCK: `scratch/host-9144-a/result.json`, 4,595 bytes, SHA-256 `f6a06dc01c06dbc48f89471283b913015cd1aece34a429089ca29cdc63857c8c`.
- Original OP bytes (seq9144–9149, independently pinned by the EVAL): `entry.cjs` 19,587 B / `b710f5f0e87263a814f347b48ea3fb9ba46dde2108d167cda246d9714f79ae2d`; `launcher.cjs` 711 B / `c4a346d6d204854a2be80b77b4777e396db72b609a5958669c34deb4ebec1afb`; `flow.test.cjs` 4,608 B / `acd900b9e01a70efa8fb48359271b6d2832c68393ba75a2db568582f885c9b9d`; `README.md` 4,102 B / `b1d0fb681377a87627cd2f00261d99b63fb313acf0b7d31d88f03799d0c2b84f`; `RESULT.md` 1,959 B / `177940fe78f239914fba1f6ce2ebde645358ef10e87e221526c3dfe406697e0b`; `artifact-pins.json` 780 B / `9a4d30cf5d118aaeb0e259c904bd9729305041f95b23df78c90b07b23d6d780d`.
- Frozen source tree: `cfbe3ae0`, `gra/src` subtree `fa48f4cad9ee345819df5bf6f790a10f09df7502`.
- Independent evaluator: seq9185, 9217–9222; verdict `PASS_OFFLINE_PACKAGE_ONLY; UI/PRODUCT UNQUALIFIED`. Its report/test pins are `RESULT.md` 3,247 B / `243cf0efd974a989a2fd8fce8abd00515b7b900d3580b7a928aef7f76c804d78` and `independent.test.cjs` 5,452 B / `93dc092b93985cea71259339f9a3c66a1ca52d706e8a93be910db19d86c2e18e`. Its three noted evidence limits are addressed by new checks and tests.

## Host status

`--host-run` was not executed. The evaluator’s host trust caveat remains: flock and disposable-copy claims are supplied by the host environment and are not independently verified by this offline package. A later host run would still need separate evaluation before any UI/product qualification.
