# C22/MIG15/TASK04/G30/EVAL/PARTIAL-PURCHASE-UI-SETUP/DEFENSE-01

- Evaluation UTC: 2026-12-28 19:21:41 UTC.
- Input: `scratch/G30-TASK04-OP-UI-SETUP-DEFENSE-01/runner.cjs`, assigned SQLite seq7770. This is a separate evaluation of seq7770; no earlier EVAL label or result is being reused.
- Verdict: `BLOCK` for live setup. Offline pin/code/negative checks pass; public metadata parsing matches source, with one runtime version-verification gap.
- Session/turn IDs: `UNKNOWN` — no host browser or product session was opened.

## Independent checks

- `node --check runner.cjs`: PASS.
- `node runner.cjs --contract-check`: PASS (`OFFLINE_CONTRACT_OK`). It covers pin declarations, no private recruitment hook, no navigation token, missing-vs-hidden panel cases, 12/42 cap arithmetic, public city-count parsing, and declared Playwright version.
- Build pins: I independently hashed local `scratch/host-task14-cfbe3ae0-02` files; all four match the runner's required sizes and SHA-256 (listed below). The runner's host path calls `verifyBuild(G30_FROZEN_BUILD)` before CDP attach and requires the only current page to be the exact pinned file URL. The offline contract itself validates pin declarations, not the contents of a supplied `G30_FROZEN_BUILD` directory.
- Playwright pin: `package.json` declares `playwright-core` 1.56.1, and the offline contract checks that declaration. Host code does not inspect the installed module's actual `package.json` version after `require`, so the runtime dependency version is not independently enforced.
- Real public `.erp-meta`: in `empireRecruitPanel.ts`, orderable rows render `.erp-meta` as unit cost followed by literal `miasta: ${r.capableCities}/${r.totalCities}`. The `readPublicCityCount()` regex matches this public text. Blocked rows render a reason instead, so they are excluded from `publicRows`; all parseable rows must agree on one `totalCities`. This is source-level confirmation, not a rendered DOM capture.
- City totals and candidate feasibility: the new copy gets the total from visible row metadata, requires one agreed total equal to 12 or 42, then chooses a visible row with `capableCities === totalCities === expectedCities`. It no longer relies on `window.__empireRecruitTestDebug` for city IDs or row properties. The panel and city counts remain unobserved in a live product session.
- Missing vs hidden panel: `panelGuard()` distinguishes count 0 (`BLOCK_PANEL_MISSING`) from count 1 but not visible (`BLOCK_PANEL_HIDDEN`); the explicit negative modes only return `EXPECTED_BLOCK` for the intended condition. The offline check confirms an absent panel does not pass the hidden-panel negative. Duplicated panel matches also block.
- Basket and UI integration: quantity is read/set through rendered `data-erp` controls and the visible basket text. The runner requires cap 11/12 or 41/42 and verifies the purchase button is visible, but never clicks it. Synthetic contract math exercises gold-limited caps; it does not demonstrate a real manpower/stock-limited basket or real 12/42-city game fixture.
- Remaining exactness risk: the host selection checks `qty.count()`, `inc.count()`, and `dec.count()` but does not check the `row` selector itself matches exactly one card. Duplicate `data-unit` rows are likely caught by multiple child control counts, but that is indirect. The active city count is derived from the same rendered metadata across rows, so this is UI-reported count, not independent city-ID enumeration.
- Runtime: BLOCK / NOT RUN. No Chrome, WSL, product, or host session was accessed; no UI draft or game state was created.

## Artifact SHA-256

| Evaluated artifact | Bytes | SHA-256 |
|---|---:|---|
| `runner.cjs` | 14378 | `13EA19E3F5973609E515EB24743FB82D09524F91CFE4C65C33FD5075EB1AF9CC` |
| `package.json` | 229 | `4C4F98E0B0D9F4FF6073EEA2FA4BD3D16279D5E6B1DB47B542D4938185C89E97` |
| `README.md` | 2071 | `C986148730939736D73DC6364C8ED07ABC4877C95364A5C26D98D7D00F72BA22` |
| `RESULT.md` (current input bytes) | 1603 | `5615050434CF3FCEBF3E4EB5A0587E1113E6FB31C843BFC4AA9B19E73611C4F1` |
| `TEST-RESULT.txt` | 453 | `0CA1A2B2D5FEF07E0897435AB1CEBF847293789FF1B146DA7658533F2DE6E705` |

## Frozen build pins verified locally

| File | Bytes | SHA-256 |
|---|---:|---|
| `index.html` | 21656369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `audio-pack-1.js` | 39803262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` |
| `audio-pack-2.js` | 39999512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` |
| `audio-pack-3.js` | 11556324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` |

The assigned seq7770 is SQLite metadata, not a file byte count. The checked runner directory carries no SQLite sequence field; the sequence label is taken from the assignment.

## Keyed result

`C22/MIG15/TASK04/G30/EVAL/PARTIAL-PURCHASE-UI-SETUP/DEFENSE-01 RESULT/BLOCK 2026-12-28 19:21:41 UTC; session=UNKNOWN; turn=UNKNOWN; artifacts and SHA-256 listed above; tests: syntax PASS, offline contract PASS; local frozen build pins independently match, public .erp-meta source matches parser, missing/hidden panel guards distinct, 12/42 caps synthetic only; actual installed Playwright version unchecked, runtime BLOCK; limits: no Chrome/WSL/product session or state creation; seq7770 is assignment metadata.`
