# Evaluator — SAVESTATEFIX / natural `aiCmdResume` reachability

## Verdict

**Yes, `aiCmdResume` is reachable through a legal player-facing save UI during a natural incoming AI attack; it is not limited to the inaccessible synchronous `finishIncomingBattleUi` window.** This is the pending pre-battle decision window. The actual incoming-battle pre-battle UI explicitly provides a save button, wired to the production quick-save function. Existing forced-state evidence does not exercise this natural path or prove that the resume command survives save/load.

## Remote evidence

- Verified actual GitHub refs with `git ls-remote`: `main` = `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4`; `codex/civ-savestate-followup` = `63584e7bc0e4879e1f7932380584acb63f5d9852`.
- Dispatch `435131764a3f28ca3c3d464ca4407a2336969171` requires natural battle/menu/turn transitions for live claims, and says forced attempts must be labeled separately.
- Report commit `63584e7...` has the forced-state caveat: its probe did not run a real battle or observe non-null `aiCmdResume`; it says a browser observer cannot inject between HUD refresh and `onResolved`.

## Code path and event order on `main`

1. `gra/src/main.ts` around 48911: the natural AI `attack` command detects a defender roster containing owner 0, sets `aiCmdResume` to the owner list/index/commands/next command index, sets `aiTurnAwaitingBattle`, then calls `launchIncomingMapFieldBattle`.
2. `launchIncomingMapFieldBattle` calls `showPreBattle` with callbacks. Its incoming-battle callback object includes `onSave: () => doQuickSave(false)` (around 39684); the supplied options mark it as an automatic end-of-turn battle, but with standard manual resolution the pre-battle dialog remains open for player input.
3. `gra/src/ui/preBattle.ts` renders the Save action whenever `cb.onSave` exists and binds that action to the callback. Its prompt text says save is available before battle. This is a genuine player-facing action while `aiCmdResume` has already been set.
4. `doQuickSave` proceeds to production `persistSaveToSlot`; the save blocker is only an open battle scene or post-battle summary, not the pre-battle dialog. First-city restrictions still apply normally. Thus a normal established game can save from this pre-battle UI.
5. The separate synchronous resolution window is also real but not user-interactable: handler hides preBattle, resolves/closes battle UI, then `finishIncomingBattleUi` sets `battleUiResolving`, refreshes HUD, calls `onResolved`, and clears the flag in `finally`. `onResolved` calls `runAiPhaseThenFlush`; `runAiPhase` reads the resume tuple into locals and immediately nulls `aiCmdResume`, before its next async work. Browser input cannot land inside this same JS call stack. This does not negate the earlier pre-battle save window.
6. `buildSaveGameSnapshot` does not serialize `aiCmdResume`, `aiTurnAwaitingBattle`, or `battleUiResolving`. `loadGameFromSlot` first calls `prepareSessionForLoad` -> `resetEndTurnBlockers`, which clears the resume state. So the legal save appears to preserve world snapshot but not the suspended command continuation; this is a code-based expected gap, not a live-tested result.

## Qualified test proposal

Use a normal browser session and a deterministic fixture/seed that naturally produces an AI attack against a player unit during end-turn; do not set `aiCmdResume` or blockers in a test hook. Keep the standard manual pre-battle choice enabled. A test-only **read-only** observer should log the tuple and flags when the incoming pre-battle is visible, and prove that the visible `Zapisz` action is active. Click that UI action and require the production save success result. Then reload the page, load the produced slot through the production load UI, and compare the AI command trace/state against a no-save control from the same fixture.

Log at least: `turn`, attacker/defender IDs, `aiCmdResume` owner/command indices and command digest, `aiTurnAwaitingBattle`, pre-battle/battle/summary visibility, save result/slot, loaded world-state digest, subsequent AI owner-command trace, and duplicate/omitted command counts. The pass criterion for a resume-preservation requirement is that the remaining AI commands after the interrupted attack execute exactly once and match the control. If they are dropped or replayed, mark failure. Keep the forced-state round-trip as a separate test. Avoid relying on a programmatic save injected into `finishIncomingBattleUi`: that tests an unreachable synchronous instant, not the UI path now identified.

## Limits

No Chromium was launched because the browser slot is occupied. No product/worktree files were edited and nothing was pushed. The reachability conclusion is a source audit against fetched GitHub `main`; the natural fixture/save/reload behavior remains untested. The pre-battle manual save path assumes standard manual battle resolution; automatic-only game settings may resolve without exposing an input interval, so pin that setting in the test fixture.
