# C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/01

## Scope

`probe.cjs` contains a Playwright adapter that attaches only to an already-running approved host Chrome. It does not launch a browser, inject state, or inspect `window` game objects. Public balance text uses `.civ-hud-chip[data-act="skarbiec"] .civ-hud-chip-val`, verified in `gra/src/ui/hud.ts` and `ui/hudChip6c.ts`. The city panel displays its public owner badge as `#cs-miasto .mbadge`, verified in `ui/cityPanel.ts`.

The adapter requires host-provided exact selectors for the disposable cession offer, visible accept control, UI readback control, and separate insufficient-balance offer. This checkout does not establish those fixture selectors or that a tested cession is loaded. It will BLOCK without them. The diagnostic `scratch/G30-host-observer-check.json` records that the approved Chrome was on build `6d5853d1...`, with the production observer undefined at startup. No private observer is used here.

## Checks

- `node scratch/G30-TASK02-OP-PUBLIC-PROBE/probe.cjs --contract-check` — PASS (`OFFLINE_CONTRACT_OK`); verifies four build-file byte lengths and SHA-256 pins, plus source-only reconstruction of a closure-free callback and rejection of a callback that needs an outer closure.
- Runtime test for visible pre/post acceptance and post-readback balance/owner values — BLOCK / NOT RUN. No `C22_CDP_ENDPOINT`, host fixture selectors, or disposable game fixture were supplied to this task. No game action was performed.
- Runtime insufficient-balance refusal — BLOCK / NOT RUN. The public UI control and visible reason can be checked by the adapter, but the necessary no-balance fixture is unavailable. The adapter will not fabricate it or click an enabled control.

The adapter records public text values only. It cannot prove a production transaction ledger ID or establish atomic settlement from DOM text alone. Its result is therefore not a substitute for transaction-event evidence or an independent EVAL.

## Invocation on the approved host

Keep the shared host flock held, set `C22_HOST_FLOCK_HELD=1`, `C22_CDP_ENDPOINT`, and exact `C22_OFFER_SELECTOR`, `C22_ACCEPT_SELECTOR`, `C22_READBACK_SELECTOR`, and `C22_NO_BALANCE_OFFER_SELECTOR` values derived from the approved fixture. Optionally set `C22_CITY_PANEL_SELECTOR` (default `#cs-miasto`) and `C22_BUILD_DIR`. Then run `node probe.cjs --host-run`. This script deliberately does not choose or invent fixture controls.
