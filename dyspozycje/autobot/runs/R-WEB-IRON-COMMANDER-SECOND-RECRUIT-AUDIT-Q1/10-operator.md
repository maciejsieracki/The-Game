# Operator report — second General in the Iron Age

## Result and limits

No player save or other full game-state artifact for the reported case was present in the checkout or tracked tree. I therefore did not reproduce the owner's specific state in a live game. The bounded controlled scenario below uses the real `gra/src/game/generals.ts` functions and is synthetic; it checks the era cap only, not the complete UI, unit offer, economy, or spawn flow.

The cap path itself does not explain an inability to recruit a second General in the Iron Age: era IDs are Stone=1, Bronze=2, Iron=3 (`gra/src/main.ts:2647`), and `generalLimitForEra` is `max(1, floor(era))` (`gra/src/game/generals.ts:2-4`). With one living General and one queued, the Iron cap is 3 and another purchase is allowed by the cap gate. An actual denial could still come from no eligible capital offer, the capital's unit gates, resources, siege, or army-stack capacity; those inputs are absent without the reported save/state.

## Existing evidence and state lookup

- The run is registered in `dyspozycje/autobot/runs/R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1/00-dispatch.md` on intake ref `codex/auto-infra-roads-frontier-intake`; the handoff queue entry asks for a current-base scenario and explicitly calls for checking capital model, Sztuka wojenna, Koszary/upgrades, resources, counts, and message. The queue takeover is commit `330245aa3`; this audit uses base `b6e86da1d`.
- I searched `dyspozycje/REJESTR-PROSB-I-ZADAN.md` on both `HEAD` and the fetched intake ref for the run ID and the Polish second-General/Iron-age wording; no matching registry record was found. The item is present in the queue and has a dispatch on the intake ref, so registry reconciliation remains a documentation gap.
- Prior audit `R-CIV-ALL-TOPICS-ROBOCZA-20261027/42-operator-barracks-iron-gate.md` and `43-evaluator-barracks-iron-gate.md` cover the per-city Bronze+ Barracks gate. They report focused logic tests, and explicitly leave live UI transition behavior unmeasured.
- Searched the available workspace and tracked tree for `.sav`, `.civsave`, `savegame`, `saves/`, and Iron-specific state files. None were found. Tracked `gra/src/game/save.ts` is implementation source, not a save instance. The active checkout is sparse (`gra/package.json` only); game source and tests below were read from the pinned Git tree.
- The previous `general-capital-recruitment-order-test.cjs` describes a browser harness with explicit economy/persistence doubles; it verifies UI wiring and cap behavior in a constructed harness. `generals-purchase-runtime-test.cjs` starts a seeded new game and prepares a controlled scenario. These are useful controls, not evidence that the owner's Iron Age state was reproduced.

## Source trace

1. The Army panel mounts the General card only for the capital. It displays `Wódz: alive / limit · w kolejce queued`; when no eligible unit offer exists, it displays `Dowódca jest rekrutowany w stolicy, gdy dostępna jest jednostka do werbunku.` (`gra/src/ui/cityPanel.ts:8682-8704`). At cap, the exact code-supplied disabled reason is `Limit generałów epoki osiągnięty (N/L)` (`gra/src/main.ts:8410-8423`). These are source strings, not observed live messages.
2. `bestGeneralUnitForOwner` takes the owner's capital and builds its candidates through `purchasableUnits` with that city's production availability and the owner's unlocked technologies (`gra/src/main.ts:8290-8297`). Normal availability requires a unit to be current era or one era earlier, satisfy its technology, and have Koszary or an accepted Koszary upgrade in that city for Bronze+ units (`gra/src/game/production.ts:1240-1267`). In Iron, the General offer is selected from eligible mounted non-chariot units (`gra/src/main.ts:8370-8393`).
3. Offer counts are owner-wide: alive counts scan all runtime units with the owner's `ownerId` and `isGeneral`; queued counts sum General entries across all cities owned by that owner. The offer itself is returned only for the capital (`gra/src/main.ts:8400-8423`). The limit is per empire/owner, not per city or global across civilizations. A queued General reserves a slot (`gra/src/game/generals.ts:10-18`).
4. The UI sends the selected offer to `onPurchaseGeneral` (`gra/src/ui/cityPanel.ts:8710-8727`). The main purchase handler revalidates quantity=1, capital, offer ID/cost, and alive+queued cap with `attemptGeneralPurchase` before payment (`gra/src/main.ts:4972-4994`, `gra/src/game/generals.ts:83-94`). The normal transaction then checks treasury, city ownership, siege, stack space, unit availability, manpower, and stock before appending to the city's recruitment queue (`gra/src/main.ts:4994+`). Queue completion spawns a General only if the owner remains under the era cap (`gra/src/main.ts:4845-4859`, `8396-8399`).

## Controlled diagnostic

Fresh read-only sync before the diagnostic: worktree `codex/civ-iron-commander` at `b6e86da1d`, clean; `origin/main=b6e86da1d`; fetched intake ref `0e445a9b7afe126d7f34b85c82228783c66acfd7`.

Command: copied the pinned `gra/src/game/generals.ts` to `/tmp/civ-iron-generals.ts` and imported it with Node's built-in TypeScript stripping. This avoids installing dependencies or materializing the full checkout. It exercises the real exported `generalLimitForEra`, `canRecruitGeneral`, and `attemptGeneralPurchase` functions with synthetic roster inputs.

Output:

```text
{"scenario":"synthetic-iron","era":3,"alive":1,"queued":0,"limit":3,"allowed":true}
{"scenario":"synthetic-iron","era":3,"alive":1,"queued":1,"limit":3,"allowed":true}
{"scenario":"synthetic-iron","era":3,"alive":1,"queued":2,"limit":3,"allowed":false}
{"scenario":"purchase-control","accepted":true,"purchaseCalls":1}
{"scenario":"synthetic-at-cap","accepted":false,"purchaseCalls":0}
```

The existing full focused tests were not run: `gra/node_modules` is absent and `esbuild` cannot be resolved; the runtime harness also requires a browser build. No dependency installation or Chromium run was attempted. No gameplay or balance files were changed.

## Conclusion / requested evidence

The second-General claim is **not reproduced**. The isolated cap control allows a second General at Iron era when one is alive and none is queued; with two slots used it still allows a third, and rejects only at three total alive+queued. This does not establish that the specific save has those counts or that the capital has an eligible Iron-era General offer.

To finish the live diagnosis, obtain the owner's save or a full state capture from the failure and record: owner era value, all owned cities and which is the capital, each capital building/upgrades, Sztuka wojenna and other unlocked techs, all living `isGeneral` units, queued General entries across every owned city, treasury/manpower/relevant stock, siege and capital-hex stack occupancy, plus the exact visible disabled reason. Then replay the same save at the stated point and compare with a controlled Iron scenario. No gameplay-rule change is justified by current evidence.
