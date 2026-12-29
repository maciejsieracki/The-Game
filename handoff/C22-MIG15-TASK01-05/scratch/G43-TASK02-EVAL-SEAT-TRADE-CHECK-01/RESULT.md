# C22/MIG15/TASK02/G43/EVAL/SEAT-TRADE-CHECK/01

## Verdict

`PASS_OFFLINE_SOURCE_AND_GATE_REVIEW; UI UNQUALIFIED; P8 HOLD; workflow STOP`

## Provenance and reproducibility

I independently rehashed all 12 entries listed by the OP `artifact-pins.json`; all sizes and SHA-256 values match. I also read back native events 13862–13880 for `C22/MIG15/TASK02/G43/OP/SEAT-TRADE-PATCH/01` from `scratch/C22-MIGRATION-20261227.sqlite`. They identify the OP native completion turn as `01a2c1ca-691a-7d53-a40a-34e68adf2b35`. The SQLite file pin and extracted rows are in `native-completion-evidence.json`.

The exact frozen tree is `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. I checked the raw Git blobs and OP source copies for `main.ts`, the interhuman diplomacy HUD, diplomacy audience, trade basket, and proposal engine. I initialized a separate temporary Git fixture from frozen `source-main.ts` and `source-interHumanDiplomacyHud.ts`; `git apply --check seat-trade.patch` and applying the patch passed. The patched files match the OP output on canonical LF content. Git’s Windows line-ending conversion changes raw bytes for the added/edited lines in this fixture, so the normalized comparison is recorded separately from all exact raw input pins.

The OP `hotseatTradeGate.test.cjs` ran and passed its RED/GREEN cases.

## Independent findings

- **Both seat directions and command path:** the audience launch checks the captured active owner against `ME()`, requires the other human seat to be next, and requires contact. Proposal creation uses those actual seat IDs. The gate tests both sender directions; proposal builders receive the active owner instead of a hard-coded owner zero.
- **Stale offers and acceptance:** captured UI callbacks check the opening owner, inbox responses check the current recipient, and negotiation acceptance rechecks the awaiting owner. Before acceptance, the wrapper checks active responder, pair, author, action, current city ownership, and current resources. A missing negotiation ID returns without action.
- **Gold and insolvency:** acceptance checks the author’s current treasury, accounts for per-turn multiplier, and then clamps both sides’ payload against current resources. The actual gold basket transfer calls the existing one-shot transfer path. Recurring resource deals are built through `buildHandelSurowiecCykliczny` and processed through `applyCyclicDeliveryOutcome`, which checks delivery/payment before transferring.
- **Cession and trade processing:** city items are restricted to peace or vassalization and must still belong to the giver; incoming city items are refused. Peace cession is preflighted before treaty execution, and the final transfer calls `transferCityByTreaty`. Trade outcomes continue through the existing proposal resolver and basket transfer functions.
- **One-time acceptance:** validation and preview occur before the synchronous acceptance path removes the table entry and applies the outcome. A repeat callback sees no matching entry and exits.
- **Balance privacy and solo path:** the audience state renders only `ownerTreasury(ME())` as the active player’s balance; the other-side card has no treasury field. The hotseat acceptance gate runs only for two human owners, leaving the AI/solo path outside the new gate.

## Limits

These are pinned source and pure-gate checks, not a live game run. No browser, product, or save mutation occurred. No full application typecheck/build or UI qualification was performed.
