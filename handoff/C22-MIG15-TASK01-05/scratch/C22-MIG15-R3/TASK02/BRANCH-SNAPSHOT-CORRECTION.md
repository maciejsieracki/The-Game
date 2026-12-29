# TASK02 branch snapshot correction â€” MIG15-R3-CORRECT01

Key: `C22/MIG15/TASK02/OP/MIG15-R3-CORRECT01`  
Required base: `0168941e3d084207402bd8fc4c21457764b3f703`

This document corrects the single-snapshot contradiction in the original scenario. Branch G and Branch C are independent immutable input snapshots. Each branch is serialized and read back independently through the production save/load path; neither branch is derived by mutating the other. The JSON below is the canonical branch-input manifest, not proof that a production save has already been generated. Before runtime, the host operator must produce the actual serialized starting save for each branch and record its SHA-256 separately. No runtime was run for this correction.

## Source identity and preserved inputs

The originals remain unchanged. Their current byte sizes and SHA-256 values are:

| Source | Bytes | SHA-256 |
|---|---:|---|
| `audit-civ6/c22/restart/autobot-luna-v3.md` | 8982 | `631c39204bd9cfc53dca259a45d8917c098eb09acbc4edbe8e89d4be34b17eff` |
| `scratch/C22-MIG15-R3/TASK02/acceptance-scenario.md` | 11448 | `97babda61b62f29b84cfce972b2bca157cbf5cd5d11fa7db8e82875e0e4d967e` |
| `scratch/C22-MIG15-R3/TASK02/EVALUATION.md` | 1646 | `a4620eed35303d6d32e5a7634c13774eaaae99334c08eaac12c52a7a6c451f06` |

The five product source anchors cited by the original acceptance scenario were rehashed at the required base and match its recorded hashes:

| Source | SHA-256 |
|---|---|
| `The-Game/gra/src/main.ts` | `46c900a54981cc3e07e23c248e32025474d0b75a4561bc742bfc5b97b7edfe7e` |
| `The-Game/gra/src/game/save.ts` | `5c8e4768d049546e5e45bbeffc2c795bfee84c51461cb02439b0a7ce06e21c2c` |
| `The-Game/gra/src/game/diplomacy-truce-end-price.ts` | `e7f1852b9547462aced6433f00af96f602a3c81457f486d9ab64933946b140a4` |
| `The-Game/gra/src/game/diplomacy-peace-lock.ts` | `a7c4e08228aa05b02ed8acbd6558e53fdb010d36e07f600fadb488029ec59591` |
| `The-Game/gra/src/game/diplomacy-basket-transfer.ts` | `c2a9c5f4bc5681bc2d767a386fcecf319a448555789ae6b4b046de34f5dedd1e` |

The repository HEAD read was the required base. `The-Game` had no reported tracked or untracked changes. The hashes below cover the exact compact UTF-8 JSON text in each code block, with no BOM and no trailing newline. Recompute from the block contents before use.

## Branch G â€” resource settlement

Immutable manifest SHA-256: `01b278a84da421b214ce7ac68f7ee486e5a356d9ae8a6aed8ad900ff5745bfe0`

```json
{"schema":"C22-MIG15-TASK02-branch-input-v1","branch":"G","base":"0168941e3d084207402bd8fc4c21457764b3f703","turn":30,"pair":{"a":0,"b":8,"relation":"pokoj","truceInitiatorId":0,"armyA":100,"armyB":110},"offer":{"id":"diplo-truce-end-8-to-0-T30","from":8,"to":0,"owner":0,"revision":1,"inboxCount":1},"cities":[{"id":"C0-CAP","owner":0,"capital":true},{"id":"C0-ELIGIBLE","owner":0,"capital":false},{"id":"C8-CAP","owner":8,"capital":true}],"deals":[{"id":"trade-0-8-cycle","pair":[0,8],"cadence":"each ordinary turn","lastDeliveryTurn":29,"payload":"cyclic resource exchange; exact production payload captured in run manifest"},{"id":"trade-0-9-control","pair":[0,9],"cadence":"scheduled turn 35","lastDeliveryTurn":29,"payload":"distinct non-interference exchange; exact production payload captured in run manifest"}],"ordinaryNegotiations":[],"balances":{"payer":0,"payee":8,"payerGold":"must cover runtime quote plus second successful trade payment"}}
```

Preconditions: owner 0 is weaker, 100 vs 110 (10% advantage for owner 8), inside the inclusive 20% band. Production `truceEndPriceRule` must report `within`, payer 0, payee 8, currency `surowce`. Seed and record the actual production quote and the complete accepted tail plan; the payer's gold must cover that plan and the second successful trade payment. Do not prescribe a synthetic quote or hand-build the plan.

## Branch C â€” city cession

Immutable manifest SHA-256: `fac519e616db662e52fce3d37e4915d0ca2aa10c05f8077a2c833d17c42c3c98`

```json
{"schema":"C22-MIG15-TASK02-branch-input-v1","branch":"C","base":"0168941e3d084207402bd8fc4c21457764b3f703","turn":30,"pair":{"a":0,"b":8,"relation":"pokoj","truceInitiatorId":0,"armyA":100,"armyB":121},"offer":{"id":"diplo-truce-end-8-to-0-T30","from":8,"to":0,"owner":0,"revision":1,"inboxCount":1},"cities":[{"id":"C0-CAP","owner":0,"capital":true},{"id":"C0-ELIGIBLE","owner":0,"capital":false,"lastCity":false,"cessionPlanner":"must select this city and return full plan"},{"id":"C8-CAP","owner":8,"capital":true}],"deals":[{"id":"trade-0-8-cycle","pair":[0,8],"cadence":"each ordinary turn","lastDeliveryTurn":29,"payload":"cyclic resource exchange; exact production payload captured in run manifest"},{"id":"trade-0-9-control","pair":[0,9],"cadence":"scheduled turn 35","lastDeliveryTurn":29,"payload":"distinct non-interference exchange; exact production payload captured in run manifest"}],"ordinaryNegotiations":[],"balances":{"payer":0,"payee":8,"payerGold":"sufficient for ordinary trade"}}
{"schema":"C22-MIG15-TASK02-branch-input-v1","branch":"C","base":"0168941e3d084207402bd8fc4c21457764b3f703","turn":30,"pair":{"a":0,"b":8,"relation":"pokoj","truceInitiatorId":0,"armyA":100,"armyB":121},"offer":{"id":"diplo-truce-end-8-to-0-T30","from":8,"to":0,"owner":0,"revision":1,"inboxCount":1},"cities":[{"id":"C0-CAP","owner":0,"capital":true},{"id":"C0-ELIGIBLE","owner":0,"capital":false,"lastCity":false,"cessionPlanner":"must select this city and return full plan"},{"id":"C8-CAP","owner":8,"capital":true}],"deals":[{"id":"trade-0-8-cycle","pair":[0,8],"cadence":"each ordinary turn","lastDeliveryTurn":29,"payload":"cyclic resource exchange; exact production payload captured in run manifest"},{"id":"trade-0-9-control","pair":[0,9],"cadence":"scheduled turn 35","lastDeliveryTurn":29,"payload":"distinct non-interference exchange; exact production payload captured in run manifest"}],"ordinaryNegotiations":[],"balances":{"payer":0,"payee":8,"payerGold":"sufficient for ordinary trade"}}
```

Preconditions: owner 0 is weaker, 100 vs 121 (21% advantage for owner 8), strictly outside the 20% band. Production `truceEndPriceRule` must report `outside`, payer 0, payee 8, currency `miasto`. `C0-ELIGIBLE` is owned by payer 0, is neither capital nor last city, and the real cession planner must return a full plan selecting it. If that planner does not, the case is BLOCK; do not allow the source's resource fallback to count as a city-cession pass. Keep sufficient resources for ordinary trade.

## Exact outcome deltas

For each branch, capture the production quote, selected plan, its full item list, and pre/post ledgers. The expected settlement delta is exactly the selected production plan, applied once, with payer 0 and payee 8. No local approximation of price or transfer is an oracle.

- **G:** for every resource item `k` with planned quantity `q[k]`, `payerAfter[k] = payerBefore[k] - q[k]` and `payeeAfter[k] = payeeBefore[k] + q[k]`; all unlisted assets and both city ownerships are unchanged. Plan is full and covers the runtime quote. The pair becomes permanent peace; only the one matching inbox offer is cleared.
- **C:** `owner(C0-ELIGIBLE)` changes 0â†’8 exactly once; all other city owners are unchanged. City registry, capital mapping, units, and queues match the production transfer contract. Gold and resources have zero settlement delta unless the captured production city plan explicitly includes them; subsequent ordinary trade deltas are recorded separately. The pair becomes permanent peace and only the one matching inbox offer is cleared.
- **Both:** on turns 31 and 32, the `(0,8)` deal applies precisely its captured payload once and updates its delivery marker to the turn; the `(0,9)` control deal is scheduled for turn 35 and remains unchanged. Saving and loading produces zero ledger, relation, offer, city, or deal delta. The next ordinary turn after second readback again applies one scheduled `(0,8)` delivery.

The fixture must include full, concrete deal payloads, inventory values, and production snapshot fields in the run manifest and snapshot JSON. The compact manifests above state the branch identity and preconditions; they do not replace those production artifacts.

## Revised evidence criteria

Use separate branch run directories, e.g. `branch-G/run-<UTC>` and `branch-C/run-<UTC>`. Each must include the manifest hash above, actual production starting-save path and SHA-256, base HEAD, product source hashes, runner/fixture hashes, complete deal payloads, preflight conditions, runtime version, exact command, stdout/stderr, exit code, and structured snapshots/ledgers. Capture separate actual saveâ†’fresh-runtime-load round trips for each branch. Verify every cited path and digest from received bytes.

Before UI interaction, prove each branch's actual loaded army ratio, rule result, offer ownership/revision/count, and full deal payload. For C, also prove the city's eligibility and that the production planner selected it with a full plan. After settlement and each turn, compare the exact deltas above. Loading must cause no settlement or scheduled delivery. Retain screenshots, console output, process status, and independent recomputation artifacts. Independent review must use the exact same candidate bytes and must issue PASS with no open objection before any later release gate.

## Status

**BLOCK â€” runtime remains BLOCK.** This correction fixes the branch-snapshot contradiction in the acceptance contract only. No product files were edited and no runtime was executed. The canonical manifests are branch-specific fixture definitions, not evidence that the actual production snapshot/save adapter can construct or reload them. Missing production snapshots, runner/runtime identity, full trade payloads, UI/persistence paths, or independent evidence continue to block the integrated acceptance result.
