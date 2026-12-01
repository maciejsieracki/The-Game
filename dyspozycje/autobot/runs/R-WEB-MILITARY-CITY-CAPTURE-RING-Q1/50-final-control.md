# Final Control — military city capture ring

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
ID: R-WEB-MILITARY-CITY-CAPTURE-RING-Q1
ROLE: independent Final Control
MODEL + EFFORT: routed as `gpt-6-luna/high` by the parent dispatch; this runtime does not expose a separate model/effort readback field.
BASE: `9b1d15444b0a08234eacdf72dfbc4eab0abd854f` (latest `origin/main` verified)
CANDIDATE: `91365f5cf5a6ee3bf5863858525965510405402a` (`CAPTURE-RING-wip/operator`)
IMPLEMENTATION: `d0bc42258d6d9a90879ecc7376ae250b5f32e662`

## Independent review

- Verified the candidate is based on current `origin/main` `9b1d15444b0a08234eacdf72dfbc4eab0abd854f`; the remote main ref still resolves to that SHA. The candidate diff is limited to the captured-city resolver/helper, runtime wiring, focused test, and this run's receipts.
- Read the production territory resolver and transfer helper. The capture snapshot identifies the winning `TerritoryNode` for each candidate hex, preserving city-distance/tie ordering and the existing fort-center and fort-shield rules. The transfer changes only improvements on those claimed hexes that have layers and whose recorded owner is the defeated city owner.
- Confirmed the production battle/siege/empty-city funnel reaches `applyCityCaptureToMap` only after the hostile-owner/war capture gates, and siege surrender calls the same snapshot/transfer helper. The snapshot precedes the capture population loss. No new call was added to peaceful cession, founding, fort construction, or revolt paths. This verifies the wiring plus helper behavior, not a full browser capture journey.
- Audited radius persistence: `captureTerritoryRadius` is optional for old saves, capped by `CITY_RANGE_CAP`, serialized with the city object, and used by the runtime city-node builders. It is monotonically retained on the city (`max(existing, snapshot)`), so it survives later population changes and follows the city through later cession/revolt. That lifetime is broader than the one capture event and broader than the current test's save/load check. It is consistent with preserving the pre-loss ring, but should stay visible to the integration owner as an intentional consequence; there is no test for later owner changes or future population growth/loss.

## Verification

- `node gra/tools/military-city-capture-ring-test.cjs`: **27 passed, 0 failed**.
- `territory-improvement-owner-test.cjs`: **34/34**.
- `perf-territory-index-equiv-test.cjs`: **6 PASS / 0 FAIL**.
- `ai-founding-territory-test.cjs`: **29/29**.
- `siege-surrender-enter-city-test.cjs`: **32/32**.
- `city-capture-pop-loss-test.cjs`: **29/29**.
- `peace-city-cession-and-rewar-test.cjs`: **8 PASS / 0 FAIL**.
- `city-founding-no-fort-takeover-test.cjs`: **53 passed, 1 failed (RF-18b)** on the candidate. I independently checked out exact clean base `9b1d15444b0a08234eacdf72dfbc4eab0abd854f` and reproduced the same **53/1** result, so RF-18b is pre-existing baseline debt, not a candidate regression.
- `(cd gra && npm run typecheck)`: **exit 0** (TypeScript 5.9.3).
- `git diff --check origin/main...HEAD`: initially flagged trailing spaces in the Evaluator receipt only; removed that formatting whitespace without changing its wording. Final check including this receipt: **PASS**.

## Verdict and handoff

No functional defect was found against the frozen capture goal and listed gates. **PASS-WITH-NOTES**: the permanent city-scoped radius floor is the main lifecycle consequence to carry into integration notes; RF-18b remains independently reproduced baseline test debt. The candidate is ready for the orchestrator's integration decision after review of that note. This stage made no merge, deploy, or main update.

FC report commit `4cc7795acca19f91d3d0a36bd386f52b23acb61c` was pushed to the existing WIP branch. Remote readback confirmed that SHA on `CAPTURE-RING-wip/operator` and confirmed `main` remains `9b1d15444b0a08234eacdf72dfbc4eab0abd854f`. `DEPLOY/PUSH`: game deploy **not performed**; report push and readback completed.
