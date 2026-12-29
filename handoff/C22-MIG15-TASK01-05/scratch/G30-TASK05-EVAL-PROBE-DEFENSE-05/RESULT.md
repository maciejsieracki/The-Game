# C22/MIG15/TASK05/G30/EVAL/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-05 — BLOCK

- Result UTC: 2026-12-28 20:07:43 UTC.
- Session/turn/SQLite seq: unavailable in this subagent workspace. No Chrome/CDP attach or replay was performed.
- Input probe `scratch/G30-TASK05-OP-PROBE-DEFENSE-05/probe.cjs`: 31,898 bytes, SHA-256 `eec348363705ddd773b2277dd44c81ef53cd053ed8ed1aa86c6c5acb191915c6` (matches assignment).
- OP result report `scratch/G30-TASK05-OP-PROBE-DEFENSE-05/RESULT.md`: SHA-256 `ee8083b3e85ffce6d0cf38e2766a320606cc167d6e70f3af9f1ab0713f12417a` (matches assignment).

## Clipping and callback review

The production callback checks the title rectangle against viewport, then walks parent elements and intersects with each parent’s client-box rectangle when computed overflow is `hidden`, `clip`, `scroll`, or `auto`. Because child `getBoundingClientRect()` positions account for scroll offsets, this covers nested overflow/scroll clipping for axis-aligned rectangular overflow clips. Partial intersection passes; zero-area intersection blocks. It also checks `display`, `visibility`, opacity and `aria-hidden` through ancestors.

The host DOM fixture suite calls `page.evaluate(readPublicCityPanel, 'City A')` with the exact same function object used by `--host-run`; Playwright serializes that callback itself. It is not a separate reimplementation. Test fixture setup uses actual browser layout and tests full/partial overflow, nested scroll positions, hidden parent, offscreen title, and zero-opacity parent. Query-log assertions check that blocked title cases stop before queue/leader selectors. The fixture suite has not executed in browser: existing `runs/20261228T195928199Z-80e32a43/visibility-dom-result.json` records BLOCK at the missing shared-lock check, with empty buildFiles/cases. That is prereq failure, not a fixture pass.

Remaining geometry limits: the predicate approximates visible content by intersecting axis-aligned rectangles. It does not account for `clip-path`, masks, rounded clip edges, paint containment, or arbitrary nonrectangular/transformed clipping. It also does not test whether an unrelated overlay covers the title. No runtime conclusion follows from VM tests or the blocked browser attempt.

## CDP safety and commands

This copy is **not safe to run against shared host Chrome yet**. Both `visibilityHostTest()` and `hostRun()` call `await browser.close()` in `finally` after `connectOverCDP`. The visibility fixture additionally creates/closes its page, but `browser.close()` can still close the attached browser, not just disconnect the local Node client. The README’s host command would attach to approved Chrome; do not invoke it until the close path is replaced with a non-closing disconnect strategy.

Commands documented by the OP:

```powershell
node scratch\G30-TASK05-OP-PROBE-DEFENSE-05\probe.cjs --visibility-host-test
node scratch\G30-TASK05-OP-PROBE-DEFENSE-05\probe.cjs --host-run
```

`--visibility-host-test` requires `CFBE_HOST_FLOCK_HELD=1`, `CFBE_CDP_ENDPOINT`, pinned Playwright Core 1.56.1, and verifies all four local build pins before connection. `--host-run` additionally requires the real A/B city, leader, and queue fixture variables listed in the OP README. Neither command was run in this evaluation. The first command is intended for isolated fixture DOM; the second reads the pinned product UI. Both currently have the `browser.close()` issue.

## Offline verification

- `node --check .../probe.cjs` — PASS.
- `node .../probe.cjs --callback-test` — PASS, 17 synthetic callback negatives; exact serialized function has zero closure dependencies and rejects before queue/leader queries.
- `node .../probe.cjs --contract-check` — PASS for four local build pins and generic DOM tokens. It does not prove title presence or live layout.
- `--visibility-host-test` existing attempt — BLOCK before CDP because `CFBE_HOST_FLOCK_HELD` was absent; zero DOM fixtures executed.
- Runtime — BLOCK / NOT RUN. No Chrome, WSL, Codex, product state or UNKNOWN replay.

## Frozen build pins verified by contract check

- `index.html`: 21,656,369 bytes, `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`
- `audio-pack-1.js`: 39,803,262 bytes, `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`
- `audio-pack-2.js`: 39,999,512 bytes, `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`
- `audio-pack-3.js`: 11,556,324 bytes, `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`

Verdict: callback clipping logic and synthetic regressions PASS; actual browser DOM fixture and pinned-build runtime remain BLOCK. The served host command should not be run until CDP teardown is safe.
