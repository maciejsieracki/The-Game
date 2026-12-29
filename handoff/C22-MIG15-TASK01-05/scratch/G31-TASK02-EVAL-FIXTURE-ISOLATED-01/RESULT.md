# C22/MIG15/TASK02/G31/EVAL/FIXTURE-ISOLATED/01 — BLOCK

UTC: 2026-12-28 (EVAL observed through 21:06:21 UTC; evaluator session/turn IDs UNKNOWN)

## Werdict

**BLOCK_HOST_SAFETY / BLOCK** for the exact submitted bytes. Offline checks pass in their limited scope, but host execution must not proceed: `defense.cjs --host-run` loads the pinned G30 `probe.cjs` while `process.argv` still contains `--host-run`. The original module dispatches `hostRun()` on that argument without a `require.main` guard. This causes a second, unintended host CDP routine to run alongside the G31 isolated fixture routine. It can select and click a public city tab on any loopback page if `C22_EXPECTED_CITY_NAME` is present and the connected profile contains a loopback game page. The written host steps do not clear that variable or enforce/verify the profile command line at runtime. Chrome and the product were not touched in this evaluation.

## Reproduction and tests

- Replayed a byte-for-byte copy of the submitted `runner.cjs` and `defense.cjs` from this evaluator directory with `node .../runner.cjs --offline-check`: PASS for `argvImport=PASS_NO_SIDE_EFFECTS`, `offlineContract=OFFLINE_CONTRACT_OK`, and the six G30 fixture pins. This imports `defense.cjs` with `--host-run` in argv but does **not** enter its `hostRun()` function; it does not exercise the nested `require(ORIGINAL)` path.
- `node --check` on the submitted `runner.cjs` and `defense.cjs`: PASS.
- Read-only source trace: submitted `defense.cjs` `hostRun()` executes `require(ORIGINAL)`; pinned G30 `probe.cjs` ends with `else if (process.argv.includes('--host-run')) hostRun();` and no `require.main` condition on that branch.
- Ran `import-negative.cjs`: `FAIL_IMPORT_SIDE_EFFECT_REPRODUCED`, with a stubbed hostRun counter incrementing to 1. This was a no-Chrome test of the original dispatch condition, not a Playwright or browser run.
- No host run or `runner.cjs --close` was performed. G31 host DOM cases therefore remain NOT RUN. The reported `argvImport` result is narrower than its label suggests.

The initial negative harness attempt had a path error and did not reach its assertions; the corrected harness then passed as described. No original operator artifact was changed.

## G30 compatibility and fixture scope

The G31 offline contract pins and the fixture HTML calls the original G30 exported `readHostPublicSnapshot` / `validateHostPublicSnapshots`, so the proposed fixture cases are aligned with the original reader's public selectors and validator. G31 adds wrong-city, wrong-owner, wrong-balance, stale-readback and stale-tab cases to the real-layout visibility cases. These are source-level assertions only until the host cases run.

The six G30 fixture evidence entries are byte-pinned by the G31 runner. Their existing JSON statuses are: fixture a `status:null`, `ETIMEDOUT`; fixture b `status:null`, `ETIMEDOUT`; fixture c `status:0`, empty error. G31 records those statuses but does not reject the two timeouts. Prior G30 host DOM EVAL says its five real-browser cases were not run. No evidence here establishes a game/product run, product state or build relationship.

Other host contract gaps: `C22_HOST_FLOCK_HELD=1` is an asserted environment string, not an acquired/verified lock; runtime does not verify the connected Chrome command line/profile or that only an intended blank fixture context is attached; `--close` accepts any host report with the required top-level status/booleans without checking input pins, exact case inventory, per-case PASS results, or timestamps. These are additional reasons not to accept a host pass from this contract as written.

## Exact byte identity

Submitted operator directory artifacts at evaluation:

- `defense.cjs`: 13,159 bytes, SHA-256 `6059BFE4A9F9529C1D99EDD32C262BB6E5FC4537E5087A9629CF3AC6980B9029`
- `runner.cjs`: 3,641 bytes, SHA-256 `7782EB5042C06B5D43BCCB32206145D722D011C22DF3AD5EE0FFC81CF8C15F39`
- `HOST-INSTRUCTION.md`: 1,275 bytes, SHA-256 `21507DC17C9ED86A2786BDFAC1FDF55466FCA0881A7815B8D76CF089379C31DA`
- `report.json` (operator's pre-EVAL offline report, unchanged): 1,899 bytes, SHA-256 `18015C7DC0719AA7F1901202D3066BA394015CCA3F4FF084649800863BFE78F8`
- Pinned G30 original `probe.cjs`: 33,249 bytes, SHA-256 `1f8adfb4e16d0f98272fb1bb18ed46ac6239e2d1b393cf088e3acb3a06004df6`

The reproduced offline runner wrote a separate evaluator `report.json`; operator evidence was preserved read-only. This evaluator report records `BLOCK_HOST_SAFETY` and does not close the operator's report.

## Required next action

Keep host execution blocked. The operator must correct the import path so importing the original reader cannot dispatch `hostRun` under inherited argv (and add a negative test that exercises the nested-import path), then submit new bytes for independent re-evaluation. Require an actual shared-flock acquisition/attestation and validate host identity/profile plus every expected case before allowing report closure. This result is not P8, not product qualification, and not replay of any UNKNOWN work.
