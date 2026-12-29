# C22/MIG15/TASK01/G43/OP/OFFER-CANDIDATE-BUILD/01

## RESULT

**CANDIDATE_HASH_MATCH_BUILD_NOT_RUN.** Applied pinned patch 9403 followed by pinned patch 9674 to an isolated candidate based on frozen tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. Final `gra/src/main.ts`: 3,121,715 bytes, SHA-256 `9c9a4a0e97ee150cee0d35af3444fe4241477551a82c18034e6ab173a6bea422`; exact requested hash match. No adjustment was made to the expected hash.

Inspected `package.json`, `package-lock.json`, `vite.config.ts`, and `tools/bundle-wiki-for-game.cjs`. The scripts are prebuild wiki bundling, `vite build`, and `tsc --noEmit`; lockfile version is 3. Node is `v26.15.1`, npm is `12.2.2`; locked key tools are Vite `5.4.21`, TypeScript `5.9.3`, esbuild `0.28.2`, vite-plugin-singlefile `2.3.3`, and Three.js `0.169.0`.

The candidate has no `node_modules`, and the required local packages cannot be resolved. The build was not run and nothing was installed. Host entry path and exact build command are in `README.md`.

Both patch checks passed in sequence. No product repository, host, browser, or runtime action occurred; the candidate and patch fixture exist only in this task's scratch folder.

## Pins

All candidate inputs, source archives, package files, patches, and final main.ts are pinned in `SHA256SUMS.txt`.
