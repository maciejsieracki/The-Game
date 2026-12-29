# C22/MIG15/TASK01/G43/EVAL/OFFER-CANDIDATE-CHECK/01

## Verdict: candidate hash and source checks pass; build remains NOT RUN

Independently recomputed all 13 OP artifact pins from bytes. The candidate `gra` file list exactly matches the frozen `cfbe3ae0d762634ad423cfb641ab46e4d3675f81` tree: 3,703 files, no missing or extra paths. All 3,700 files outside the two patch target sets match the frozen tree byte-for-byte. The changed source paths are exactly `gra/src/main.ts`, `gra/src/ui/diplomacyAudience.ts`, and `gra/src/ui/diplomacyPendingHud.ts`, the union of patches 9403 and 9674.

Reconstructed the three changed files from the exact frozen-tree blobs by applying patch 9403 and then 9674 in an isolated EVAL-only repository. All final bytes match the OP candidate. The final `gra/src/main.ts` is 3,121,715 bytes with SHA-256 `9c9a4a0e97ee150cee0d35af3444fe4241477551a82c18034e6ab173a6bea422`, matching the candidate target hash.

`package.json`, `vite.config.ts`, and `package-lock.json` pins match the OP manifest. The lockfile parses as version 3; its root dependency sets match `package.json`; all 143 resolved package entries have valid, correctly sized SRI tokens. Locked versions include Vite 5.4.21, TypeScript 5.9.3, esbuild 0.28.2, vite-plugin-singlefile 2.3.3, Three.js 0.169.0, and Playwright 1.61.0. This validates lockfile structure and recorded metadata only; no registry package was fetched or installed.

## Build boundary

The result remains **`CANDIDATE_HASH_MATCH_BUILD_NOT_RUN`**. No `npm install`, build, typecheck, host, browser, or product action was performed. No `node_modules` or `gra/dist` exists in the candidate. Source and lockfile checks do not prove an emitted bundle or build success. Workflow remains STOP and P8 remains HOLD.

Exact input pins and machine-readable check results are in `offline-eval.json`; EVAL artifact sizes and SHA-256 values are in `SHA256SUMS.txt`.
