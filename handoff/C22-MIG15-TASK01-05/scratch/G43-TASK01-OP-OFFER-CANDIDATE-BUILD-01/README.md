# C22/MIG15/TASK01/G43/OP/OFFER-CANDIDATE-BUILD/01

## Candidate and hash gate

The isolated candidate is built from frozen tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. It applies patch 9403, then the prior active-offer-context patch used here as 9674. The resulting `gra/src/main.ts` is 3,121,715 bytes with SHA-256 `9c9a4a0e97ee150cee0d35af3444fe4241477551a82c18034e6ab173a6bea422`, exactly matching the requested hash.

The full `gra` source subtree and the frozen `docs` inputs used by the package's prebuild script are isolated under this directory. The root candidate `.git` is only a local patch fixture; the repository/product is untouched.

## Build inspection

The package scripts are `prebuild: node tools/bundle-wiki-for-game.cjs`, `build: vite build`, and `typecheck: tsc --noEmit`. The prebuild step writes `gra/src/data/wikiBundle.json`; Vite is configured for `dist` output and the single-file plugin. `package-lock.json` uses lockfile version 3.

Sandbox versions: Node `v26.15.1`, npm `12.2.2`. The lock pins Vite `5.4.21`, TypeScript `5.9.3`, esbuild `0.28.2`, vite-plugin-singlefile `2.3.3`, and Three.js `0.169.0`. No `node_modules` exists in the candidate or its parent, and these packages are not resolvable locally. No dependencies were installed and no build was claimed or run.

Host entry when those locked dependencies are already present:

```powershell
Set-Location 'C:\Users\Maciej Sieracki\C22-Recovery\migration-C22\scratch\G43-TASK01-OP-OFFER-CANDIDATE-BUILD-01\gra'
npm.cmd run build
```

This runs the package's `prebuild` followed by Vite. Its candidate-only output is `gra/dist`.

## Checks

Both patches passed `git apply --check` in order against the isolated candidate. The final main.ts hash gate passed. No host, Chrome, product, or runtime action was performed.

Exact artifact sizes and hashes are in `SHA256SUMS.txt`; machine-readable results are in `offline-check.json`.
