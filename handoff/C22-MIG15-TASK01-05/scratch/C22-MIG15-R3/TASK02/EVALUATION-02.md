# TASK02 independent re-evaluation — MIG15-R3-RECHECK03

Key: `C22/MIG15/TASK02/EVAL/MIG15-R3-RECHECK03`
Review time: 2026-12-27 23:45 UTC (review actions began 23:45:51 UTC)

## Inputs and identity

Read `audit-civ6/c22/restart/autobot-luna-v3.md`, the original `acceptance-scenario.md`, the original `EVALUATION.md`, and `BRANCH-SNAPSHOT-CORRECTION.md`. The three TASK02 documents and the restart protocol were hashed from their current repository bytes. The correction SHA-256 is `1b2753f71aea6c70d9f64a4710da988ae9c0b112ef6e5b132b645636b282b0bc` (9,888 bytes); original scenario is `97babda61b62f29b84cfce972b2bca157cbf5cd5d11fa7db8e82875e0e4d967e` (11,448 bytes); original evaluation is `a4620eed35303d6d32e5a7634c13774eaaae99334c08eaac12c52a7a6c451f06` (1,646 bytes). Restart protocol is `631c39204bd9cfc53dca259a45d8917c098eb09acbc4edbe8e89d4be34b17eff` (8,982 bytes).

`The-Game` HEAD is the required `0168941e3d084207402bd8fc4c21457764b3f703`; `git status --porcelain` produced no entries. All five product source anchors in the correction match current bytes:

| Source | SHA-256 |
|---|---|
| `gra/src/main.ts` | `46c900a54981cc3e07e23c248e32025474d0b75a4561bc742bfc5b97b7edfe7e` |
| `gra/src/game/save.ts` | `5c8e4768d049546e5e45bbeffc2c795bfee84c51461cb02439b0a7ce06e21c2c` |
| `gra/src/game/diplomacy-truce-end-price.ts` | `e7f1852b9547462aced6433f00af96f602a3c81457f486d9ab64933946b140a4` |
| `gra/src/game/diplomacy-peace-lock.ts` | `a7c4e08228aa05b02ed8acbd6558e53fdb010d36e07f600fadb488029ec59591` |
| `gra/src/game/diplomacy-basket-transfer.ts` | `c2a9c5f4bc5681bc2d767a386fcecf319a448555789ae6b4b046de34f5dedd1e` |

## Independent recomputation and checks

I extracted each first canonical compact JSON block and SHA-256 hashed its exact UTF-8 bytes (no BOM, no trailing newline), independently of the values printed in the correction:

| Branch | Bytes | Declared digest | Recomputed digest | Result |
|---|---:|---|---|---|
| G | 955 | `01b278a84da421b214ce7ac68f7ee486e5a356d9ae8a6aed8ad900ff5745bfe0` | same | match |
| C | 2,005 | `fac519e616db662e52fce3d37e4915d0ca2aa10c05f8077a2c833d17c42c3c98` | same | match |

The manifests describe distinct branch inputs, each explicitly based on F1020, turn 30, and the same `(0,8)` pair/offer/deal identity. They are not one shared snapshot: G has armyA/B 100/110 and city C lacks the C-only last-city/planner fields; C has 100/121 and explicitly declares C0-ELIGIBLE non-capital and non-last. Thus the original one-snapshot contradiction is resolved at the contract/manifest level by making the inputs independent and hashing them separately. No production save or serialized snapshot is supplied, so existence, immutability, production serialization/readback equality, and runtime state of either branch remain unverified.

The source price rule uses `hi <= (1 + prog + eps) * lo`, default threshold 0.2, with weaker owner as payer. For G, 110/100 = 1.10, within the band, so the declared expected rule result is payer 0, payee 8, `surowce`. For C, 121/100 = 1.21, outside the band, so expected payer/payee are 0/8 and currency is `miasto`. These are consistent with the checked-in source rule, conditional on the runtime receiving the declared army values.

C0-ELIGIBLE is explicitly specified in C as owned by payer 0, non-capital, and `lastCity:false`; the correction correctly makes production planner selection of this city with a full plan a required preflight assertion and says failure to select it blocks the case. This is a declared fixture precondition, not proof that the real city registry or cession planner accepts it. G's manifest has a non-capital city but no last-city flag; G is a resource settlement case and does not rely on cession eligibility.

The correction contains a repeated C JSON block after the first canonical C block. The repeated bytes are not needed to reproduce the declared 2,005-byte C digest; the first block matches. Treat this as a document duplication/clarity issue, not a digest collision or branch-identity failure.

## Verdict

**PASS — the specific shared-start objection is resolved in the corrected acceptance contract.** Separate branch manifests and digests now express incompatible army-ratio and city-precondition cases without claiming they originate from one identical state. Digest references, source anchors, ratios, and declared eligibility fields check out.

**BLOCK — integrated acceptance/runtime remains BLOCK.** The correction itself says it is only a canonical fixture definition. There are no production starting saves, runner/runtime identity, actual UI resolver and persistence round trips, complete concrete trade payloads/ledgers, screenshots/logs, or executed planner outcomes in the reviewed correction. No runtime assertion is counted as PASS. The independent re-evaluation only supports the contract correction and its checked static inputs.
