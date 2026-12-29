# C22/MIG15/TASK02/G43/EVAL/PAGE-SESSION-CHECK/01

**Result: PASS_OFFLINE_PACKAGE_ONLY / UI UNQUALIFIED.** Reservation: seq9422. The package passes its supplied negative checks and an independently authored full fake-page flow. No browser, Chrome, host transport, host, or product action was used. No offer or game-state commit was made. This EVAL does not qualify UI or host behavior.

## Recomputed package pins

All six files in the PAGE-SESSION package match their bytes and SHA-256 values:

- `adapter.cjs`: 12,098 bytes, `f102dd5dfd8937aa402eb01b2e28367f65b648c101bd0c93c0703100a4f8b33d`
- `adapter.test.cjs`: 4,298 bytes, `1aa2aa18d280a6a274e2c9e330f5fdad61f3a20e81a2de399ea722dd34d29b53`
- `artifact-pins.json`: 807 bytes, `5ef8ed969f00ed77f631731534bfc66c6728dee4e6a83488e065ae0d82fdcfdc`
- `input-pins.json`: 1,242 bytes, `a7abb0fb04d8a6e7267c579b97f30e2c125067b26b345e175aae061d64dbe7d2`
- `README.md`: 3,513 bytes, `d6d65b5346e8d1749f5b2ea4fe84c310da73c09f86638f1a3048d480a4da4a6a`
- `RESULT.md`: 2,494 bytes, `80d9b8a6220be5dbb40c864ae7e4de3251a8dc5087c4a6120387362936203b87`

The frozen tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81` and `gra/src` subtree `fa48f4cad9ee345819df5bf6f790a10f09df7502` exist in the local repository. Within that tree, `newGameFlow.ts` has blob `a525d3571bae5a39ead76a4204015fa9111f1459`, and `e-start-params.json` has blob `2186f87f102275eb2b72c2f95d6c413018fec6a7`, matching `input-pins.json`.

**Provenance caveat:** `input-pins.json` also lists `mainTsSha256` `b7c6aef55c8afa97aa6499326e5851c4ba074ecd517baa8bf3353150222ada78`. The raw bytes for `gra/src/main.ts` at the pinned `cfbe` tree hash to `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`, and no local `main.ts` copy under `The-Game` or `scratch` matches the listed SHA-256. The tree and relevant wizard/data blobs are pinned, but this extra `main.ts` digest could not be reconciled.

## Contract checks

The frozen `newGameFlow.ts` confirms the configuration CTA itself sets the wizard to the epoch step; one next control advances to civilization choice. Seat 2 requires enabling the second-human toggle and opening its own visible step. The adapter selects `Grecy` and `Rzymianie` by visible card label in the non-AI grid, then requires the Roman seat selection, Greek exclusion, `Blisko`, and zero selected AI cards before starting the game.

The independent fake-page flow passed the complete visible-heading path, confirmed those two human seats, preserved and returned the identical page, and stopped with the interhuman diplomacy overlay visible before an offer. The proposal control was only observed as present. No map, end-turn, send, commit, accept, reject, or counterproposal target appeared in the successful action log. On failures, the same page remained open and the flow did not open diplomacy.

Negative checks passed for AI seat 2, wrong seat 2 civilization, covered map, missing full-size map canvas, empty turn text, and turn text without a number. The supplied test additionally passed its no-click start readiness, wrong start label, seat 1 exclusion, hotseat overlay, and forbidden action selector checks.

Source review of the pinned tree shows `button[data-act="interhuman"]` invokes the overlay toggle. The callback clears unit selection and map-toolbar modes, then opens the diplomacy overlay; the offer submit control is separate. This adapter does not click it. `turnChanged` is initialized false in the report rather than measured again after opening the overlay, and map uncovering is sampled at one point. Therefore these offline checks show that the mocked flow issues no turn/send/map/commit action; they do not prove an actual product turn remained unchanged or that the full runtime map was unobscured.

## Verification

- `node --check adapter.cjs` — PASS.
- `node --check adapter.test.cjs` and `node adapter.test.cjs` — PASS (`PASS_OFFLINE_NEGATIVE_TESTS`).
- `node --check independent-page-session-eval.test.cjs` and the test — PASS (`PASS_INDEPENDENT_PAGE_SESSION_EVAL`).
- All tests used fake page objects and local source. No Playwright browser or host session was started.

Exact EVAL output pins are in `EVAL-MANIFEST.sha256` (self-excluded).
