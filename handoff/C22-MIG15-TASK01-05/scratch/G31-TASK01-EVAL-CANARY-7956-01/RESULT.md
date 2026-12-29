# C22/MIG15/TASK01/G31/EVAL/CANARY-7956/01 ? RESULT/BLOCK

- Evaluator: independent Luna high; ACK and START sent 2026-12-28 21:00:11 UTC.
- Base: read-only `scratch/C22-MIGRATION-20261227.sqlite`, SHA-256 `288949aa1640b4186664d43a7c1abf8a5c6ce015f2e390ee700ca8efa8f90bbe`, max seq 8010 at inspection. Evaluated the pinned historical item at seq 7956; did not qualify seq 7978.
- DB seq 7956: `C22/MIG15/TASK01/G30/OP/HOST-LOADED-BYTES-PRODUCER/01`, `RESULT/BLOCK`, artifact `scratch/G30-TASK01-OP-HOST-LOADED-BYTES-PRODUCER-01/RESULT.md`, 1951 bytes, SHA-256 `192b3b2fa3ecbf7469dca7b4ea49d688501fdd13cce22648c46974522ed42966`. Recorded reason: offline tests pass; host runtime not run.

## Independent checks

Read the producer, tests, README, and result at the pinned paths. Their hashes matched the values declared in the existing result: producer `5c63c4d1d3e1a4c2155404f2cc74936dd626e5587e9f40dce001e6053ba56503` (8952 B); test `fd31e9f0805f4552f499439d4c425cf9ba0e6582a099159a79de7b2f5df4ed0f` (3008 B); package `461b30e9b44928ebae0ac7e24613cc519c356ae54fb019a3337fe463c5ea5a08` (291 B); README `87300a0c76042bc6d501f4eeb64b5d609567ba4132a4a2444c2dbe3de55fa5ca` (2541 B).

- `node --check` on producer and test: PASS.
- `node --test .../producer.test.cjs`: PASS, 8/8.
- `--contract-check`: OFFLINE_CONTRACT_OK.
- Independent synthetic one-byte replacement at the pinned index byte count, with a recomputed different SHA: BLOCK (`captured bytes mismatch for index.html`).
- Independent shortened 63-character SHA: BLOCK (`captured bytes mismatch for index.html`).

The producer compares the captured byte count and SHA to all four pinned values and rejects duplicates, missing captures, non-200 responses, and service-worker responses. The substitution and shortened-hash checks are offline validator checks; no original asset bytes or live page response were observed in this evaluation. I did not use Chrome, LIVE, product changes, P8, or retry any UNKNOWN evidence.

## Decision

**RESULT/BLOCK for loaded-build qualification.** Offline validation is reproducible and the tampering checks reject the tested inputs. Host loaded-byte evidence remains unavailable because the producer has not run against the authorized host CDP page. This EVAL does not turn the seq 7956 producer BLOCK into PASS and does not qualify any new build.
