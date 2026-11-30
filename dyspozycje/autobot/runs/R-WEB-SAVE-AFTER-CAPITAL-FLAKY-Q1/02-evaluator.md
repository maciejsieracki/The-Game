STATUS: PASS-WITH-SCOPE-LIMITS
DOMAIN: GAME
TEMAT: R-WEB-SAVE-AFTER-CAPITAL-FLAKY-Q1
EVALUATOR: Independent review of candidate `777c0db0956298643bb94133e05fc27e4022314f`.

VERDICT: The evidence supports reliable persistence for the tested early-game production save path. No production fix is indicated by this run. This verdict does not explain the earlier 2/7 report or establish behavior for the manual-save UI or larger late-game payloads.

READBACK:
- `evidence/live-repeat.json` reports `result: PASS`, `capitalFounded: true`, and 10 attempts.
- Each attempt returned `ok: true`; the direct IndexedDB read found a non-empty parseable body with at least one city and a metadata record (`metaTurn: 1`). Thus all 10 production save writes were verified by readback.
- The evidence contains no page errors. Captured console entries contain no errors; the two WebGL `GPU stall due to ReadPixels` warnings are performance warnings.
- `node --check gra/tools/save-after-capital-repeat-live-test.cjs`: PASS. Evidence consistency check: PASS, 10/10 attempts and all expected readback fields.
- Payload discrepancy resolved: the operator note had said 37,373 characters. The evidence records `bodyBytes: 36618` for every attempt, and the harness assigns `raw.length` to that field. Correct value is 36,618 JavaScript string code units, not bytes.

SCOPE REVIEW:
- `__nnsMeasureDebug.quickSave` calls `persistSaveToSlot`; the production path calls `buildSaveGameSnapshot` and awaits `saveToLocal`, which writes to IndexedDB. The harness then reads both the save body and metadata directly from IndexedDB.
- The 10 writes occur after the first city is founded in a fresh early-game session. They do not reproduce the original 2/7 harness or stress larger late-game saves/quota conditions.
- The separate manual-save dialog click attempt was blocked by the city/build panel. That is a blocked UI attempt, not a persistence failure; the direct production-path result cannot be treated as validation of UI interaction.
- No production source was changed. No merge, deploy, or integration performed.

RECOMMENDATION: Close this narrow direct-persistence probe as PASS-WITH-SCOPE-LIMITS. Reopen investigation only if the original failure is reproduced with its harness/conditions or if UI-driven or late-game persistence is explicitly in scope.
