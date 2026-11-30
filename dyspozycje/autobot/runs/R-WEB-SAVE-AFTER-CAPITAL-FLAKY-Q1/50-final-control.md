STATUS: PASS-WITH-SCOPE-LIMITS
DOMAIN: GAME
TEMAT: R-WEB-SAVE-AFTER-CAPITAL-FLAKY-Q1
FINAL CONTROL: independent review of candidate `aceb42b6d765f277e5a1a6c7ae9bf84a99131a60` (containing operator candidate `777c0db0956298643bb94133e05fc27e4022314f`).

DECISION: The bounded direct-persistence probe passes. The evidence supports reliable persistence for the tested early-game production path. This does not explain the earlier 2/7 observation and does not establish manual-save UI reliability or behavior with larger late-game saves. No production fix is justified by this evidence. This verdict closes only the stated probe; it does not authorize integration or deployment.

INDEPENDENT GATES:
- Inspected the candidate test, evidence, evaluator report, and production call path in the candidate worktree. `__nnsMeasureDebug.quickSave` delegates to `persistSaveToSlot`; that function builds the game snapshot and awaits `saveToLocal`, the IndexedDB persistence path. The harness separately reads body and metadata records from IndexedDB.
- `node --check gra/tools/save-after-capital-repeat-live-test.cjs`: PASS.
- Candidate evidence consistency check: PASS, 10/10 records with `ok`, parseable non-empty body, at least one city, metadata present, capital founded, and no page errors. The saved `bodyBytes` field is actually JavaScript string length (36,618 code units), not a byte measurement; the operator and evaluator corrected this in their reports.
- Fresh independent live run: rebuilt the isolated bundle with `node tools/test-hook-setcitylimit-live-bundle.cjs /workspace/work/saveflaky-fc-live`, then ran `node tools/save-after-capital-repeat-live-test.cjs /workspace/work/saveflaky-fc-live/Gra-LIVE.html`. Result `PASS`: capital founded, 10/10 successful writes; every body was present and parseable, contained one city, and had metadata; no page errors or console error entries. The durable run output is `evidence/live-final-control.json`.

SCOPE / LIMITS:
- The repeated writes use the production persistence function after founding the first city in a fresh early-game game. This directly checks write results and IndexedDB readback.
- The test does not reproduce the original 2/7 conditions or identify what caused them. The attempted manual-save dialog clicks were blocked by an open city/build panel; that is a UI harness limitation, not a failed save. The independent direct-path run does not prove UI interaction.
- Larger late-game payloads and quota pressure remain unmeasured. Treat any claim about those conditions as NOT PROVEN.
- No product source was changed. No merge, integration, or deployment was performed.

CHECKLIST:
1. Dispatch and GOAL inspected; run ID is consistent across the available run artifacts.
2. Evaluator verdict reviewed. There are no numbered objections requiring an operator defense or per-objection ruling.
3. Scope caveats are material and retained explicitly above; they do not invalidate the narrow direct-persistence result.
4. The evaluator's corrected payload measurement matches the harness (`raw.length`).
5. The candidate modifies only run documentation; the operator's candidate modifies the test harness and run evidence, with no production code changes.
6. The run directory is the record for this bounded probe. The project registry is outside this candidate's changed files and is not updated by this review.

NEXT: The bounded direct-persistence probe may be recorded as complete with scope limits. Reopen the broader failure investigation only if the original 2/7 setup is reproduced or UI-driven / late-game persistence becomes explicit scope.
