# C22/MIG15/TASK03/OP/MIG15-R3 — #43 refusal, deadline, and war-state fixture

**Status:** prepared test contract only; no scenario execution and no PASS claim.  
**Base:** candidate F1020 `0168941e3d084207402bd8fc4c21457764b3f703`.  
**Scope:** #43 explicit rejection, unanswered-offer timeout, exact `offerTurn + 1` boundary, pair-scoped war effects, and isolated deal-expiry boundary.

## Correction and source anchors

This version addresses the R2 fixture gaps: the expiry-control deal is explicitly at turn 33; the `(0,8)` pair has both a NAP and cyclic exchange; the cyclic item uses the source `ActiveDeal.handelSurowiecCykliczny` payload; deterministic city resource stocks and treasury balances are seeded. The turn-33 expiry probe is a separate branch because a `(0,8)` cyclic deal is removed by the timeout war at turn 31 and cannot independently demonstrate natural expiry at turn 33.

Read-only source anchors inspected in `scratch/candidate-mig15/gra`:

- `src/game/diplomacy-peace-lock.ts`: `truceEndOfferExpired` is `currentTurn > offerTurn`; `truceEndToWarCore` declares war only while status is `pokoj` and clears offer metadata/inbox.
- `src/game/diplomacy-treaties.ts`: `ActiveDeal` NAP/exchange kinds and cyclic item fields; `expireTreaties` retains `wygasaTura === null || wygasaTura > turn`.
- `src/main.ts`: `runDiplomacyTurnTick` orders `expireTreaties`, `tickCyclicResourceTradeDeals`, then `tickTruceExpiries`; war path calls pair-scoped `breakTreatiesOnWar` without voluntary penalty.

These are static anchors only. They do not prove execution or save adapter behavior.

## Fixture payload (canonical test input)

See the adjacent `fixture.json` for the complete typed branch state and expected observations. The timeout/rejection branch uses an `(0,8)` NAP and cyclic exchange, with starting resource stocks and gold. The separate `(0,9)` expiry-control branch uses `wygasaTura: 33` and never enters war, so natural expiry remains observable at T-1/T/T+1.

## Commands

Run from the migration-C22 workspace root. Preserve output and exit codes. Fixture parsing and source wiring checks are narrower checks; neither is a scenario PASS.

```powershell
$fixture = Resolve-Path 'scratch/C22-MIG15-R3/TASK03/fixture.json'
node -e "const f=require('./scratch/C22-MIG15-R3/TASK03/fixture.json'); if(f.baseCommit!=='0168941e3d084207402bd8fc4c21457764b3f703') process.exit(2); console.log('PASS fixture JSON/base identity')"
git -C scratch/candidate-mig15 rev-parse HEAD
Get-FileHash scratch/C22-MIG15-R3/TASK03/fixture.json,scratch/candidate-mig15/gra/src/game/diplomacy-peace-lock.ts,scratch/candidate-mig15/gra/src/game/diplomacy-treaties.ts,scratch/candidate-mig15/gra/src/main.ts -Algorithm SHA256
Push-Location scratch/candidate-mig15/gra
node tools/truce-end-main-wiring-test.cjs
Pop-Location
```

Scenario execution is **BLOCK** until an isolated runner can exercise the fixture through production state and save adapters. Do not treat the source wiring check as behavior evidence. A valid runner must use the exact candidate/source hashes above, record each assertion separately, and serialize/deserialize actual relation, offer/inbox, deal IDs and payloads, turn, city stocks, and balances. A manually assigned relation variable does not prove adapter persistence.

## Assertion order and interpretation

1. Evaluate the production deadline predicate at `(30,29)`, `(30,30)`, `(30,31)`, `(30,32)`. The offer is answerable through turn 30; the first timeout is turn 31.
2. Branch from independent copies of the turn-30 state. Rejection resolves the exact inbox ID, revision, and current modal token through the real resolver if available; invoke the same stale callback again and tick turn 31. Check relation, pair-local deal removals, unrelated deal survival, penalty count, and callback idempotence.
3. In timeout branch, keep the offer unanswered. From the turn-29 pre-tick snapshot, run turns 29 and 30 and record two successful deliveries/payments total (`buyer braz=4`, buyer gold=14); the pair remains peaceful at turn 30 with one offer. Save/readback without state drift. At turn 31, the third delivery/payment is checked while still peaceful, then timeout changes the pair to war and removes pair treaties. Turn 32 must preserve war state and counters, with no fourth delivery/payment.
4. In the independent expiry-control branch, no truce offer or war transition exists. Deal expiry is exactly 33: deliver at 32; remove before delivery at 33; remain absent at 34. This isolates the treaty clock from timeout-war removal.

## PASS / FAIL / BLOCK criteria

- **PASS (scenario contract, only after execution):** all four predicate boundaries match; rejection and timeout each transition `(0,8)` from `pokoj` to `wojna` exactly once; turn 30 remains answerable/peaceful; timeout transition occurs at 31; war remains invariant through 32; offer/inbox are cleared; only `(0,8)` treaties are removed; penalty count is zero; delivery/payment totals are 2 by end of turn 30 and 3 by end of turn 31, with no increment after war; save/readback is byte-equivalent for all named state; expiry-control deal delivers at 32 and is absent before turn-33 delivery and at 34. Pin source/base/fixture SHA-256 values for the same run.
- **FAIL:** any executed assertion differs, including an early/late war, deadline off by one, relation drift, stale callback double execution, missing/duplicate inbox or deal identity, unrelated deal mutation, penalty, save/readback drift, wrong economy counters, or delivery/payment at 33/34 in the expiry-control branch. Preserve the failure; do not call it BLOCK.
- **BLOCK:** exact candidate/source bytes cannot be pinned; production resolver, war callback, state adapter, save/readback path, runtime, or isolated runner dependency is unavailable; or the real relation/inbox state cannot be round-tripped. Name only the blocked assertions and keep completed independent checks separate. No runtime was launched for this artifact, so current scenario status is **BLOCK / not run**, not PASS.

## Provenance and limits

The fixture design was informed by read-only inspection of the R2 rejection/expiry contract and source anchors listed above. No product, Robocza, or history files were edited. The requested behavior remains unverified until the future host run produces source/fixture hashes, per-assertion results, process exit code, and readback digest.