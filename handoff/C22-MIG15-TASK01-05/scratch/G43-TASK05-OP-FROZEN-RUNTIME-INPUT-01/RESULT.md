# C22/MIG15/TASK05/G43/OP/FROZEN-RUNTIME-INPUT/01 RESULT

## Outcome

`COMPLETE_INPUT_TREE_READY; ACTUAL_RUNTIME_ROUNDTRIP_BLOCKED`. The requested serialization/load scenario was not executed, and no synthetic PASS is claimed.

## Frozen source input

A direct `git archive cfbe3ae0d762634ad423cfb641ab46e4d3675f81 -- gra/src gra/data gra/package.json gra/tsconfig.json` could not run because the workspace's parent partial clone does not contain that commit object (`git cat-file` reports it missing; archive reports not a tree). No dependency or repository fetch was completed. An earlier local frozen archive at `scratch/G43-TASK03-OP-REFUSAL-RECEIPT-PATCH-01/frozen-copy/gra` is explicitly identified in its README as the cfbe tree. I materialized the requested paths from that archive and verified its two key source blobs against the TASK05 frozen pins: `main.ts` = `f12b03f9613eb4487666a18c196b63fa9589b14c`, `production.ts` = `a21648e105e7efbf09dbb7d7faf3ae04c1fa7f23`. Thus the tree is locally available and source-blob-pinned, but this turn did not create it with a successful git-archive command.

`complete-frozen/gra` contains the requested `src`, `data`, `package.json`, and `tsconfig.json`: 1,164 files, 100,170,139 bytes total. `INPUT-MANIFEST.tsv` gives each relative path, byte size, and SHA-256.

## Exact patch 9461

Copied patch SHA-256 matches the required `F443312F44920708ABA90F22F2AA8914F96F152C488BBA775338D4B144CFF545`. `git apply --check` passed against a separate complete disposable copy; the exact patch was applied only there. The applied `main.ts` and `production.ts` hashes match the prior OP result. `complete-frozen/gra` remains the unpatched input tree.

## Runtime assessment

Node v26.15.1 and `npm.cmd` are present. No `node_modules` exists in the complete tree or the inspected local game source roots. The global npm module root contains only `npm`. These required package modules are therefore unavailable locally: `three`, `@types/three`, `esbuild`, `jpeg-js`, `jsdom`, `playwright`, `pngjs`, `typescript`, and `vite`. No install was attempted.

The actual functions are private to the game's `boot()` closure and depend on initialized game state and page globals. The existing actual recruitment test entrypoint is `window.__empireRecruitTestDebug` in `main.ts` (created only for `?civTest=1` after boot); it exposes commander selection, `queueIntents`, and `quickSave`/`loadSlot` wired to `persistSaveToSlot` and `loadGameFromSlot`. That hook is the concrete next entrypoint for the two-commander scenario, but entering it requires the running page. With required dependencies absent and browser execution prohibited, it cannot be invoked in this turn.

No save was opened or modified. No browser, Chrome, product, or runtime action was performed. The EVAL 9292 caveat remains: its local snapshot could not inspect later declared event rows and establishes no product qualification.
