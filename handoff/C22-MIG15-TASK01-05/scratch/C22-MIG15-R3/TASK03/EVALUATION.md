# C22/MIG15/TASK03/EVAL/MIG15-R3

**Scoped verdict: BLOCK (scenario not run).** Static contract and source review are complete. No scenario runtime was launched, and there is no evidence for production resolver behavior, save/readback equivalence, or integrated state transitions. This verdict does not claim PASS or FAIL for those assertions.

## Identity and hashes

Independent SHA-256 measurements from the current workspace:

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `scratch/C22-MIG15-R3/TASK03/README.md` | 6,422 | `EB5E0981CDB5E1CAEF85ABD39054A8F8BF09AAEE694BF3A5EE5646BBA1B78E97` |
| `scratch/C22-MIG15-R3/TASK03/fixture.json` | 14,098 | `2270A9FB86EA050B8F88B74DC2E7A671FC4CED291D1A8CEFDC5661A0F91D46FA` |
| `scratch/candidate-mig15/gra/src/game/diplomacy-peace-lock.ts` | — | `D200E2DEE64F41CF9AA99086B08C299CC9D2FB4B0513EEA31E68E744813AB04D` |
| `scratch/candidate-mig15/gra/src/game/diplomacy-treaties.ts` | — | `78965960E9CA72D387947A601FB4CACE62AD1F840E10445A3AA15EB687909479` |
| `scratch/candidate-mig15/gra/src/main.ts` | — | `7537571640B3D34A6BFB60663B6D67B38D6721DCE36257B9762D1B8EFC913FA7` |

Candidate worktree HEAD is `0168941e3d084207402bd8fc4c21457764b3f703`, matching the fixture's `baseCommit`. These values pin the reviewed bytes only; they do not establish an execution result.

## Independent checks

- **Deadline:** Source `truceEndOfferExpired(offerTurn, currentTurn)` is `currentTurn > offerTurn`. For offer turn 30, the expected `false, false, true, true` at current turns 29, 30, 31, 32 is consistent. The first timeout is turn 31.
- **Expiry boundary:** Source `expireTreaties` retains a deal only when its expiry is null or greater than the current turn. Therefore `wygasaTura: 33` is present through turn 32 and absent at 33 and 34. In the main tick, expiry occurs before cyclic trade, so the isolated expiry branch correctly expects a turn-32 delivery and no turn-33 delivery.
- **NAP and cyclic trade fixture:** Initial state has a `(0,8)` NAP (`nap-0-8`) and cyclic exchange (`cycle-0-8`) with the source payload fields, sellers/buyers, 2 brass per turn, and 3 gold per turn. Starting owner 8 brass is 12 and owner 0 gold is 20; this covers three successful 2-brass/3-gold deliveries. Expected cumulative results of 2 deliveries by turn 30 (`buyer braz=4`, `buyer gold=14`) and 3 by turn 31 are arithmetically consistent. Owner 9 has a separate unrelated `(0,9)` deal. The isolated expiry-control branch seeds owner 9 with 8 brass and owner 0 with 20 gold and expects exactly one delivery at turn 32 (`braz=2`, `gold=19`) before removal at 33.
- **War order and scope:** Static main-source review shows cyclic trade runs before `tickTruceExpiries`; the turn-31 timeout can therefore count the third trade before the war transition. The truce war port calls `breakTreatiesOnWar(a,b,false,{bezKary:true})`; pair treaty IDs are selected/removed by pair and the flag suppresses the voluntary-break penalty. These source facts support the fixture's intended order, pair scope, and zero voluntary penalty, but do not prove callback count, inbox state, or actual state persistence.
- **Rejection/readback:** The fixture provides exact inbox ID, revision, modal token, and a stale-callback requirement. The artifacts do not execute the real resolver or the save adapter. Those assertions remain blocked.

## Objections / blocked assertions

1. No isolated production-state runner was run or supplied with this evaluation. Thus rejection-at-30, timeout transitions, callback idempotence, actual inbox/offer removal, war callback count, exact pair-scoped mutation, penalty event count, economy counters, and turn-32 invariance have no runtime evidence.
2. There is no serialized state round-trip/readback digest for relation, offer/inbox, deals and payloads, turn, city resources, or gold. Save/readback equivalence is unverified.
3. The source hashes above pin these reviewed source files but do not demonstrate that a future runner uses these exact bytes or the named save adapter.

No product files or scenario runtime were changed/launched. The static review is complete; the blocked scope is the requested scenario behavior and persistence proof. Keep this result as **BLOCK / not run**, not PASS.
