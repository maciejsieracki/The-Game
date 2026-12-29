# C22/MIG15/TASK02/G30/EVAL/HOST-DOM-INTEGRATION/01 — BLOCK

- Result UTC: 2026-12-28 20:20:11 UTC.
- Session/turn/SQLite seq: unavailable in this evaluator workspace; no browser/product state was accessed.
- Evaluated `scratch/G30-TASK02-OP-HOST-DOM-INTEGRATION/integration.cjs`: 8,763 bytes, SHA-256 `a58e5247ee76049c152b63680e33b78dfba133abcc2d36c4ea4c29597f266c3e` (matches assignment).

## Assessment

The integration pins and requires the original `scratch/G30-TASK02-OP-PROBE-DEFENSE-05/probe.cjs` at 33,249 bytes/SHA-256 `1f8adfb4e16d0f98272fb1bb18ed46ac6239e2d1b393cf088e3acb3a06004df6`, then calls its exported `readHostPublicSnapshot` against a real Playwright page created with fixture HTML. The original source itself has an exact city-name selection guard: it finds visible dialogs whose `#cname` matches the requested city and blocks unless there is exactly one. It also checks button/owner visibility, opacity/aria-hidden ancestors, and real center hit-testing before clicking the public Miasto button.

The five host fixture cases use real browser CSS layout and actual `document.elementFromPoint`, not DOM stubs/mocks: ordinary public tab click, center-covering overlay, zero-opacity button, zero-opacity ancestor, and aria-hidden ancestor. Rejections assert no click and unchanged selection. The fixture is isolated in a new `about:blank` page, not the product tab.

The integration does **not** include a wrong expected-city case. Every call passes `Test City`; thus wrong-target rejection is present in the pinned original callback but not exercised by this integration fixture. It also does not test wrong owner/balance payload, hidden owner after a nominal click, or a stale/incorrect tab state. The “invalid state” layout cases do cover interaction/visibility invalidity, but not those other state checks. Layout coverage is useful but narrow: no nested-scroll, overflow-clipping, transformed, or partial-visibility cases. These omissions matter when describing what the integration verified.

CDP cleanup closes the newly created fixture page and calls `browser._connection.close()` rather than `browser.close()`. I checked the local exact Playwright Core 1.56.1 implementation: this internal `Connection.close(cause)` closes the client-side connection state; the attached Browser has `_shouldCloseConnectionOnClose=false`, so public `browser.close()` would issue a remote Browser.close channel call. The private local close should not close Chrome/other CDP sessions by source semantics. This is still a private API and no live multi-session CDP test was performed. An error after `browser` assignment reaches `finally`; a `connectOverCDP` rejection before return has no `browser` handle and is not explicitly simulated.

## Offline verification

- `node --check .../integration.cjs` — PASS.
- `node .../integration.cjs --contract-check` — PASS; confirms original input hash and Playwright 1.56.1 package version/manifest SHA. It does not execute fixture cases.
- Host DOM command — NOT RUN / BLOCK by scope. No Chrome, WSL, Codex, product, or replay was used. Therefore none of the five real-layout cases are PASS evidence yet.

## Exact host command and pins

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
node scratch/G30-TASK02-OP-HOST-DOM-INTEGRATION/integration.cjs --host-run
```

- Original reader: 33,249 bytes, `1f8adfb4e16d0f98272fb1bb18ed46ac6239e2d1b393cf088e3acb3a06004df6`.
- Playwright Core package.json: 1,454 bytes, `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`, version `1.56.1`.

Verdict: BLOCK for real-browser integration/runtime. Static pinning and exact-reader use PASS; the host layout fixtures are unwitnessed, and wrong-city/owner-value negatives are not part of this fixture suite.
