# C22/MIG15/TASK03/G43/EVAL/TRANSITION-RUNTIME-CHECK/01

**Verdict: PASS WITH NOTES — isolated actual-function runtime proof.** The independently redirected runtime harness passed all seven scenarios using exact extracted TypeScript declarations from OP's pinned source copy. No game boot, browser, Chrome, install, product edit, or host action occurred.

## Provenance and exact OP artifact pins

Every file entry in OP `SHA256SUMS.txt` was independently checked for byte count and SHA-256. The OP manifest itself is 1,135 B, SHA-256 `9739acc42707c1ef7c985c5a8b0d568cf1a60338e5dec89382c761a09c5628c7`.

| OP artifact | Bytes | SHA-256 |
|---|---:|---|
| `refusal-receipt-standalone.patch` | 3,459 | `769ee78473a208a38eea09fe5a18e950b2754dc2c00a4dbb19f7c6d1d37e6900` |
| `runtime-regression.cjs` | 12,474 | `7cce446edea7e2884ace60ab88e46b121424b342d277fab243ed399609a2e07e` |
| `runtime-harness.mts` | 32,784 | `ed682df7e626eef5c4b09b82134d559d66341e241c8bfaf6c58d92f29764b21b` |
| `runtime-output.txt` | 3,397 | `3068c9c4b4e8dec10d4520a8f913367b03a5a9ccbdd2e5395cf95f4e4ee3f4d6` |
| `after-copy/gra/src/main.ts` | 3,120,181 | `bfe79cbb55c7bb3d0ca7f2708be0b5c743c6f38fe842fc4038b8fe120dcb7998` |
| `after-copy/gra/src/game/diplomacy-peace-lock.ts` | 18,510 | `d200e2dee64f41cf9aa99086b08c299cc9d2fb4b0513eea31e68e744813ab04d` |
| `after-copy/gra/src/game/diplomacy-pn-engine.ts` | 23,638 | `1bdb06d8fe2028fedc23c0ab0f70a9c807d020b3605d24fa8baaa14923a52b5c` |
| `after-copy/gra/src/game/diplomacy.ts` | 95,230 | `b3ec94769d471e7b26b67b87cb3bc3042a8d6615ff55df79c500ea87520f01ee` |
| `after-copy/gra/src/game/diplomacy-credibility.ts` | 28,268 | `f336f2138e7a4a5c1d9dd71b56743875a07468b565e3c322440f73e075591c0e` |

The patch is byte-identical to `scratch/G43-TASK03-DEFENSE-STANDALONE-IMPORT-01/refusal-receipt-standalone.patch` (defense reservation 9537). I independently read the frozen cfbe tree object and recomputed raw Git blob sizes and hashes for all five source paths. Applying the patch to raw frozen `gra/src/main.ts` with CRLF conversion disabled reproduced OP `after-copy/gra/src/main.ts` byte for byte. The other four OP `after-copy` files match the raw frozen cfbe blobs byte for byte. No source verifier was run against OP because it writes its output there.

## Runtime results

I ran an EVAL-local copy of the OP runtime runner. Its only changes redirect the generated harness and output files into this EVAL folder; all reads use the pinned OP `after-copy` sources and patch. The generated `runtime-harness.mts` and `runtime-output.txt` match the OP copies byte for byte. Node was v26.15.1 with native `--experimental-strip-types`.

The actual extracted source functions passed these checks:

- `offer-A` (turn 17): pending/no receipt on turn 17, war transition and exactly one expiry receipt on turn 18, still one receipt after a turn-19 re-tick.
- `offer-B` (turn 40): pending/no receipt on turn 40, war transition and exactly one expiry receipt on turn 41, still one receipt after a turn-42 re-tick.
- `offer-R`: exact refusal branch at turn 60, relation changed to war, exact inbox row removed, and exactly one refusal receipt even after repeating the branch.
- Each receipt ID includes its exact cause and offer ID; title identifies both parties; subtitle records cause, turn, and `wojna`. Serialized receipt objects contain no tested terms, currency, payer, or third-party disclosure fields.

The harness asserts retention in the in-memory `warEventLog` collection. It does **not** test save serialization, reload, or disk durability; that documented limit remains.

## EVAL artifacts

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `runtime-regression.cjs` (OP runner with EVAL output paths) | 12,548 | `ba8e36849c9a5a071b2e325ff66f47b4e2b4568c7f6964fae5bf3b16055e2ac3` |
| `test-runner.cjs` | 5,747 | `6c2b3d3cd2eb492815da21529843dcde7fc9a793fde6577b4bf47fc437a6da59` |
| `runtime-harness.mts` | 32,784 | `ed682df7e626eef5c4b09b82134d559d66341e241c8bfaf6c58d92f29764b21b` |
| `runtime-output.txt` | 3,397 | `3068c9c4b4e8dec10d4520a8f913367b03a5a9ccbdd2e5395cf95f4e4ee3f4d6` |
| `patch-check/gra/src/main.ts` | 3,120,181 | `bfe79cbb55c7bb3d0ca7f2708be0b5c743c6f38fe842fc4038b8fe120dcb7998` |

## Reproduction

```powershell
node --check scratch/G43-TASK03-EVAL-TRANSITION-RUNTIME-CHECK-01/test-runner.cjs
node scratch/G43-TASK03-EVAL-TRANSITION-RUNTIME-CHECK-01/test-runner.cjs
```

The evaluator writes only under its own new EVAL directory. OP and product files remained unchanged.
