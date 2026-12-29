# Result — C22/MIG15/TASK04/G30/OP/HOST-RUNNER-EXPLICIT-DEPENDENCY/01

- Result: runner copy prepared; runtime `BLOCK` / not run.
- UTC: 2026-12-28 19:34:56 UTC.
- Source: a separate copy of the runner 7770 defense artifact. The original runner and host dependency copy were not modified.
- Explicit host package root in this copy: `scratch/G30-host-pw1561/node_modules/playwright-core`. Before `connectOverCDP`, the runner checks package version `1.56.1`, package.json SHA-256 `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`, canonical package root, and resolved entry. It then imports Playwright from the explicit path. Frozen-build pins are checked before this dependency gate and before CDP attach.
- Offline checks: `node --check runner.cjs` PASS; `node runner.cjs --contract-check` PASS. The check read the actual host package (1454-byte package.json, matching SHA/version); version `1.56.2`, changed SHA, wrong dependency path, and nonmatching pinned file URL all blocked. `attachAttempts=0`.
- Runtime: no Chrome/WSL/Codex or CDP attach. Session/turn IDs: UNKNOWN.
- Host command and environment variables are in `README.md`; it requires host lock, pinned build directory, and existing approved CDP endpoint.
