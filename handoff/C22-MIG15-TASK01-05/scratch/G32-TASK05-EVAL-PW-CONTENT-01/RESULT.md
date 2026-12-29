# C22/MIG15/TASK05/G32/EVAL/PW-CONTENT/01 — PASS

Criteria source: `HOST-INBOX-G32.md` G32 v72; v73 leaves remaining v72 items unchanged. Evaluated only the pinned OP artifacts and the referenced Playwright Core package tree.

## Pinned OP inputs

All four names, byte counts, and SHA-256 values matched the assigned pins:

- `pw-content-manifest.cjs` — 3,611 B — `f6dab5238168f889f2c6dcb955553ead0509b4b208ba8bbb28c459dfef405f1a`
- `playwright-core-manifest.json` — 56,547 B — `3bb2052683f90626cdd067067ef5ee81301da4a3939f69a04e81a34779ef633e`
- `selftest.cjs` — 1,541 B — `53feaf08a29181a9f6b77c61ed2f98834e2cc901d443abb7438b83efe1aae933`
- `RESULT.md` — 2,363 B — `39643642dac58ea592cd338ae9d66848c257395b3de127fd17e398bea1633c86`

## Independent checks

1. Copied the pinned manifest module, selftest, and JSON manifest into this EVAL directory; verified the copied module and selftest hashes match their OP pins.
2. Ran `node scratch/G32-TASK05-EVAL-PW-CONTENT-01/selftest.cjs` (Node v26.15.1). Result: `codeChangeDetected=true`, `packageJsonUnchanged=true`, changed file `index.js`, and `outsideLinkRefused=true` with `REFUSE_LINK:escape`.
3. Confirmed fixture isolation: the selftest creates its temporary package/outside directories in the directory containing the copied script, so all generated fixtures are under this EVAL directory; the OP directory was not modified.
4. Ran `node scratch/G32-TASK05-EVAL-PW-CONTENT-01/pw-content-manifest.cjs verify scratch/G30-host-pw1561/node_modules/playwright-core scratch/G32-TASK05-EVAL-PW-CONTENT-01/playwright-core-manifest.json`. Result: `ok=true`; no missing, added, or changed files; package.json unchanged; expected and actual content digests both `167ba45d12bc0d2bf40cac487929ed19ef00a21c45abc48da03e93eac450bf47`.

## Finding and limits

The content mutation test proves a changed package file is detected while package.json remains byte-identical. The outside-link negative uses a Windows directory junction targeting a directory outside the package; the implementation rejects it via `REFUSE_LINK`. The OP report says ordinary symlink creation returned EPERM on this host, so this run did not independently create an ordinary file symlink. No Chrome, WSL, or CDP was used. This is offline package-tree verification; it does not establish behavior in a live CDP host process.
