# C22/MIG15/TASK01/G38/EVAL/HOST-UI14-OBSERVATION/01

## Verdict

**PASS WITH NOTES for the narrow observation and integrity claims.** The five G37 ledger rows 8325–8329 are contiguous, bind to one native turn, and the G37 source artifacts and the supplied host report/build pins independently match their recorded SHA-256 and byte counts. The host report records one captured target ID, one original navigation, successful pinned responses, and the first-turn city-placement boundary. Offline negative mutation checks reject a changed report target ID and an extra page target.

This does not qualify UI14 runtime behavior beyond what the host report records. The supplied host JSON was created at `2026-12-28T23:12:07.495Z`, later than the `23:10:13.626753Z` receipt timestamp on seq8325–8329. It is not pinned as an artifact in those five rows. It is separately validated here against the requested SHA-256. The ledger’s RESULT at seq8329 says the native turn was still running at receipt; later seq8340 records `completed` for the same child and turn at `23:15:02.907061Z`.

## Evidence checked

- SQLite `scratch/C22-MIGRATION-20261227.sqlite`, rows 8325–8329: four ARTIFACT events followed by RESULT, all with the same task key and native turn thread `01a2bee7-a50c-7373-aa73-48a2a5f3687d`. Artifact rows give paths, byte counts, SHA-256 pins, and matching `23:10:13.626753+00:00` receipt timestamps.
- Source `scratch/host-nativeG37.json`, 1249 bytes, SHA-256 `a2f3017dc092a020d027ca1ec855553661769d166e33deeee9f13b7a342549da`. Its child `01a2bee7-a497-78c3-afb4-afccefe984ab` and turn match seq8311, seq8329, and seq8340.
- Seq8340 records `NATIVE_COMPLETE_OBSERVED` from `collaboration.list_agents`, status `completed`, for that same child/turn. This is post-seq8329 completion evidence, not something seq8329 itself established.
- Supplied `scratch/host-8329-a.json`: 2672 bytes, SHA-256 `7d7aaf0e6309e8b2c647937c4f0debe7bbc5a906532b2d5e0a0ad22af322de25` (matches requested pin). It has matching top-level and capture target IDs `C05CD5D261ED8DF6A0B3E066F1D61F58`, `navigationCount: 1`, `refetched: false`, `capture.ok: true`, four HTTP 200 response records with exact names/byte counts/hashes, and `ui14.reachedFirstTurn: true` with `initial-game-to-first-turn-city-placement`.
- G37 artifacts match seq8325–8328: `loopback-host-entry.cjs` 7648 bytes / `d535b372e87cec87f4fdc887c0933549fa312d28abf2fc4e70f9ea5bcf845e1f`; test file 2975 bytes / `cf6079b4e8e5f785b74af7f40cb241f5a3cbaecf7737de4c81875f72fc5560eb`; README 1908 bytes / `77f8fda84311b1c68790d707ef70cc1011018d5deafe97c224b02ce9f198ac8f`; RESULT 1030 bytes / `5b3206f1cfd00c67c426d7a5e12fce1171bc41df00a558ffd7a56f62d340bd94`.
- The G37 module pins G32 and G33. Both source files match the report’s byte counts and hashes. All four actual files in `scratch/host-task14-cfbe3ae0-02` match the report’s captured size and SHA-256 records.
- Source control flow selects the unique `about:blank` page via G32 `checkBlankTarget`, passes that page and target ID to the one-navigation capture, and passes the same page object to the UI14 driver. The captured report echoes the target ID. The static path supports continuity from initial target selection through the driver call; there is no per-action CDP target-ID trace or post-navigation target recheck in the report.

## Negative checks and tests

The EVAL-only test file runs five checks: all requested report/API/build pins; report target/capture and first-turn consistency; negative capture-target substitution; negative extra page target through the real pinned G32 selector; and report SHA calculation. Result: 5 passed, 0 failed. Both EVAL files pass `node --check`.

Exact command:

```powershell
node --check .\scratch\G38-TASK01-EVAL-HOST-UI14-OBSERVATION-01\host-ui14-eval.cjs
node --check .\scratch\G38-TASK01-EVAL-HOST-UI14-OBSERVATION-01\host-ui14-eval.test.cjs
node --test .\scratch\G38-TASK01-EVAL-HOST-UI14-OBSERVATION-01\host-ui14-eval.test.cjs
```

## Actual evidence vs #43 acceptance gaps

Actual evidence here is limited to loopback-loaded build response identity, target selection/report consistency, and the reported first-turn city-placement prompt. It does not show #43 diplomacy UI acceptance, an offer addressed to the intended player, gold or city transfer, trade continuation, or a readback after those actions. Those remain acceptance gaps for #43 and are not inferred from this UI14 entry report. No Chrome or host command was run in this EVAL.

## EVAL artifacts

Pins for this report, verifier, and tests are listed in the EVAL RESULT message and can be recomputed with PowerShell `Get-FileHash` and `Get-Item`.
