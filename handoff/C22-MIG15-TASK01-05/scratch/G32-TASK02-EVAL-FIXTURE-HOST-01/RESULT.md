# C22/MIG15/TASK02/G32/EVAL/FIXTURE-HOST/01

Status: PASS (offline contract only; host qualification remains unproven)

START UTC: 2026-12-28T21:33:40Z
First substantive action: read AUTOBOT-CODEX.md, MIGRATION-01.md, HOST-INBOX-G32.md and the frozen input metadata/content. HOST-INBOX-G32.md identifies v72 for this task; v73 adds separate TASK03 guidance and does not alter this TASK02 scope.

## Frozen inputs rechecked

- `scratch/G32-TASK02-OP-FIXTURE-HOST-01/launcher.cjs`: 14,025 bytes; SHA-256 `c4c31f401dab65332c70b415d0b6b94b7944a38afa2004c8f53247d2680602da` (matches pin).
- `scratch/G32-TASK02-OP-FIXTURE-HOST-01/report.json`: 2,055 bytes; SHA-256 `af154ae4a6f7811087e286e0850420127e46ff959189d03f98069c12f7aae145` (matches pin).

## Checks performed

All execution used a disposable copy under this evaluator directory; no Chrome, WSL, product, or OP input was run or changed.

- `node --check scratch/G32-TASK02-EVAL-FIXTURE-HOST-01/launcher.cjs` — PASS.
- Required the disposable launcher with its evaluator report absent, then verified require produced no report or other import-time effect — PASS.
- `node scratch/G32-TASK02-EVAL-FIXTURE-HOST-01/launcher.cjs --contract-check` — PASS_OFFLINE. The emitted single JSON report is in this evaluator directory (`report.json`, 2,055 bytes, SHA-256 `82606ef0d9e07b1e67f4dbd7f05cb1a8e93b1471d294f9da11bd15d3878836f2`). It accepted the expected owned/dynamic/loopback/headless/muted args and refused foreign profile, foreign executable, non-loopback, duplicate port flag, and fixed 9222. Port parsing passed normal and 9222-rejection cases.
- Additional isolated shutdown check forced the grace timeout and verified only the supplied child object's `kill('SIGTERM')` was invoked; PASS. The ordinary mocked shutdown contract check also passed without forced termination.
- OP report reference copied into evaluator directory remains byte-identical to the pinned OP report (2,055 bytes, SHA-256 `af154ae4a6f7811087e286e0850420127e46ff959189d03f98069c12f7aae145`). The actual OP report was rehashed after checks and remains pinned. The contract check wrote only its one evaluator `report.json`; it did not target or overwrite the OP report.

## Limits

The OP report says `offline-contract-only`, `hostExecution: NOT_RUN_HOST_ONLY`, and `browserLaunched: false`. Its mocks and this EVAL do not establish host Chrome startup, CDP attachment, or actual WSL flock ownership. PASS is limited to the requested offline fixture-host contract and code path review; it is not host/P7 qualification.

END UTC: 2026-12-28T21:34:45Z
