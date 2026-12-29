# G42 TASK04 same-page city host

Offline integration of the isolated 8811 launcher and the human point-review gate. One `--host-run` owns one isolated launcher page through UI14 setup, the event-8813 pinned `runCityListStep` call, PNG save, human-selected coordinates, full human approval tuple, optional one map click, and the second event-8813 city-list read. It never waits for a city-count selector on the map.

The screenshot is written before coordinates are requested. The human chooses and types the coordinates, then manually enters the full approval tuple. The runner prints the tuple syntax only, never the values as an approval, never logs the approval input, and reports only whether the gate accepted it. Missing input, timeout, PNG byte/SHA change, page navigation, URL change, stale tuple, or point hit-test failure blocks before the click. At most one map click is attempted. Both public city-list reads use the same `page` object as the launcher.

`--diagnostic-png` performs the pre-PNG public read, saves a PNG, takes another screenshot, and requires identical SHA-256 bytes. It has no coordinate prompt or click call and reports `clickCount: 0`.

## Offline checks

```powershell
node --check scratch/G42-TASK04-OP-SAME-PAGE-CITY-HOST-01/same-page-city-host.cjs
node --check scratch/G42-TASK04-OP-SAME-PAGE-CITY-HOST-01/same-page-city-host.test.cjs
node scratch/G42-TASK04-OP-SAME-PAGE-CITY-HOST-01/same-page-city-host.test.cjs
```

The strict double asserts the full sequence and identical page identity at the pre-read, screenshot, canvas checks, click, and post-read. Negative doubles cover absent consent, tuple mismatch, changed PNG, navigation, and ambiguous public city-list state; all assert zero clicks. Diagnostic mode proves PNG stability and zero clicks. These checks do not launch Chrome or qualify the game product.

## Scope and boundary

Host execution is opt-in. The child did not run Chrome, connect to a host, issue approval, or click. The explicit `--host-run` host instructions are in [HOST-INSTRUCTIONS.md](HOST-INSTRUCTIONS.md). STOP remains in force, P8 remains HOLD, LIVE is false, and `runtimeQualified` is false.
