# C22/MIG15/TASK05/G41/EVAL/QUEUE-IDENTITY-CHECK/01

**Verdict: FAIL for the queue-intent binding contract; runtime/product qualification remains BLOCK.** The independent checks reproduced the required identity/readback guards and found one concrete bypass: `bindBefore()` accepts a head queue row whose persisted `followGeneral` is `false` and `rallyGeneralId` points to a different leader than the expected selected leader. It copies those mismatched values into `beforeQueue`; later comparison only covers the remaining queue after the target is removed. Thus a target's initial recruitment intent is not tied to the bound leader.

## Inputs and provenance

Read-only SQLite ledger checks matched G40 OP inputs seqs 8511–8514 and prior G39 EVAL seqs 8441–8442, including each path, byte count and SHA-256 listed below. The frozen build pin is `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.

For true source templates and behavior, I used `scratch/candidate-mig15/gra` and verified Git-blob SHA-1 object IDs by hashing file contents in the Git blob format (no Git command): `buildings.json` `bc6e5c05dd011cf170af777b0f69b23d6ff7f094`; `production.ts` `a21648e105e7efbf09dbb7d7faf3ae04c1fa7f23`; `cityPanel.ts` `5844689341280314320dae0867cf3e4056fd2cce`; `recruit-general.ts` `14bcfaea2ab7dd3d5e7f40e3d4c5f058a7641bdb`. Real catalog examples were `stolarnia` / `Stolarnia` and `kamieniarski` / `Warsztat kamieniarski`.

## Findings

| Check | Result |
|---|---|
| Real template ID/name binding and queue-template mismatch | Pass: actual frozen template IDs/names accepted; queue head with another template is rejected. |
| Wrong city | Pass: a different city ID is rejected. |
| Cancellation / no produced-unit readback | Pass: missing produced-unit evidence is rejected. This validates only the supplied record. |
| Remaining queue and `followGeneral` after production/reload | Pass: queue ID replacement and changed `followGeneral` on the remaining row are rejected. |
| Selected leader and produced-unit leader after readback | Pass: changed selected leader and changed produced-unit leader are rejected. |
| Initial target queue intent | **Fail:** mismatched `followGeneral:false` and `rallyGeneralId:'leader-b'` are accepted when expected leader is `leader-a`. |

The G40 OP synthetic suite and its 8441–8442 regression command both pass, but do not cover the initial target-row intent mismatch found here. The G39 independent EVAL documented that the frozen prior UI observer lacked city association, stable template identity, persisted recruitment-intent UI evidence, and proved spawned-unit leader evidence. Consequently the verifier is not qualified to claim that supplied fields came from public UI or genuine production. No Chrome, game runtime, save, host, or product changes were used.

## Checks

```text
node --check scratch/G41-TASK05-EVAL-QUEUE-IDENTITY-CHECK-01/independent-check.cjs
node scratch/G41-TASK05-EVAL-QUEUE-IDENTITY-CHECK-01/independent-check.cjs
node scratch/G40-TASK05-OP-QUEUE-INTENT-IDENTITY-01/queue-intent-identity.cjs --offline-test
node scratch/G40-TASK05-OP-QUEUE-INTENT-IDENTITY-01/regression-8441-8442.cjs
```

All commands completed. The independent script checks the read-only ledger pins, source blob IDs, real templates, wrong city/template, cancellation evidence, queue and leader readback, and the identified intent bypass.

## Artifact pins

| Path | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G41-TASK05-EVAL-QUEUE-IDENTITY-CHECK-01/independent-check.cjs` | 6,838 | `2f543b0416f18fb059350e5c1e0fd42364162ec8a0c74065f799b2db8c78dbfa` |
| `scratch/host-task14-cfbe3ae0-02/index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `scratch/G40-TASK05-OP-QUEUE-INTENT-IDENTITY-01/queue-intent-identity.cjs` | 10,924 | `727e70704fb52c44c24bd0ae2e359c441686a0197d11f5b8ebfe9e395f22c163` |
| `scratch/G40-TASK05-OP-QUEUE-INTENT-IDENTITY-01/regression-8441-8442.cjs` | 2,358 | `3381f2609a52b2f930a197c39cd7df23048d2af73306beb38988bc2815e6c314` |
| `scratch/G40-TASK05-OP-QUEUE-INTENT-IDENTITY-01/HOST-INSTRUCTIONS.md` | 1,721 | `d151a1abf91167cc2e92f401229172956b86a577cad10cd05e9cea5763db90e9` |
| `scratch/G40-TASK05-OP-QUEUE-INTENT-IDENTITY-01/RESULT.md` | 3,306 | `e49f5fc7d9dd800ac039273bda26ad6182ac9b48f552c67e3cbe00e2c62995a0` |
| `scratch/G39-TASK05-EVAL-BUILDING-QUEUE-CHECK-01/independent-check.cjs` | 4,898 | `85567fdfc97837ae702df3e09b2731bb5c24ed3fa064c1c4b44d278944502ef5` |
| `scratch/G39-TASK05-EVAL-BUILDING-QUEUE-CHECK-01/RESULT.md` | 3,263 | `e4770db987d54ab64455152493222633433fb03f894be9afb906b6cf25fc1276` |

