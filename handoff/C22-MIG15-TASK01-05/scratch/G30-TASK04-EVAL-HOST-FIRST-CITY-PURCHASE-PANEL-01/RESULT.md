# C22/MIG15/TASK04/G30/EVAL/HOST-FIRST-CITY-PURCHASE-PANEL/01 — BLOCK

- Result UTC: 2026-12-28 19:52:05 UTC.
- Session/turn/SQLite seq: unavailable in this subagent workspace; assignment identifies input seq7872.
- Evaluated `scratch/G30-TASK04-OP-HOST-FIRST-CITY-PURCHASE-PANEL/runner.cjs`: 12,504 bytes, SHA-256 `152b972de36953688a83c6d2769e2b893911723e8dace4c823ecc06093640e7e` (matches assignment).

## Assessment

This adapter uses a clearly separated no-purchase path: on an already-open city view it checks one visible `.civ-v-w3-city-name` against the supplied expected name, then one visible and center-hit-tested `button[data-city-exit]`, clicks it, waits for the city view title to disappear, checks/clicks the visible and center-hit-tested Army HUD control, and verifies the public recruitment panel plus visible unit-card `.erp-meta` totals. It contains no purchase/quantity click. It writes a handoff artifact only after those checks pass and points to a separate subsequent runner; it does not execute that runner. It does not duplicate or inspect the later active map-entry task.

Name normalization is NFC, whitespace collapse, and Polish locale lowercase. Missing/wrong city name blocks. Exit and Army controls require exactly one locator match, visibility, and center-point `elementFromPoint` hit testing. Panel root is also unique and visible; every visible unit card is required to have one visible parseable `.erp-meta`, and each parsed total must equal supplied 12 or 42. A card list with zero cards or no visible metadata blocks.

Obscuration check limitation: `topHitIsTarget` tests only the center point. A control partly covered away from its center can pass, and the synthetic negative tests exercise the boolean helper, not actual layered DOM hit testing. Playwright `isVisible()` on the panel/cards/meta does not itself establish that all pixels are unobscured or in the viewport. No tests cover duplicate labels, partial occlusion, malformed/ambiguous metadata, or real panel layout. The adapter's runtime gates are stronger than the offline contract evidence.

Pinned tab/build linkage is reasonably explicit in the host path: it verifies all four local build files, requires the existing tab URL to be the exact `file://.../index.html` in that build directory, and only then reads UI. I independently checked the four local byte counts and SHA-256 values below; the OP `--contract-check` does not itself call `verifyBuild`, it checks only that four pin declarations exist and are shaped like hashes. Thus the result's “contract pins verified offline” description overstates what that command does, although direct read-only file verification succeeds.

The host adapter calls `browser.close()` after `connectOverCDP` and comments that this is “disconnect only; leave host Chrome running.” That comment is not a guard or verification. Closing a CDP-connected browser may affect the shared host browser; do not treat it as proven safe from this offline evaluation. No host session was run here.

Current source contains matching public UI structures: city view title span, city-exit button, and recruitment card `.erp-meta` markup. Host runtime would use the exact locally pinned file URL rather than infer runtime behavior from source. This source inspection is not runtime evidence.

## Offline checks and limits

- `node --check .../runner.cjs` — PASS.
- `node .../runner.cjs --contract-check` — PASS; no CDP attach (`attachAttempts=0`). Synthetic helper checks reject wrong city, obscured-control boolean, and wrong 12/42 metadata. Dependency Playwright 1.56.1 package metadata hash verifies.
- Host runtime — BLOCK / NOT RUN. No Chrome/WSL/product/replay, and no authenticated first-city label or 12/42 capture. No gameplay or purchase state is claimed.

## Exact pins independently verified

- `index.html`: 21,656,369 bytes, `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`
- `audio-pack-1.js`: 39,803,262 bytes, `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`
- `audio-pack-2.js`: 39,999,512 bytes, `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`
- `audio-pack-3.js`: 11,556,324 bytes, `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`
- Host Playwright package JSON: 1,454 bytes, SHA-256 `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`.

Verdict: offline path and no-purchase separation PASS; host/runtime result BLOCK. Required city, no-obscuration, `.erp-meta` behavior and exact served build remain unobserved, and attached-browser shutdown behavior needs clarification before host use.
