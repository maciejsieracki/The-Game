STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE-AFTER-CAPITAL-FLAKY-Q1
GOAL: Diagnose intermittent inability to save after first city; repeat at least ten real writes with console and IndexedDB readback; address a confirmed cause or harness false failures.
BAZA: `origin/main` @ `2f2b1a52bca38e976260a27bb4c1d537e4972097`.
ZMIANY/COMMIT: Added `gra/tools/save-after-capital-repeat-live-test.cjs`, a live repeat harness that uses the game's `__nnsMeasureDebug.quickSave` test hook (which calls production `persistSaveToSlot`) and verifies each record directly in native IndexedDB. Added dispatch and evidence to this run. No production code change: no persistence failure reproduced.
TESTY:
- Live Chromium, fresh isolated game, 4 rival civilizations, after founding the player's first city: 10/10 writes returned `ok=true`.
- All 10 bodies were present in IndexedDB, parseable JSON, and contained the founded city; all 10 metadata records existed. Each body's JavaScript string length was 36,618 code units (`evidence/live-repeat.json` field `bodyBytes`; the harness uses `raw.length`, so this is not a byte count); turn metadata was 1.
- Captured browser console in `evidence/live-repeat.json`; no console errors and no page errors. Console contained normal boot/map-generation messages and WebGL `GPU stall due to ReadPixels` performance warnings.
- `node --check gra/tools/save-after-capital-repeat-live-test.cjs`: PASS.
- The earlier 2/7 observation was not independently reproduced from its original harness/evidence, so this pass does not explain that result or rule out late-game quota pressure. A separate attempt to click through the manual-save UI was blocked by the open city/build panel in the harness; this was not counted as a save failure. The repeated test calls the same production `persistSaveToSlot → saveToLocal → IndexedDB` write path as the dialog.
BLOKADY: None for the direct persistence path. UI-driven repeated dialog clicks and larger late-game save payloads were not measured.
RUNDY: Operator 1/5.
NASTĘPNY KROK: Independent Evaluator should inspect test scope/evidence and decide whether the 2/7 report needs a separate late-game/quota reproduction.
DEPLOY/PUSH: NIE WYKONANO.
