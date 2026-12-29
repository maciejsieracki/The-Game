# C22/MIG15/TASK05/G43/OP/BOOTED-QUEUE-PROBE/01

## Integration

`queue-roundtrip-probe.cjs` exports `runExistingPage(existingPage, options)`. The caller supplies an already-open Playwright page displaying the `?civTest=1` profile. The module checks the local host input at `scratch/host-task14-cfbe3ae0-02/index.html` against SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` and requires its hook marker. It does not create, navigate, close, or reconnect a page.

Example for an authorized caller, not run as part of this package build:

```js
const { runExistingPage } = require('./queue-roundtrip-probe.cjs');
const report = await runExistingPage(existingPage);
```

The one-shot probe requires the actual frozen page hooks. It checks world readiness, two existing living commanders, active-owner city IDs, and empty recruitment queues. It uses the real hook to select commander 1, order one available unit, inspect the queue, save and load a fresh pre-production slot, select commander 2, advance actual turns with `__eraTestDebug.endTurn`, observe the completed queue and new rally unit, then save and load a separate fresh post-production slot. The original commander selection and only the two probe-owned save keys are restored/removed when possible. Slot names are random, restricted to the probe namespace, and checked against both IndexedDB and legacy localStorage before each write. If storage enumeration is unavailable or a key already exists, it blocks before ordering or saving.

The module does not use setup or substitute-state hooks such as `ensureAndSelectGeneral`, `setResources`, `clearQueues`, `cloneCityForTest`, or synthetic spawn. Missing API, queue entry, production readback, or save/load proof returns `BLOCK`.

## API limits

The frozen `__empireRecruitTestDebug.queueIntents()` API exposes unit type and `rallyGeneralId`, but no distinct queue-entry ID. Its `rallyUnits()` API exposes actual new unit ID and rally commander, but not produced `typeId`. The report records both limitations and does not invent those fields. This is diagnostic baseline coverage, not patch/P8 qualification.

## Offline wrapper checks

Run only these offline checks from this folder:

```powershell
node --check .\queue-roundtrip-probe.cjs
node --check .\queue-roundtrip-probe.test.cjs
node --test .\queue-roundtrip-probe.test.cjs
node .\queue-roundtrip-probe.cjs --offline-test
```

They inspect the file pin and wrapper failure/guard paths with local fakes only. They do not execute the host index, browser, game, or a live save.
