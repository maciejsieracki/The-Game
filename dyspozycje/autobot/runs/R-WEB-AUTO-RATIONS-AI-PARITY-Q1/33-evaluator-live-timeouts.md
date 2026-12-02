# Evaluator note — integrated stockpile UI timeout

Date: 2026-12-02 UTC. Scope: read-only assessment of checkout `/dev/shm/ration-int-github`; no Chromium launch, no repository edits.

## Verdict and evidence

**BLOCKED / not qualified** for live end-turn and pause-menu save/load on this integrated candidate. Product SHA: `2063cf0ae1e87626c52077f11bb9206df8cdee61`; report checkout HEAD: `f26983c54d7f4439c3126f7387c3daab6fb2c35d`; base `main`: `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4`.

Existing artifacts report Vite build PASS and 91/91 targeted Chromium assertions PASS. The latter are a separate test suite and do not establish the full live UI flow. Two integrated runs reached a real started game, T1 with 8 cities. Attempt 1 opened the Spichlerz panel and observed the checkbox OFF, then Playwright's checkbox click timed out while attempting the input. Attempt 2 timed out after Playwright resolved the visible Spichlerz HUD role-button and began clicking it; it did not reach the panel or checkbox. Neither run reached end-turn, save, or load. The logs show no evidence for those actions, so they must remain unqualified.

## What is known about the timeouts

The selectors resolve and Playwright reaches the action phase (`performing click`); this is not a selector-not-found failure. The 30-second limit expires after dispatch/action begins, so the artifacts do not establish whether the delay is Chromium input/compositor responsiveness, synchronous work in the click handler, or broader resource pressure. `GAME_READY` itself took about 3m30s from page load in attempt 2. The run is expensive and apparently sluggish, but attributing the timeout to one specific subsystem would exceed available evidence.

Code inspection shows the Spichlerz HUD activation is delegated by `ensureBarActionsBound` to `handleHudBarAction`, then the configured `onOpenEmpireDetail`, `openEmpireDetailFromHud`, and `showEmpireDetailPanel('spichlerz')`; the last synchronously renders the panel and refreshes the HUD. This identifies a plausible costly section, not a proven root cause. The actual turn button path is `data-act="end"` → `handleHudBarAction('end')` → configured `advanceSeat()`. The menu path is `data-act="menu"` → configured `toggleGamePauseMenu()`; save/load then use the pause menu's own `[data-act="save"]` / `[data-act="load"]` controls.

## Recommended concrete next run

Preserve the live game setup and state assertions. If Playwright's pointer click continues to stall, trigger the **actual rendered production element** with `locator.evaluate(el => el.click())` for the Spichlerz chip, stockpile checkbox, `button[data-act="end"]`, menu button, and pause-menu save/load controls. This fires the real DOM click handlers and follows the same product callbacks, while bypassing Playwright's pointer actionability/stability wait; it is a programmatic DOM activation (`isTrusted === false`), so label it as such and do not claim physical pointer input was qualified. After each activation, require observable UI/state effects: panel and checkbox state; turn advances exactly once and end-turn progress clears; pause/save/load dialogs open and close; loaded turn and persisted toggle match; zero page errors. If `.click()` itself hangs, capture phase timing and the last marker and stop: that would support handler/main-thread or browser responsiveness investigation, not justify a test-hook substitution.

Do **not** use `window.__eraTestDebug.endTurn()` to claim UI end-turn: it directly calls `triggerPlayerEndTurn()` and bypasses the HUD wiring. Likewise, calling `openEmpirePanel()` debug hooks can diagnose panel logic but cannot stand in for clicking its UI. Existing report says only two production attempts were authorized; any extra run needs explicit authorization from the project owner / governing qualification procedure.
