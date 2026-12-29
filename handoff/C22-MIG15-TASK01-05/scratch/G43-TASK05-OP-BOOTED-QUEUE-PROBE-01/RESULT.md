# C22/MIG15/TASK05/G43/OP/BOOTED-QUEUE-PROBE/01 RESULT

## Result

Built executable module `queue-roundtrip-probe.cjs` for a caller-owned existing `?civTest=1` page. It verifies the byte-pinned host index path/hash and the exact hook marker before evaluating the page. It is one-shot per page object and never launches, navigates, closes, or takes ownership of that page.

The module's live path requires actual game hooks for readiness, two existing leaders, an available unit, an initially empty active-owner recruitment queue, pre-production `quickSave`/`loadSlot`, a commander change, real turn advancement, production readback, and post-production `quickSave`/`loadSlot`. It uses random probe-only slot IDs, checks both IndexedDB and legacy localStorage key spaces before each write, blocks on collision/unavailable storage enumeration, and removes only probe-owned keys after the run. It does not synthesize leaders, resources, queues, or units.

The live module was not executed: no existing page was supplied for execution, and this task prohibited host/browser use. This is not a game result and does not qualify patch 9461 or P8.

## Offline wrapper verification

`node --check` passed for the module and test file. `node --test queue-roundtrip-probe.test.cjs` passed 11/11 offline wrapper tests. `node queue-roundtrip-probe.cjs --offline-test` returned `OFFLINE_WRAPPER_PASS`. Tests cover the pinned host bytes/marker, profile requirement, random slot namespace, missing page/hook/API storage enumeration, existing-queue and slot-collision BLOCKs, no side effects on those blocks, and one-shot page ownership. No browser, host, user save contents, or game state was touched.

The host index was read only and verified: 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.

## Frozen API evidence and limits

Frozen `main.ts` declares `window.__empireRecruitTestDebug` only under the `?civTest=1` gate. `order` uses `orderEmpireRecruitment`, `quickSave` calls `persistSaveToSlot`, `loadSlot` calls `loadGameFromSlot`, `queueIntents` reads the real `cityProd` queue, and `rallyUnits` reads actual spawned units. `__eraTestDebug.endTurn` delegates to `advanceSeat()`.

The API does not expose a distinct queue-entry ID or a produced unit `typeId` through `queueIntents()`/`rallyUnits()`. The wrapper requires a single accepted order into previously empty queues and correlates its target with one new actual rally unit ID, while reporting that exact entry-ID and produced-type readback are unavailable. It never claims they were directly observed.

Earlier EVAL 9292 caveat remains: its local snapshot could not inspect later declared event rows and does not establish product qualification.
