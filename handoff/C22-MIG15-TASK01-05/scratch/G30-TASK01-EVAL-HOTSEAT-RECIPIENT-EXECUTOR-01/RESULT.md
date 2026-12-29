# C22/MIG15/TASK01/G30/EVAL/HOTSEAT-RECIPIENT-EXECUTOR/01 — BLOCK

- Result UTC: 2026-12-28 19:38:42 UTC.
- Session/turn/SQLite seq: unavailable in this subagent workspace; assignment identifies input seq7824.
- Input `scratch/G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-01/adapter.cjs`: 13,964 bytes; SHA-256 `88f5138276c896aac6e9ae3aa25d8cab8a4460ce2df35a469d3737e226fee885` (matches assignment).

## Assessment

The adapter drives handoff through public UI only. It requires exactly one visible, enabled normal end-turn button and, after that click, reads the public `.hsh-from` and `.hsh-to` text. It checks that the visible source/target are distinct and match the configured previous/expected recipient before calling Continue. Inbox opening is gated on confirmed handoff, hidden handoff overlay, and exactly one visible enabled inbox toolbar button. Wrong/no-change recipient negatives are covered offline. After opening, the public inbox heading and its opposite-seat label are checked against the previous seat.

Several ambiguity cases are not gated. The handoff overlay is selected using `.first()` without requiring exactly one visible overlay; the inbox overlay and box also use `.first()`, and heading selection takes the first matching text without requiring exactly one. This can make a duplicated or stale matching control/overlay pass through selection. The end-turn and Continue selectors do enforce unique visible controls; the inbox button is checked for one visible instance immediately before opening, but the click callback re-queries and clicks without rechecking the count. Tests do not exercise duplicate controls, hidden/ambiguous headings, or these race cases.

The local four-file build pins verify. The required `C22_GAME_URL` is restricted to loopback but selected tab matching is `startsWith(urlPrefix)`, and the adapter does not prove that the matched tab serves the exact locally pinned bytes. Thus the local pins and configured URL alone do not authenticate the loaded tab's build.

A material host-side concern: `finally` calls `browser.close()` after `connectOverCDP` to the already-running shared Chrome. The code does not close just the selected page/context. It may close the connected browser itself, which conflicts with the instruction to attach to existing shared host Chrome and could interrupt unrelated tabs. This was not exercised offline and should be resolved before host use.

Integration with seq7769 is only a static predecessor reference (`seq`, task key, prior result SHA) and report linkage. The predecessor RESULT is itself BLOCK/NOT RUN and has no runtime observation. This adapter does not require or ingest a predecessor observation artifact; it proposes a new end-turn and inbox run, but cannot turn seq7769 into evidence. No actual recipient/inbox integration observation exists here.

## Offline checks

- `node --check adapter.cjs` — PASS.
- `node --check adapter.test.cjs` — PASS.
- `node --test adapter.test.cjs` — PASS, 5/5. Covers a synthetic successful handoff parse, no seat change, missing handoff, wrong recipient, and logical inbox gate conditions.
- `node adapter.cjs --contract-check` — PASS. Verifies package Playwright pin, four local build pins, and presence of public UI selector strings in adapter source. It does not open Chrome, authenticate the served tab, or test real DOM/control ambiguity.
- Host runtime — NOT RUN / BLOCK. No Chrome, WSL, product, or live disposable copy was used. No live turn or inbox state is claimed.

## Pins and predecessor

Build files verified by contract check:

- `index.html`: 21,656,369 bytes, `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`
- `audio-pack-1.js`: 39,803,262 bytes, `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`
- `audio-pack-2.js`: 39,999,512 bytes, `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`
- `audio-pack-3.js`: 11,556,324 bytes, `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`
- Static predecessor seq7769 result SHA matches the adapter constant: `b9a2478db09b4edc05f6ab7b14a52df8e9b98f04f7482dc243f2d21969775c64`; predecessor status is BLOCK/NOT RUN.

Verdict: BLOCK for host use/runtime. The offline handoff recipient gate is sound for exercised cases, but real UI ambiguity, exact served-build linkage, safe handling of attached Chrome, and runtime integration remain unproven.
