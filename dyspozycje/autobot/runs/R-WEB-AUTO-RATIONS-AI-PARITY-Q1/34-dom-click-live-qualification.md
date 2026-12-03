# Operator — DOM-click live qualification attempt

Date: 2026-12-03 UTC. Product SHA under test: `2063cf0ae1e87626c52077f11bb9206df8cdee61`; report branch before this run: `67c48716056ca7abe052a1457772de5668cdf0ef`. No product files were changed and nothing was pushed.

## Run and outcome

The preflight found no live Chromium process (only pre-existing defunct children). The first runner start failed at `chromium.launch` before a browser was created: `/tmp` is on the full root overlay (`7.9G` total, `0` available), so Playwright could not create `/tmp/playwright-artifacts-*`. No game or UI action occurred in that start.

Following the coordinator's recovery instruction, the authorized run was started with `TMPDIR=/dev/shm/ration-integrated-browser-tmp`, using the existing build at `/dev/shm/ration-integration-output`. It reached `BROWSER_READY`, `PAGE_LOADED`, and `GAME_READY` (turn 1, 8 cities, first-city prompt cleared). The recorded product DOM activations were:

- HUD Spichlerz: click event observed, `isTrusted=false`; the panel became visible.
- “Korzystaj z zapasów” checkbox: click event observed on the actual `INPUT`, `isTrusted=false`; assertion passed for OFF→ON.
- Spichlerz close button: click event observed on the actual `BUTTON`, `isTrusted=false`.

The run then failed at the runner's wait for `.civ-emp-panel` to become `hidden`. No end-turn, pause menu, save, or load action ran. The failure is **not evidence of a product close defect**: source inspection shows that the panel remains mounted while closed and is moved off-screen by removing `.open` (`transform: translateX(100%)`; pointer input disabled). `locator.waitFor({ state: 'hidden' })` does not test that CSS state. The failed run did not capture the panel/backdrop classes after the click, so the actual close effect remains unverified. I corrected the runner to assert that `.open` is cleared on both panel and backdrop; I did not repeat the run after gameplay began, per the one-run instruction.

Full phase and failure trace: `34-dom-click-live.log`. A compact result record: `34-dom-click-live-result.json`. The runner did not emit its normal success JSON or screenshot because it exited before the final save/load checks. `pageerror`, turn advance, and save/load remain unqualified.

## Verification and limits

- Corrected runner syntax: `node --check 34-dom-click-live-runner.cjs` PASS.
- Integrated product source comparison against the evaluated SHA: PASS (`git diff --quiet 2063cf0a… HEAD -- gra`).
- The initial `/tmp` ENOSPC was resolved for the authorized run with the coordinator-approved `TMPDIR`; no further run was made.
- DOM activation is explicitly programmatic (`isTrusted=false`) and does not qualify physical pointer input. End-turn action, if a later authorized run reaches it, remains the real HUD `button[data-act="end"]`; the runner has no `__eraTestDebug.endTurn()` call.

Overall live qualification: **BLOCKED / NOT QUALIFIED**. The opening HUD and checkbox interactions were observed, but the run stopped on an invalid close-state assertion before testing end-turn or menu save/load. No claim is made for those flows.
