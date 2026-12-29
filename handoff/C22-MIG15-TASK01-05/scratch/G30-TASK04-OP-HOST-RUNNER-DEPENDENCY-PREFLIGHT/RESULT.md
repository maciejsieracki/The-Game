# Result — C22/MIG15/TASK04/G30/OP/HOST-RUNNER-DEPENDENCY-PREFLIGHT/01

- Result: `BLOCK_BEFORE_ATTACH` for runner execution path; host package itself verified.
- UTC: 2026-12-28 19:31:24 UTC.
- Host dependency observed at `scratch/G30-host-pw1561/node_modules/playwright-core`: version `1.56.1`, `package.json` 1454 bytes, SHA-256 `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`; resolved entry is that package's `index.js`. This matches the provided host version and package pin.
- Runner 7770 declares `1.56.1`, but its source directly requires `<runnerDir>\node_modules\playwright-core`. The actual expected directory in `scratch/G30-TASK04-OP-UI-SETUP-DEFENSE-01` does not exist and is not the host dependency path. Therefore the dependency is not compatible with this runner's actual load path. The preflight blocks before any attach; no dependency was copied or symlinked and no input runner was edited.
- Offline negatives: changed version `1.56.2` vs `1.56.1` blocks; a `file://` URL for another build blocks; `attachAttempts=0` for both. `node --check preflight.cjs` PASS; `node preflight.cjs --contract-check` PASS.
- Host command (read-only, no attach): set `G30_HOST_PW_DIR` to the explicit host package path, `G30_RUNNER_DIR` and `G30_RUNNER_FILE` to runner 7770, then run `node scratch\G30-TASK04-OP-HOST-RUNNER-DEPENDENCY-PREFLIGHT\preflight.cjs --inspect`. It reports actual package/version/hash/resolved entry and `BLOCK_BEFORE_ATTACH` while paths differ.
- Chrome/CDP runtime was not opened. Session/turn IDs: UNKNOWN.
