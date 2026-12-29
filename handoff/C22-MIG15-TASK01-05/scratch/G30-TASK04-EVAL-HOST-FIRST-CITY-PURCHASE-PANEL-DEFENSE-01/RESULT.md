# C22/MIG15/TASK04/G30/EVAL/HOST-FIRST-CITY-PURCHASE-PANEL/DEFENSE-01 — BLOCK

- Result UTC: 2026-12-28 20:02:58 UTC.
- Session/turn/SQLite seq: unavailable in this subagent workspace; no session was attached and no replay was attempted.
- Input `scratch/G30-TASK04-OP-HOST-FIRST-CITY-PURCHASE-PANEL-DEFENSE-01/runner.cjs`: 15,656 bytes, SHA-256 `17741e8bf4da5ea7ef72061bc8d24f167f445bfcf30329b30013d1fb16e6a7b2` (matches assignment).

## Assessment

`verifyBuild()` is now actually called by `--contract-check` and at the start of the host path before CDP attach or UI actions. It checks existence, byte count and SHA-256 for all four files. The offline contract run succeeded against the actual frozen directory. The wrong-hash negative constructs a deliberately wrong index hash and checks that the same comparator rejects it. This negative is a comparator-level offline check, not a simulated full host run; however the host code orders `verifyBuild` before `connectOverCDP`, and before either button click, so a thrown hash mismatch exits through the BLOCK path with no click attempt.

The shared CDP browser is not sent a `Browser.close` call. The `finally` block is empty by design, and the adapter writes the result then exits its local Node process. This avoids the previous shared-browser close concern.

The host-only real DOM obstruction probe calls `topHitIsTarget` before and after injecting a temporary transparent pointer-active overlay at the actual control center. It checks that `elementFromPoint` sees that overlay and that the 3×3 hit test rejects the control, removes the overlay in a `finally`, and verifies the control is topmost again before proceeding. The host runner invokes this before both the city exit click and Army HUD click. This is a genuine browser-DOM test path if run on host; no browser was attached here, so there is no real DOM result. Offline contract only asserts those calls exist and checks a synthetic boolean obstruction guard.

The action sequence still avoids any purchase button. It verifies the provided city name, exits to map, opens Army, checks public `.erp-meta` total-city values, and writes a handoff for a separate runner. Host conditions are: shared lock, existing approved CDP endpoint, exact visible city name and city count 12 or 42, pinned build directory, Playwright Core 1.56.1 package pin, one context and one page, and the page URL matching the exact local pinned `index.html`. The expected city and count are operator-supplied values, not independently authenticated by this tool.

## Offline verification

- `node --check .../runner.cjs` — PASS.
- `node .../runner.cjs --contract-check` — PASS. It calls real `verifyBuild` for the four local files; checks dependency pin; wrong-hash comparator rejects; wrong URL and city name negatives block; wrong 12/42 metadata gate blocks; `attachAttempts=0`.
- Host runtime and DOM overlay test — NOT RUN / BLOCK by assignment. No Chrome, WSL, Codex, product or UNKNOWN replay was used. The injected overlay has not been exercised against a real DOM here.

## Pins verified by contract check

- `index.html`: 21,656,369 bytes, `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`
- `audio-pack-1.js`: 39,803,262 bytes, `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`
- `audio-pack-2.js`: 39,999,512 bytes, `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`
- `audio-pack-3.js`: 11,556,324 bytes, `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`
- Playwright package metadata: 1,454 bytes, SHA-256 `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`.

Verdict: offline build gate and wrong-hash logic PASS, no-purchase and no-remote-close paths PASS by inspection. Full runtime remains BLOCK; the real overlay experiment and operator-supplied identity/count remain unobserved.
