# C22/MIG15/TASK01/G32/EVAL/CDP-BUFFER/01 — BLOCK (host retention)

## Pinned inputs

Read only; all four file sizes and SHA-256 digests match the assignment.

| Input | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G32-TASK01-OP-CDP-BUFFER-01/launcher.cjs` | 12,641 | `387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1` |
| `scratch/G32-TASK01-OP-CDP-BUFFER-01/launcher.test.cjs` | 4,960 | `ced03a18fe3e1da2f21ccafe8035ace47f32b85a3f9f46619f8fa7e87274a1f6` |
| `scratch/G32-TASK01-OP-CDP-BUFFER-01/README.md` | 1,960 | `24eadd9b3ffddf6a1e1f59db9429ba37977dfefa039917d783276f94bd7f2567` |
| `scratch/G32-TASK01-OP-CDP-BUFFER-01/RESULT.md` | 3,143 | `4ccf53c2ba74dc12ca2c1b0b4181caafaa01994a974e6aa437ae9bd209018081` |

## Evaluation against v72

- **Network.enable ordering: PASS offline.** `captureBeforeNavigation` awaits `Network.enable` with the supplied explicit budget, installs event listeners, disables cache, then calls `page.goto` once. The test asserts the exact first CDP call and one navigation.
- **Total and per-response capacity: PASS as configured.** Constants are 134,217,728 bytes total (128 MiB) and 67,108,864 bytes per response (64 MiB). The four reported pinned bodies sum to 96,015,467 bytes; the largest is 39,999,512 bytes. These limits are sufficient numerically for those reported sizes, but this was not validated against live Chrome buffering.
- **Negative loss of index response without refetch: PASS offline.** Simulated `Network.getResponseBody` failure for request `r1` yields `ok: false`; navigation count remains one and the harness observes four body-read calls. The implementation contains no HTTP fetch/refetch path and rejects a duplicate request for a pinned URL. This proves the modeled failure behavior, not browser behavior after actual inspector-cache eviction.
- **Offline execution: PASS.** Both syntax checks passed. `node --test scratch/G32-TASK01-OP-CDP-BUFFER-01/launcher.test.cjs` passed 5/5: buffer/order, body-loss/no-refetch, duplicate-request/refetch refusal, record pin validation, and host preflight refusal.

## Result and limits

Overall result is **BLOCK for host response retention**. The offline checks support the adapter's control flow and stated limits, but use synthetic small bodies and a mocked CDP event emitter. No host CDP/Chrome run occurred. Therefore capture and retention of the four actual large pinned responses, including the index response, remain unverified. No Chrome or WSL was launched. No OP input, product file, or pin was modified.
