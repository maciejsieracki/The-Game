# C22/MIG15/TASK05/G41/EVAL/HEAD-INTENT-CHECK/01

**Verdict: offline head-intent guard PASS; public game format is not directly compatible with the verifier's snapshot schema; runtime/product qualification remains BLOCK.** Independent checks reject a substituted leader in the queue head before binding, in the produced-unit record after production, and again in the produced-unit record after save/readback. They also reject a substituted `rallyGeneralId` in the remaining queue after production and after readback. The positive valid trace remains accepted.

## Exact inputs

Read-only SQLite ledger verification matched OP input seqs 8645–8649:

| Seq | Path | Bytes | SHA-256 |
|---:|---|---:|---|
| 8645 | `scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/queue-head-intent.cjs` | 12,450 | `66fa3803bc67e7d1eb1f8447bcdba8281f0774c51d4dd1d06c362b56e1bea1ee` |
| 8646 | `scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/red-head-intent.test.cjs` | 860 | `461ef365bf162e34fb344b45067f730deba187f29a42b7615fc37833b6d067a8` |
| 8647 | `scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/regression.cjs` | 1,940 | `6a2e9b7b4e4b39235c5181d2dc75a1ced112bf38cea2ff9fcb8595d125d7473e` |
| 8648 | `scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/HOST-INSTRUCTIONS.md` | 1,148 | `2b06ff6a61246c9273cecd61ff36ec3d930cb4f435bfcf790032a99d0dfd799e` |
| 8649 | `scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/RESULT.md` | 3,396 | `69d87a77aadfcc1532a70a7408cc7505f2aac3b6576affd87af0ac9c33b4137e` |

Frozen build pin: `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.

## Public format and limits

The checked `cfbe3ae0` sources confirm a real building record (`id: stolarnia`, `nazwa: Stolarnia`) and `ProductionItem` fields `kind`, `id`, `nazwa`, `koszt`, optional `followGeneral`, and optional `rallyGeneralId`. `CityProduction` uses `kolejka` and optional `rekrutacja`; source comments describe the rally stamp as a recruitment-order field. The checked UI sets production row text from `item.nazwa` / `it.nazwa`.

The verifier accepts a normalized record with `queueId`, `templateId/templateName`, `city.id/name`, `selectedLeader`, and produced-unit identity fields. Those are not the direct native `ProductionItem`/`CityProduction` names, and a rendered row provides its label. I did not establish a public capture mapping for queue IDs, selected leaders, or the spawned unit's leader; the OP verifier cannot be treated as directly wired to public UI evidence. No Chrome, host, game runtime, save, or product edits were used.

## Checks run

```text
node --check scratch/G41-TASK05-EVAL-HEAD-INTENT-CHECK-01/independent-check.cjs
node scratch/G41-TASK05-EVAL-HEAD-INTENT-CHECK-01/independent-check.cjs
node --check scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/queue-head-intent.cjs
node --check scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/red-head-intent.test.cjs
node --check scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/regression.cjs
node scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/red-head-intent.test.cjs
node scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/regression.cjs
node scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/queue-head-intent.cjs --offline-test
```

All commands completed. The independent script rechecks input ledger pins, frozen source object IDs and build hash, the positive trace, pre-production head substitutions, post-production and readback leader substitution, and queue-tail intent changes. The OP offline suite rejects 11 negative cases.

## Source pins

Frozen source object IDs, checked by Git-blob SHA-1 over `scratch/candidate-mig15/gra` file bytes without invoking Git:

- `gra/data/buildings.json`: `bc6e5c05dd011cf170af777b0f69b23d6ff7f094`
- `gra/src/game/production.ts`: `a21648e105e7efbf09dbb7d7faf3ae04c1fa7f23`
- `gra/src/ui/cityPanel.ts`: `5844689341280314320dae0867cf3e4056fd2cce`
- `gra/src/game/recruit-general.ts`: `14bcfaea2ab7dd3d5e7f40e3d4c5f058a7641bdb`

## EVAL artifacts

| Path | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G41-TASK05-EVAL-HEAD-INTENT-CHECK-01/independent-check.cjs` | 7,546 | `465eb0bd50875cd7d61f06d2306a7f587b1c4901f6f14698751f0858e374ce62` |


