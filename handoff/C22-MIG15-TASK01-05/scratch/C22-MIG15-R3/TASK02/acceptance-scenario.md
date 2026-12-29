# C22/MIG15/TASK02/OP/MIG15-R3 — #43 acceptance: priced peace, trade, and reload

## Scope and evidence state

Prepared operator scenario only. This file does not run the game, change product files, or establish runtime PASS. It corrects the #43 acceptance gap recorded in `scratch/luna-result-06.md`: current evidence separates inbox UI behavior from trade/save tests and has no single integrated, production-resolver acceptance/readback proof for gold and city cession.

Base commit required: `0168941e3d084207402bd8fc4c21457764b3f703` (F1020). Execute only in an isolated copy of that exact base. Do not use a synthetic callback as a substitute for the production resolver, save adapter, or transfer path. A failure to supply those paths is BLOCK, not PASS.

Existing source evidence to preserve as context (not acceptance evidence):

| Source | SHA-256 at preparation |
|---|---|
| `The-Game/gra/src/main.ts` | `46c900a54981cc3e07e23c248e32025474d0b75a4561bc742bfc5b97b7edfe7e` |
| `The-Game/gra/src/game/save.ts` | `5c8e4768d049546e5e45bbeffc2c795bfee84c51461cb02439b0a7ce06e21c2c` |
| `The-Game/gra/src/game/diplomacy-truce-end-price.ts` | `e7f1852b9547462aced6433f00af96f602a3c81457f486d9ab64933946b140a4` |
| `The-Game/gra/src/game/diplomacy-peace-lock.ts` | `a7c4e08228aa05b02ed8acbd6558e53fdb010d36e07f600fadb488029ec59591` |
| `The-Game/gra/src/game/diplomacy-basket-transfer.ts` | `c2a9c5f4bc5681bc2d767a386fcecf319a448555789ae6b4b046de34f5dedd1e` |



## Controlled setup

Use one immutable starting snapshot at the end of the truce: turn `T=30`, pair `(0,8)`, relation `pokoj`, `truceInitiatorId=0`, one canonical offer `diplo-truce-end-8-to-0-T30` with matching inbox owner/from/to and revision, and one unrelated pair `(0,9)` control. Put a cyclic `(0,8)` resource exchange in the same game state and a distinct `(0,9)` exchange as a non-interference control. Capture the canonical pre-action snapshot and its digest.

Create two independent branches by serializing this same snapshot through the production save serializer, reading each branch through the production load path, and verifying equality before interaction. Never fabricate the restored `pokoj`, pair metadata, inbox item, city owner, balances, or deals by assigning local variables after load.

- **Branch G (gold):** choose army strengths inside the inclusive ±20% band, with owner 0 the weaker side (or equal strengths with the initiator as payer). Seed enough gold to cover the *runtime quoted* required Pn and a second successful trade payment. Preserve the price rule’s dynamically selected payer/payee and exact transfer plan in evidence.
- **Branch C (cession):** choose a strength ratio strictly outside the 20% threshold, owner 0 weaker, and seed a non-capital, non-last city that the real city-cession planner marks payable. Keep sufficient resources for ordinary trade so trade can be observed independently. The runtime rule must select currency `miasto`; do not force this through the fixture.

The branches must share the same starting snapshot digest; they diverge only through the specified settlement and subsequent ticks.

## Required integrated run

For each branch, use the actual inbox view and production answer route (`openDiplomacyPendingById` / current equivalent → actual modal → actual accept action → `resolvePendingDiplomacy` / current equivalent). Do not invoke only `truceEndAcceptCore` and call that UI integration. Capture the exact inbox ID, active seat, modal token/revision, callback result, and post-action snapshot.

1. Before answering, show the canonical inbox offer and ordinary negotiation/trade rows at once. Record their IDs and ensure the trade row is not mistaken for or substituted for the one-shot post-truce inbox offer.
2. Save through the actual slot/save adapter. Close the game/process or otherwise end the original runtime. Start a fresh runtime context and load that slot through the actual user-visible load path.
3. Before any click or turn advance, compare pre-save and post-load snapshots for: turn; relation; pair metadata and initiator; offer ID/from/to/revision; exactly one matching inbox entry; active deal IDs and full payloads including last-delivery marker; city IDs/owners; payer/payee gold and relevant resource stocks; and ordinary negotiations. Require canonical serialization equality for these fields, ignoring only documented volatile UI/session fields. No duplicate or missing offer/deal is allowed.
4. Open the restored exact inbox ID as the intended active recipient and accept once through the real UI resolver. Capture before/after ledgers. Verify settlement transfer and final relation in the same integrated run:
   - Branch G: runtime currency is `surowce`; the quote is fully covered; the exact gold delta is the plan amount from payer to payee; no unrelated asset moves; the pair reaches permanent peace; exact offer and its inbox row clear once.
   - Branch C: runtime currency is `miasto`; the exact planned eligible city changes owner payer→payee once; the city registry/capital mapping and any units/queues follow the production transfer contract; gold/resource balances change only for documented trade ticks; pair reaches permanent peace; exact offer and its inbox row clear once.
5. Advance one complete ordinary diplomacy/trade turn through the normal turn-end path after acceptance. Verify the `(0,8)` cyclic exchange delivers and charges exactly once according to its payload, with matching `last-delivery` turn marker. Verify the unrelated `(0,9)` deal remains unchanged. Save again, start another fresh runtime context, load again, and compare the same relevant snapshot fields. The post-load ledger must equal the pre-save ledger; loading itself must not deliver, charge, transfer, clear, duplicate, or change relation.
6. Advance one more ordinary turn after the second readback. Verify the next scheduled trade delivery/charge happens exactly once, and the permanent peace remains. This catches accidental one-time application on both save and load and confirms the trade scheduler resumes from persisted state.

For both branches capture screenshots of inbox-before, loaded inbox-before-answer, modal/terms, post-answer diplomacy, city (Branch C), and trade/economy ledger (both). Capture structured before/after JSON from the application’s actual state export or instrumented production adapter, plus browser console and process exit code. Screenshots alone cannot prove exact balances or single-application counters.

## Exact preflight and evidence commands

Run in PowerShell from the migration root before any host transport. These are identity/read-only commands; write their output into the run evidence directory, not into `The-Game`:

```powershell
$Base = '0168941e3d084207402bd8fc4c21457764b3f703'
$Run = Join-Path (Resolve-Path 'scratch/C22-MIG15-R3/TASK02').Path ('run-' + [DateTime]::UtcNow.ToString('yyyyMMddTHHmmssZ'))
New-Item -ItemType Directory -Path $Run | Out-Null
$Head = (git -C The-Game rev-parse HEAD).Trim()
if ($Head -ne $Base) { throw "BLOCK: expected $Base, got $Head" }
$Dirty = git -C The-Game status --porcelain
if ($Dirty) { throw 'BLOCK: product checkout is not clean; do not run here' }
$Paths = @('gra/src/main.ts','gra/src/game/save.ts','gra/src/game/diplomacy-truce-end-price.ts','gra/src/game/diplomacy-peace-lock.ts','gra/src/game/diplomacy-basket-transfer.ts')
$Paths | ForEach-Object { Get-FileHash -Algorithm SHA256 (Join-Path 'The-Game' $_) } | Format-Table -AutoSize | Out-String | Set-Content -Encoding utf8 (Join-Path $Run 'source-sha256.txt')
$Head | Set-Content -Encoding ascii (Join-Path $Run 'base-head.txt')
```

Before execution, host operator must identify the isolated candidate root, test runner path, browser/runtime version, and evidence directory in `run-manifest.json`; hash the runner, fixture, all input source files, and generated starting save. Hold the shared `/workspace/scratch/c22-heavy.lock` for the whole run and confirm no other heavy runner is active. The run command must invoke the acceptance runner once with both branch IDs and the evidence directory; record its exact command line and process exit code. Do not run only the existing `truce-end-settle-exec-test.cjs` or `wartrade43-repro.cjs`: the former uses a ledger adapter; the latter’s accepted-peace branch uses stub ports and does not prove inbox UI integration or full city cession/readback.

Capture outputs in this layout (new run directory only):

```text
run-<UTC>/
  run-manifest.json
  source-sha256.txt
  base-head.txt
  starting-snapshot.json
  starting-snapshot.sha256
  branch-G/pre-save.json
  branch-G/post-load-before-action.json
  branch-G/post-accept.json
  branch-G/post-turn-1.json
  branch-G/post-second-load.json
  branch-G/post-turn-2.json
  branch-C/...
  stdout.log
  stderr.log
  exit-code.txt
  screenshots/...
  verdict.json
  SHA256SUMS.txt
```

The independent reviewer must recompute every listed SHA-256 from the received bytes, verify `base-head.txt`, and compare the saved/read state projections and ledgers. Keep original logs/screenshots; do not edit them to remove failures. Produce a separate evaluator note keyed to the exact candidate and evidence hashes.

## PASS / FAIL / BLOCK

**PASS — integrated acceptance only** when both G and C branches complete the actual UI accept path on the same pinned candidate; both actual save→fresh-runtime-load round trips preserve the listed state before action; the exact production price payer/currency and complete settlement are observed once; cession ownership and dependent state are correct; trade delivery/charges occur exactly once on each intended normal turn and never during load; unrelated pair/deal and ordinary negotiation remain intact; no console/runtime error or unexplained state delta exists; and the independent reviewer reproduces the comparisons from the captured artifacts. Report separately whether host browser runtime was full game or a documented test build. Do not broaden to other builds or cases.

**FAIL** if an executed assertion contradicts the contract: wrong payer/currency/price, partial or duplicate payment, wrong city or side transferred, invalid city becomes ceded, lost/duplicated offer or deal, save/load drift, trade is skipped/duplicated/charged during load, unrelated pair changes, or actual resolver differs from expected. Preserve the failing run and exact evidence.

**BLOCK** if base/source/runner identity is not pinned, actual UI resolver or actual persistence adapter is unavailable, the runtime cannot be restarted and loaded, real cession/trade path cannot be observed, evidence files/independent reviewer are missing, or environment/browser setup fails before the assertion executes. Name only the blocked stages; do not count unexecuted assertions as PASS.

## Current status

**BLOCK — scenario prepared; no runtime executed.** The current repository has separate settlement-ledger and synthetic trade/save evidence. Neither establishes this integrated acceptance scenario. In particular, the prior `wartrade43` harness reports a serialized round trip but uses a local `status` variable and stubbed settlement ports; it cannot establish that the real save adapter persisted relation/inbox state or that the real UI resolver applied gold or city cession. This scenario closes that proof gap as a host-run acceptance contract; it does not claim the gap is already closed.


