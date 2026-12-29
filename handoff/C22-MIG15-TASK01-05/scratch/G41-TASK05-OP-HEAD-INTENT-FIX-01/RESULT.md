# C22/MIG15/TASK05/G41/OP/HEAD-INTENT-FIX/01

**Verdict: OFFLINE IMPLEMENTATION PASS; game/runtime qualification BLOCK.** The red regression reproduced the G40 bypass: a target queue head with `followGeneral:false` and `rallyGeneralId` for another leader was accepted. The replacement validates both fields against the expected intent before returning the bound queue, so the row cannot disappear from comparison without first being checked.

Regression uses the exact seq8511 source fixture, checks both wrong head fields, and rejects remaining queue intent changes after production and after save readback. The offline contract suite rejects 11 negative cases. `node --check` passes for implementation and both regression files. The original source and evidence pins were read-only and verified; no input bytes were changed.

**Limits:** synthetic/offline verifier behavior only. No Chrome, host, game runtime, save, or product edits. The verifier still cannot establish that supplied structured fields came from public UI or genuine production. No runtime PASS is claimed.

## Inputs

- Frozen build: `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- EVAL finding seq8589: `bindBefore()` accepted mismatched initial head intent; no artifact path on that ledger event.
- EVAL artifact seq8590: `scratch/G41-TASK05-EVAL-QUEUE-IDENTITY-CHECK-01/independent-check.cjs`, 6,838 bytes, SHA-256 `2f543b0416f18fb059350e5c1e0fd42364162ec8a0c74065f799b2db8c78dbfa`.
- EVAL report seq8591: `scratch/G41-TASK05-EVAL-QUEUE-IDENTITY-CHECK-01/RESULT.md`, 4,719 bytes, SHA-256 `0faa3b530ea095a61c2992b43ab9075d5b94257a8ece35a5b39bd93cbb00c6ce`.
- Source fixture seq8511: `scratch/G40-TASK05-OP-QUEUE-INTENT-IDENTITY-01/queue-intent-identity.cjs`, 10,924 bytes, SHA-256 `727e70704fb52c44c24bd0ae2e359c441686a0197d11f5b8ebfe9e395f22c163`.
- Source blob IDs verified against cfbe3ae0: buildings `bc6e5c05dd011cf170af777b0f69b23d6ff7f094`; production `a21648e105e7efbf09dbb7d7faf3ae04c1fa7f23`; city panel `5844689341280314320dae0867cf3e4056fd2cce`; recruit general `14bcfaea2ab7dd3d5e7f40e3d4c5f058a7641bdb`.

## Checks

```text
node --check scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/queue-head-intent.cjs
node --check scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/red-head-intent.test.cjs
node --check scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/regression.cjs
node scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/red-head-intent.test.cjs
node scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/regression.cjs
node scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01/queue-head-intent.cjs --offline-test
```

The first baseline run against the unchanged G40 module failed with “Missing expected exception,” reproducing the bypass. The same test passes against the G41 implementation. The fixture regression passes for both head mismatches and both persisted queue-intent readbacks.

## Deliverable pins

| File | Bytes | SHA-256 |
|---|---:|---|
| `queue-head-intent.cjs` | 12450 | 66fa3803bc67e7d1eb1f8447bcdba8281f0774c51d4dd1d06c362b56e1bea1ee |
| `red-head-intent.test.cjs` | 860 | 461ef365bf162e34fb344b45067f730deba187f29a42b7615fc37833b6d067a8 |
| `regression.cjs` | 1940 | 6a2e9b7b4e4b39235c5181d2dc75a1ced112bf38cea2ff9fcb8595d125d7473e |
| `HOST-INSTRUCTIONS.md` | 1148 | 2b06ff6a61246c9273cecd61ff36ec3d930cb4f435bfcf790032a99d0dfd799e |
