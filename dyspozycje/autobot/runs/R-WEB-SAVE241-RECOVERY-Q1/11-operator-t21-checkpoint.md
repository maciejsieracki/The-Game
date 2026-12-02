# #241 follow-up — T20 blocking gate analysis

## Source and preserved evidence

- Current GitHub `main` from read-only `git ls-remote`: `a063997827f7bed2082529a408fa369f571c8442` (FALA 949).
- `codex/civ-save241-followup` currently points to `0b72efbc0160ca8143f67f37ba1dc532f24236b7`.
- The recovered pinned release stays `/dev/shm/q241-recovery/index.html`, SHA-256 `52220645faf63cf9edb24ff585494d9e12d4a35715203b3d1dfbb234ea3d57d1`, matching the checkpoint manifest.
- Existing run evidence is preserved as-is in this directory: `retry/result.json`, `retry/run.log`, `retry/failure.png`, `retry/save-Q241-tura-20.png`, the T16 save/load screenshots, and the original runner.

## Finding

T20 was saved successfully through the production menu (`Q241 tura 20`, toast confirms turn 20). The attempted real engine end-turn then failed at the normal game gate. `result.json` records both `[EndTurn] blocked: oferta handlowa AI czeka na decyzję gracza` warnings and failure state `can:false`, `rejected:[]`; all battle-state fields are false. This identifies the blocking condition as an unresolved AI-to-player trade offer, not combat. The preserved `failure.png` visibly shows the blocking side-panel entry `Dyplomacja: Grecy · Rozpatrz →`. A separate city production card also asks for a building choice, but it is not the reason logged by `canPlayerInitiateEndTurn`.

## Qualifying UI handling

Use the normal player-facing decision path:

1. Click the collapsed blocking Diplomacy card in `.civ-side-panel` (`.sp-event.sp-blocking[data-id]`, title `Dyplomacja: Grecy`). Its normal `onEventClick` handler calls `openDiplomacyPendingById` for `diplo-pend-*` entries or `openDiplomacyAudienceForNegotiation` for `negot-*` entries (`gra/src/main.ts`, side-panel setup around 30112; renderer click handler in `gra/src/ui/sidePanelHud.ts` around 988–1011).
2. In the rendered `.civ-diplo-aud` negotiation card for the pending offer, click its enabled player-facing `Odrzuć` action (`button[data-negot-act="reject-package"]`, or the card's `button[data-negot-act="reject"]` when no package action is rendered). Do not invoke `__aiTradeWiringTestDebug.reject`, mutate negotiation state, or disable the option.
3. Wait until the pending offer disappears from the read-only live snapshot and verify `__nnsMeasureDebug.canEnd()` is true before the next real engine end-turn call. If the offer has no rendered reject action, leave the test blocked and record it; do not force progress.

The established live-test helper in `gra/tools/perf-large-empire-stress-live-test.cjs` (roughly lines 90–145) confirms that the actual rendered Diplomacy Audience reject button follows the player's event handler and verifies pending-offer removal. For Q241, prefer opening the side-panel card with Playwright first, then click the rendered button; the helper's test-only `openAudience` opener is an alternate harness entry and need not be used.

## Qualification and blockers

- T16 save/load remains 5/5 according to the existing retry record; T20 save is confirmed. No T20+ continuation qualifies because the failed runner uses `__aiTradeWiringTestDebug.reject(id)` in the harness, whereas the required gate handling must be an actual UI decision. This is a runner limitation, not a game defect.
- No UI was reopened and no new browser/process was started while documenting this finding. The next live run must use the above click path and preserve a new run's screenshots/log separately from existing evidence.
- No repository files, `main`, or remote refs were changed; nothing was pushed. Only this report was added under `/dev/shm`.

## Live UI retry update (2026-12-02)

- The first live run using the actual UI gate handler reached T16, saved `Q241 tura 16`, and advanced the real engine to T17. It then failed before loading the T16 save: the pause-menu `Wczytaj grę` click closed the menu, but the load dialog did not appear within the runner's 15-second wait. Evidence is isolated in `retry/ui-retry-live/`; its screenshot shows the ordinary T17 map. No offer resolution occurred in this run, so there is no qualified T20+ outcome.
- Runner patch SHA: `efe8fede2947345d3634c0a5f7c2f835c3ba5f18bf35bb93e2e80879d1b12138`. It clicks the side-panel Diplomacy card and the matching enabled Audience reject button. It extends the load-dialog wait to 45 seconds and captures state diagnostics if it still fails. `node --check` passes.
- A follow-up start briefly overlapped another task's newly launched Chromium. It was stopped immediately to restore the single-browser constraint; `retry/ui-retry-live2/result.json` contains only the startup failure and no game progression. The separate ration task still owns the live browser slot; Q241's next live attempt is waiting for that slot to clear.
- The current `?civTest=1` release does not expose `__dealsLiveDebug` (that hook is gated on DEV or `?playtest`), so the first patched runner's read-only snapshot was null at T20 and it stopped without altering the offer. The current runner revision relies only on visible UI: click the blocking `Dyplomacja:` card, inspect the rendered `.da-negot` row, click its enabled reject button, wait for that exact card to disappear, then require `__nnsMeasureDebug.canEnd()` before advancing. Current runner SHA-256: `d7fe1f0b4f69fd7e88978a1243131c54f9a1978b8a4a0bcf8626d8b57c2a1459` (`node --check` passes).
- Per coordinator instruction, the newest run (`retry/ui-retry-live4/result.json`) was halted before gameplay to reserve Chromium for the prioritized stockpile trial. It has `steps: []`; the pinned SHA was verified and no game interaction occurred. Do not treat it as a product failure.
- Live attempt `retry/ui-retry-live5/` again reached T20 and saved successfully. It opened the real Diplomacy Audience, whose screenshot confirmed the incoming offer row (`PREZENT OD NICH …`) and the player-facing package-wide `Odrzuć` control at the bottom of the Audience. The runner's first version incorrectly expected the reject button inside the offer row and stopped before clicking anything; this did not alter the offer. Updated runner now clicks the rendered Audience-level `button[data-negot-act="reject-package"]` (falling back to row-level reject only if needed), records the visible offer IDs/text, and waits for those rows to disappear. Runner SHA-256: `f63e50f189224ee9a17c129d3baf4d5f0f46b0ca389a3c85c6ce6d0987f3732d`; `node --check` passes.
- Live attempt `retry/ui-retry-live6/` qualified the gate handling at T20: it clicked the actual Audience package-level reject button for offer `negot-umowa_handlowa-0-1-t20-1`, the row disappeared, and the real engine advanced T20→T21. It then timed out opening the pause menu before loading the T20 save; screenshot and result are preserved. No T25/T30 qualification yet.
- Current runner adds a bounded retry for the real MENU button, waits for end-turn idle, and captures visible dialogs/button state on repeated timeout. Runner SHA-256: `7229f4654e655d108c72c33d51b490c49cae31abff2c6e5aed059200c478e4b6`; `node --check` passes. Further Chromium work is paused until the coordinator releases the slot after the integrated stockpile-switch trial.
