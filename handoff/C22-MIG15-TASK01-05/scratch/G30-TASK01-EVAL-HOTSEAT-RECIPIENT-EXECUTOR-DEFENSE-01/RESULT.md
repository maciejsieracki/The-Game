# C22/MIG15/TASK01/G30/EVAL/HOTSEAT-RECIPIENT-EXECUTOR/DEFENSE-01 — BLOCK

- Result UTC: 2026-12-28 19:55:14 UTC.
- Session/turn/SQLite seq: unavailable in this subagent workspace; the assignment did not provide seq. No replay or host attach was attempted.
- Input `scratch/G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-DEFENSE-01/adapter.cjs`: 18,889 bytes, SHA-256 `8c7317372f3f5307524bc47851f428c3e90b29a1ca2c4ac6f7a53c9a3c719ba2` (matches assignment).

## Assessment

The adapter improves the previous guard. It requires exactly one DOM node before visibility for the initial handoff/inbox overlays, action buttons, handoff headings, inbox box, and matching inbox headings. Since count precedes visibility, hidden duplicates block. It rechecks the inbox button for uniqueness/enabled/visible state immediately before clicking. Heading collection includes hidden h3 nodes, and `uniqueVisibleHeading` rejects duplicate or hidden matching headings. The sequence verifies the visible handoff recipient before Continue and requires the handoff overlay gone before inbox access.

The CDP client does not call `browser.close()`. It synchronously saves the observation, awaits writing the stdout summary, then exits the Node process to sever the client side; this avoids the prior shared-browser close call. No host behavior was exercised.

The served-build path first checks local build files, then uses the attached tab's browser context request client to GET all four files relative to the current loopback URL and compare response body length/SHA to the pins before the end-turn click. The offline unit test only tests `compareServedBuild` against synthetic records (complete/missing/mismatch); it does not exercise `servedBuildFromPage`, HTTP behavior, redirects, or bytes loaded into the already-rendered document. Freshly fetched same-origin bytes are good evidence of what the loopback origin serves at check time, but do not by themselves prove the document had previously loaded those same bytes if server contents change between page load and fetch.

The tab selection is weaker than the documentation suggests: `C22_GAME_URL` is validated only as a loopback URL prefix, and `pages.find(candidate.url().startsWith(urlPrefix))` picks the first matching page instead of requiring a unique exact URL. `C22_DISPOSABLE_COPY_ID` is required and recorded but never verified against the page. A duplicate tab or a mistaken/overbroad prefix can select an unintended tab. These checks should be tightened before treating the exact disposable page as authenticated.

Predecessor seq7769 is recorded as `BLOCK_NO_RUNTIME` and `integrated:false`, consistent with its BLOCK result. The defense does not ingest a real predecessor observation and claims no integration/product PASS.

## Offline verification

- `node --check .../adapter.cjs` — PASS.
- `node --check .../adapter.test.cjs` — PASS.
- `node --test .../adapter.test.cjs` — PASS, 11/11. Tests cover no seat change, missing handoff, wrong recipient, inbox gate failures, hidden/duplicate overlays/headings, comparison of synthetic served byte records, and absence of `browser.close()`.
- `node .../adapter.cjs --contract-check` — PASS. Verifies local four build pins and expected source tokens; reports `servedBuildVerified:false`. No Chrome launch/attach.
- Runtime/replay — BLOCK / NOT RUN, as assigned. No Chrome, WSL, Codex subprocess, product turn, or UNKNOWN replay was used.

## Pinned inputs

Contract check verified local build files:

- `index.html`: 21,656,369 bytes, `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`
- `audio-pack-1.js`: 39,803,262 bytes, `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`
- `audio-pack-2.js`: 39,999,512 bytes, `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`
- `audio-pack-3.js`: 11,556,324 bytes, `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`
- Package manifest pins `playwright-core` 1.56.1.

Verdict: the requested ambiguity and browser-close defenses are implemented and covered by 11 offline tests. Served-byte verification code exists but only its comparison helper was tested offline. Exact tab/copy authentication and runtime integration remain BLOCK; no replay was attempted.
