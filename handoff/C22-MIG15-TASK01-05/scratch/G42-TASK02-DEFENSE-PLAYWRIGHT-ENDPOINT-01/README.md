# G42 TASK02 defense: owned Playwright Browser handoff

Key: `C22/MIG15/TASK02/G42/DEFENSE/PLAYWRIGHT-ENDPOINT/01`

This isolated defense fixes the host blocker recorded in `scratch/host-8806-a.json` by passing the Playwright `Browser` returned from this launcher's own `chromium.launch()` directly to `entry.hostRun(env, browser)`. Neither module asks that object for a debugging endpoint or connects to an existing/shared browser. The entry validates the owned Browser shape by requiring its real `contexts()` method and then drives the same public UI path to the first unavailable control. The no-send boundary remains in place.

## Offline checks

`node scratch/G42-TASK02-DEFENSE-PLAYWRIGHT-ENDPOINT-01/launcher.cjs --offline-check`

Syntax checks pass. The offline check uses a strict Browser-shaped double with a `contexts()` method and no endpoint method. Its first page has no matching public start control, so the entry reports `main-menu-start` as the first missing selector and stops there. This exercises the handoff contract and diagnostic ordering only; it is not a real product UI observation. Negative cases cover invalid owned Browser, missing lock marker/disposable ID, externally supplied CDP endpoint, and absent/duplicate/invisible/disabled selectors. No socket or Chrome is launched.

## Host command

Run only within the authorized host's existing flock wrapper with an isolated disposable copy. The wrapper must set `C22_HOST_FLOCK_HELD=1` after acquiring the lock, set `C22_DISPOSABLE_COPY_ID`, and provide an absolute `C22_PLAYWRIGHT_MODULE`. Optional `C22_BUILD_DIR` defaults to the pinned frozen build. No CDP endpoint is accepted or required.

`node scratch/G42-TASK02-DEFENSE-PLAYWRIGHT-ENDPOINT-01/launcher.cjs --host-run`

Host run launches its own sandboxed, muted Chrome with GPU enabled, opens the pinned build on dynamic loopback, and gives that Browser object directly to the entry. It reports `firstUnavailableControl` and stops before the offer send/commit action. No Chrome/WSL/host run was performed in this defense turn; the real host UI result remains `UNKNOWN`.

Frozen input pins are the same four assets from `host-task14-cfbe3ae0-02`; offline verification confirms their byte counts and SHA-256 values in `offline-check.json`.
