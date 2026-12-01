# Final Control — SAVESTATEFIX follow-up

## Verdict: PASS-WITH-NOTES

This is an independent read-only control of the operator and evaluator evidence. No product files were changed. The evidence supports the bounded save/load continuity claims; the natural post-battle resume sequence remains unmeasured.

## Evidence review

- Baseline fetched before review: `origin/main` at `b6e86da1de42c81195bbaddede6d403653ea1f42`. Operator: `9265ad172d00b1c34e23e4be340bab72bc193796`. Evaluator: `1a855c5fb588892f207559d2f976f707f26a1e60`.
- The saved wonder-counter map at turn 3 contains 13 owners: 12 values of `2` and owner 121 at `0`. The pause-load map is exactly equal to the save map.
- In the recorded maximum-setup A/B run (seed 4242), B matches A at turns 4–9: six of six turns equal, zero unit/city diffs, and zero recorded B page errors. Both A and B report PASS. The single-file bundle is recorded as matching the established ROBOCZA FALA 948 manifest.
- This Final Control checked the machine-readable evidence and source call sequence; it did not rerun the six-turn Chromium capture. The JSON is a compact summary, not raw browser logs.

## Forced-state scope and natural reproduction condition

The forced save-window probe founds the player's first city, sets `aiTurnAwaitingBattle` and `battleUiResolving` through the test hook, and then uses the production save/load round trip. It records save accepted, load returned, `canEnd=true` on turn 1, and zero page errors. It creates no real battle and no non-null `aiCmdResume`; this verifies only the forced flag state and production save/load behavior.

To reproduce the natural state, a real AI attack must target a player-owned defending unit. The AI path then writes a non-null `aiCmdResume` (owner list/index, command list, and next command index), sets `aiTurnAwaitingBattle=true`, and launches the incoming battle. After the battle scene and post-battle summary have closed, `finishIncomingBattleUi()` sets `battleUiResolving=true`; its synchronous order is `updateHud()`, `refreshD1bHud()`, then `onResolved()`. The precise candidate save boundary is after those UI surfaces close and before `onResolved()` starts the AI resume, while `aiCmdResume` is still non-null and both pending flags are true. The resume callback then consumes the saved resume data and clears it. A controlled hook at that boundary would need to call the production save path synchronously; ordinary user input may not reach this brief window. The player's human seat must already have founded its first city, and any other human seats must also have cleared the first-city save guard.

The current battle save guard blocks while a battle scene or post-battle summary is open. The natural save-window question is therefore specifically about the short callback boundary after those surfaces close, not saving during the battle itself. No probe in this evidence set reaches that boundary, so no claim is made that this natural state has been saved successfully.

## Checks and limitations

- `node --check gra/tools/save-load-continuity-live.cjs`: PASS.
- `node --check gra/tools/save-state-battle-resume-window-live-test.cjs`: PASS.
- `node gra/tools/save-load-ai-state-fields-test.cjs`: 29 PASS / 0 FAIL.
- Machine-readable evidence consistency: PASS — 12 positive counter values, exact map restoration, six matching turns with zero diffs, and forced-state result consistent with the operator and evaluator reports.
- `git diff --check`: PASS.
- Not run: a real battle-to-post-battle-to-AI-resume probe or a new long browser run. No product changes and no push.
