# C22/MIG15/TASK02/G31/REEVAL/FIXTURE-DEFENSE/01

UTC: 2026-12-28 (reevaluation through 21:15 UTC)

## Result

**BLOCK_HOST_RUNTIME**. The previously identified nested-import dispatch is corrected and the offline checks pass on the submitted bytes. No WSL, Chrome, browser connection, host run, or `--close` was performed. Host cases remain `NOT RUN`; no host pass is established.

## Checks

- Read the prior EVAL result and all five new operator artifacts; inspected pinned G30 `probe.cjs` dispatch at its exact pinned SHA.
- `node --check` passed for `defense.cjs`, `runner.cjs`, and `import-negative.cjs`.
- Ran `import-negative.cjs` against the real pinned G30 module with caller argv containing `--host-run`: `PASS_NESTED_IMPORT_ARGV_ISOLATED`; G30 reader/validator exports resolved, argv was restored, and `process.exitCode` remained unchanged through the delayed check.
- Ran `defense.cjs --contract-check`: `OFFLINE_CONTRACT_OK`; all five G30/package pins matched. This is offline/source evidence only, not host DOM evidence.
- The nested require is isolated by temporarily setting `process.argv` to its first two entries and restoring it in `finally`. The negative test exercises this actual `require(ORIGINAL)` route, which addresses the prior defect.
- `runner.cjs` checks the exact ten expected case names/statuses, matching pins, timestamps, product flags, Chrome loopback/profile command line, and initial blank-page inventory before closure. Its offline report correctly remains `BLOCK_HOST_REQUIRED`.
- Host-path checks in code require `127.0.0.1:9222`, one context, one `about:blank` page, and the expected profile command line before creating fixture pages; it closes only fixture pages and the CDP connection. The lock values are environment/report attestations; report validation checks the exact string but does not independently prove a lock was held.
- `HOST-INSTRUCTION.md` explicitly requires `wsl.exe ... flock` and starting Chrome. The sandbox instruction explicitly prohibits WSL/Chrome execution, so that procedure cannot be run here. This keeps host runtime blocked regardless of the static fixes. Do not treat the host procedure as authorized in this sandbox.

## Byte identity

- `defense.cjs` — 15,659 bytes — `e8fde419bfb069788eab17bce44d19acc427e57dca74d006bc1ba10c1e005cd2`
- `runner.cjs` — 6,133 bytes — `b9e184b52067240cd0d75f1e8da812097d93e7455b26664f7005b6dce34abd48`
- `import-negative.cjs` — 1,040 bytes — `daf7c85af5a21d187805e9808d323bd17901c3a71520bd5c29516f90a72b192f`
- `HOST-INSTRUCTION.md` — 3,123 bytes — `efe3c535e90137f7a3919f5aa55d73df7b9b457c4cda2dc9ff11888e8cbf23a4`
- `report.json` — 2,918 bytes — `cee13ab9a75f83084caaae0b837cfe811efd898887ca59ced4c82c353888e130`
- pinned G30 `probe.cjs` — 33,249 bytes — `1f8adfb4e16d0f98272fb1bb18ed46ac6239e2d1b393cf088e3acb3a06004df6`

Operator files and reports were left unchanged. This result is not LIVE, product qualification, P8, or replay of UNKNOWN work.
