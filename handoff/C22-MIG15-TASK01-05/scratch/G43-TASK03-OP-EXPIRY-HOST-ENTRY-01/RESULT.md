C22/MIG15/TASK03/G43/OP/EXPIRY-HOST-ENTRY/01 RESULT

Status: OFFLINE_CONTRACT_OK; host runtime BLOCK / NOT RUN in this sandbox. No Chrome/CDP endpoint, host interaction, UI action, state mutation, turn advance, or product change was made. Offline fixture cases are not a host pass.

## Inputs reviewed and pinned

- TASK02 package/runner (per requested seq9144–9149): `scratch/MIG15-CFBE/TASK02/runner.cjs` — 14,653 bytes, SHA-256 `43da1948bacc91db4a570c60d39246ba78c1d6ab2c6073128ac99a63835bc57a`; `package.json` — 264 bytes, SHA-256 `afd31e1f2c320799d473f34bb8383a615c163414cbc27b4573bfdb0372d3dc3f`. The package pins `playwright-core` 1.56.1. The frozen bundle pins verified by the adapter are included in offline contract output.
- TASK03 TURN-SNAPSHOT-GUARD reader (seq9124–9127): `scratch/G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/turn-snapshot-guard.cjs` — 4,316 bytes, SHA-256 `ec4c05bb082dbef2817df5c88acb58149aebea6c2103c9fcf3c8299dc85eaba0`.
- Preserved TASK03 EVAL report (seq9177–9179): `scratch/G43-TASK03-EVAL-TURN-GUARD-CHECK-01/pinned-report-seq9126.md` — 3,642 bytes, SHA-256 `23a3cc845b11417087da40875c55b2a7d8597223f26cece9acf1e0ea30f8e20d`. It was read and left unchanged.

## Work and limits

The new adapter attaches only to an already-running Chrome via CDP. It reads a visible page once using the pinned full-state public reader and checks the exact requested offer ID against visible offer IDs. It has separate `refusal`, `expiry`, and `war-return` observation labels. It does not create those transitions. Missing/ambiguous visible turns or offers are BLOCK. When a host page is attached and the offer/reader is missing, it attempts to save `diagnostic.png` with its JSON receipt. If no host page exists, it records a concrete BLOCK; a screenshot cannot be captured without an attached page.

`OBSERVED_ONLY` is strictly a public snapshot match. It does not say refusal, expiry, or war return happened, and is not a host pass. A genuine host run must be done later by the approved host at the relevant point in each flow.

## Verification

- `node --check runner.cjs` — passed.
- `node --check test-runner.cjs` — passed.
- `node test-runner.cjs` — `EXPIRY_HOST_ENTRY_NEGATIVE_TESTS_OK 10; synthetic only; hostPass=false`.
- `node runner.cjs --contract-check` — `OFFLINE_CONTRACT_OK`, `negativeCases: 6`, `hostPass: false`; verified pinned bundle, TASK02 package/runner presence and package version, guard reader hash, and EVAL report presence/hash.
- No host-mode command was run.

## Artifact hashes

See `SHA256SUMS.txt` for exact bytes and SHA-256 of `runner.cjs`, `test-runner.cjs`, `package.json`, and `README.md`. `RESULT.md` records all consumed input pins and dispositions.
