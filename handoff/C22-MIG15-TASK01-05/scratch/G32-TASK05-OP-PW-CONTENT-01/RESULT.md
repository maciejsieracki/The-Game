C22/MIG15/TASK05/G32/OP/PW-CONTENT/01 — RESULT (offline)

Implemented a content manifest for the actual Playwright Core package directory at `scratch/G30-host-pw1561/node_modules/playwright-core`, intended to be checked before CDP. The builder lists every regular file recursively, records path/byte size/SHA-256, computes a canonical content digest, and refuses symlinks, non-regular entries, and any resolved path outside the package root. The CLI writes manifests with exclusive-create semantics and verifies exact file-set and content equality.

Evidence

- Build: `node scratch/G32-TASK05-OP-PW-CONTENT-01/pw-content-manifest.cjs build scratch/G30-host-pw1561/node_modules/playwright-core scratch/G32-TASK05-OP-PW-CONTENT-01/playwright-core-manifest.json`
- Build output: `ok=true`, `fileCount=340`, package.json SHA-256 `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`, content digest `167ba45d12bc0d2bf40cac487929ed19ef00a21c45abc48da03e93eac450bf47`.
- Verify: `node scratch/G32-TASK05-OP-PW-CONTENT-01/pw-content-manifest.cjs verify scratch/G30-host-pw1561/node_modules/playwright-core scratch/G32-TASK05-OP-PW-CONTENT-01/playwright-core-manifest.json`
- Verify output: `ok=true`, no missing, added, or changed files; package.json unchanged.
- Negative checks: `node scratch/G32-TASK05-OP-PW-CONTENT-01/selftest.cjs` returned `codeChangeDetected=true`, `packageJsonUnchanged=true`, changed file `index.js`, and `outsideLinkRefused=true` with `REFUSE_LINK:escape`. The outside-path case uses a Windows directory junction; ordinary file symlink creation was denied by this host with EPERM, so the test uses the supported junction case.

Artifacts

- `pw-content-manifest.cjs`: 3,611 bytes; SHA-256 `f6dab5238168f889f2c6dcb955553ead0509b4b208ba8bbb28c459dfef405f1a`
- `playwright-core-manifest.json`: 56,547 bytes; SHA-256 `3bb2052683f90626cdd067067ef5ee81301da4a3939f69a04e81a34779ef633e`
- `selftest.cjs`: 1,541 bytes; SHA-256 `53feaf08a29181a9f6b77c61ed2f98834e2cc901d443abb7438b83efe1aae933`
- Package scope: 340 files, 8,228,520 bytes total.

Limitations: offline-only. No CDP connection or host execution was performed. Manifest paths are absolute to this workspace and should be rebuilt at the intended host path. This records the Playwright Core package tree, not the outer scratch package's package-lock or unrelated files.
