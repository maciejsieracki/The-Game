# Operator — prepared DOM-click live qualification

Date: 2026-12-03 UTC. Scope: prepare one qualitatively different live UI attempt for the integrated stockpile candidate. Product files are untouched. Chromium was not launched.

## Prepared attempt

`34-dom-click-live-runner.cjs` retains the real-game setup and the existing live assertions, then activates rendered game controls with `HTMLElement.click()` through `locator.evaluate()`. It records the observed click event and requires `isTrusted === false` for each activation. The flow covers the actual Spichlerz HUD control, stockpile checkbox, panel close control, HUD end-turn button, pause-menu button, pause-menu save/load controls, dialog confirmations, and save-slot row. It asserts visible panel/dialog/menu changes, checkbox OFF→ON, exactly one turn advance with end-turn progress cleared, persisted setting and turn after load, and zero `pageerror`.

The end-turn action is exclusively the rendered `button[data-act="end"]` DOM click. The runner contains no call to `window.__eraTestDebug.endTurn()` or other end-turn debug hook. It uses debug reads only for setup/read-only game state, as the preceding runner did. No Playwright pointer `.click()`/`.check()` action is used for these product activations. The run's evidence is explicitly limited to programmatic DOM activation; it cannot qualify trusted pointer input.

## Status and gates

- Existing evaluator report 33 identifies the prior two pointer-action timeouts and says an additional run requires explicit project-owner/governing-procedure authorization. The task instruction also says not to run Chromium without a signal because slot #241 is occupied.
- Therefore this is a prepared runner only. No browser, build, or product interaction was run. Live outcome remains **BLOCKED / NOT QUALIFIED** pending the signal; no PASS is claimed.
- Static syntax validation: `node --check 34-dom-click-live-runner.cjs` PASS; `git diff --check` PASS for tracked changes. Browser/build behavior remains untested by design.
- Source guard embedded in runner: `gra` must match product SHA `2063cf0ae1e87626c52077f11bb9206df8cdee61`; build defaults to `/dev/shm/ration-integration-output`.
- Expected run outputs, if authorized later: `34-dom-click-live-result.json`, `34-dom-click-live-after-load.png`, and `34-dom-click-live.log` in this run directory.

No product files, generated build files, test suites, or remote refs were changed by this preparation.
