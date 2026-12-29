# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-05 — BLOCK

- Result UTC: 2026-12-28 19:59:39 UTC.
- Prior OP input seq 7829 and EVAL seq 7875 are supplied in the task context. This execution's SQLite seq, session ID, and turn ID are UNKNOWN in this subagent workspace.
- Visibility predicate: extends the city-title gate to intersect the title rectangle with the viewport and each ancestor whose overflow clips, scrolls, or auto-clips. It also checks `display`, `visibility`, `aria-hidden`, and computed opacity on the element and each ancestor. Partial visible area passes; complete clipping blocks before queue/leader reads.
- Host browser test delivered: `--visibility-host-test` attaches to existing host Chrome with pinned `playwright-core` 1.56.1, then evaluates the exact serialized callback on actual browser DOM/layout fixtures. It covers plain visibility, fully hidden parent, off-viewport, opacity-zero parent, full overflow clipping, partial overflow clipping, nested-scroll partial visibility, nested scrolling into view, and nested-scroll full clipping. It checks query order so rejected city nodes never trigger queue/leader reads.
- Test status: syntax PASS; VM callback regression PASS with 17 negative controls; contract/build pins PASS. Host browser DOM test was attempted and BLOCKed before any browser connection because approved host lock/CDP endpoint and fixtures were absent. The actual browser fixtures therefore have not executed. Latest attempt record: `runs/20261228T195928199Z-80e32a43/visibility-dom-result.json`.
- Exact pinned-build city-title visibility: BLOCK / NOT OBSERVED. No actual pinned-build DOM was opened. The host runner remains executable and will require the real visible `span#cname` before its queue/leader read.
- No product, Chrome, WSL, Codex subprocess, or delegation was used.

## Commands

- `node --check scratch/G30-TASK05-OP-PROBE-DEFENSE-05/probe.cjs` — PASS.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-05/probe.cjs --callback-test` — PASS, 17 synthetic callback negatives.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-05/probe.cjs --contract-check` — PASS, four build pins plus public queue/leader/city-list tokens.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-05/probe.cjs --visibility-host-test` — BLOCKed at missing approved-host-lock prerequisite; browser fixture suite did not run.
- Product DOM command `node scratch\G30-TASK05-OP-PROBE-DEFENSE-05\probe.cjs --host-run` — NOT RUN; product/Chrome execution excluded by task scope.

## Frozen build pins

- `index.html`: 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- `audio-pack-1.js`: 39,803,262 bytes, SHA-256 `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`.
- `audio-pack-2.js`: 39,999,512 bytes, SHA-256 `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`.
- `audio-pack-3.js`: 11,556,324 bytes, SHA-256 `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`.
