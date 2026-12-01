# Independent evaluator — SAVESTATEFIX follow-up

Baseline: `b6e86da1de42c81195bbaddede6d403653ea1f42` (`origin/main`, freshly fetched). Evaluated operator commit: `9265ad172d00b1c34e23e4be340bab72bc193796`.

## Result: PASS-WITH-NOTES

The recorded live evidence is internally consistent and supports the stated bounded claims. The six-turn A/B capture at save turn 3 contains 13 owner entries in `aiWonderStuckTurnsByOwner`: 12 active entries at value 2 and one zero at owner 121. The post-pause-load map is exactly equal as normalized owner/value pairs; B matches A at turns 4–9 with zero reported unit/city diffs, and the compact evidence records zero B page errors. The test runner parses the counter from the production `buildSaveGameSnapshot` output, and its B path stores the snapshot via `saveToLocal` before calling production `loadGameFromSlot(slot, true)`.

The forced-resume probe is also accurately described as a forced-state save-window test: after the player capital exists, the fixture sets `aiTurnAwaitingBattle` and `battleUiResolving`, verifies `canEnd=false` with no battle UI, then invokes `__settingsLive.saveRoundTrip()`. That hook calls production `persistSaveToSlot` and `loadGameFromSlot`; the recorded save succeeds, the load returns to `canEnd=true` on turn 1, and page errors are zero. `persistSaveToSlot` blocks an open battle scene or post-battle summary, not these two session flags by themselves.

This does **not** establish that the exact forced state occurs naturally after a real battle. No battle was opened/resolved and no non-null `aiCmdResume` callback was installed. Thus the natural battle-to-resume timing remains unmeasured, as the operator explicitly states; this is a limit on the broader claim, not a contradiction in the forced-state observation. No long Chromium rerun was performed.

## Independent checks

- `node --check gra/tools/save-load-continuity-live.cjs`: PASS.
- `node --check gra/tools/save-state-battle-resume-window-live-test.cjs`: PASS.
- `node gra/tools/save-load-ai-state-fields-test.cjs`: **29 PASS / 0 FAIL**.
- Read-only consistency assertion over `evidence-followup/live-probes.json`: PASS — 12 positive counter entries, exact save/load map equality, six equal turns with zero diffs, B page-error count 0, and forced-state save/load fields agree.
- `git diff --check b6e86da1d HEAD`: PASS. The operator commit changes only live-test/evidence files; no production game source changed.

The live A/B runs were not re-executed in this evaluation. The stored JSON is a compact summary rather than raw browser logs; it preserves the active map, exact restored map, six turn comparisons, bundle hash/size/manifest match, and forced-window result needed to assess the reported claims. No product edits or push were made.
