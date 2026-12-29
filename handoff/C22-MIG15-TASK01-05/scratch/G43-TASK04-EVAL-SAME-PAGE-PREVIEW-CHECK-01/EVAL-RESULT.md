# C22/MIG15/TASK04/G43/EVAL/SAME-PAGE-PREVIEW-CHECK/01

**Result: PASS_OFFLINE_PACKAGE_ONLY / LIVE PREVIEW ABSENT.** The wrapper enforces its non-authorizing same-page preview contract under the offline fake-page checks below. No Chrome, host, actual browser page, click, input, approval, or commit was used. No OP file was edited. This EVAL does not qualify a live preview or establish map state.

## Recomputed OP package pins

All seven OP pins match the bytes in `scratch/G43-TASK04-OP-SAME-PAGE-PREVIEW-01`:

- `same-page-preview.cjs`: 11,669 bytes, `e9862219ec0989b9b9556d3a7160c357fd0f88a2a32b8caddb2b56f5fab0d13a`
- `same-page-preview.test.cjs`: 6,027 bytes, `4bb290571747f62433c4f914dc3c7f7a991d556c2f5e8d5b15098dbf0a04f357`
- `README.md`: 2,455 bytes, `3860b36db9b4588d9f44f0ad908cac423d2108ca32d4bf8f1e9c0c36dd57314d`
- `RESULT.json`: 1,671 bytes, `f5f731f02c2da94af7d16eb115d97678441c0f3f27eeac9da2a9eb022499b148`
- `host-9691-a-result.json`: 27,709 bytes, `31ce83811de4d2a4d166aeb8e62ebb16c014ec4bd1f1193f8d2141ab72744e5b`
- `same-page-city-host.cjs`: 27,730 bytes, `73858dfc3e5e57de843bd1bf05f13fce65e0172f3f86ce23ca1fe25dcecc6f2c`
- `render-readiness.cjs`: 21,247 bytes, `22fcdaae2f34f36c2d1b5aafd840621dbd31f3cde8cd96bf389c4311d0e7929f`

## Checks

- `node --check same-page-preview.cjs` — PASS.
- `node --check same-page-preview.test.cjs` and the supplied test — PASS (`ok: true`, six cases).
- `node --check independent-same-page-preview-eval.test.cjs` and the independent test — PASS (`PASS_INDEPENDENT_SAME_PAGE_PREVIEW_EVAL`).
- The independent positive path verified two byte-identical full-page compositor samples, three stable turn/state observations, unchanged canvas signature, and equality of first sample SHA-256, second sample SHA-256, and saved preview SHA-256.
- Negative paths verified page object substitution, turn substitution, URL substitution, visible/modal and loading-text overlays, differing screenshot bytes, and replay with the same attempt ID. Each blocked before any action input; the repeated ID produced no additional screenshot.
- The fake page exposes no mouse or keyboard API. Reports remain at `clickCount: 0`, `approvalPath: false`, `pointAuthorized: false`, `pointCommitAllowed: false`, `mapStateEstablished: false`, `workflow: STOP`, and `p8: HOLD`.

## Result boundary

The OP `RESULT.json` states `actualPreviewCapturedHere: false`. Its `host-9691-a-result.json` is a prior host diagnostic, not a live preview artifact. The synthetic PNGs in this EVAL were generated as test inputs under temporary directories and removed after each test. No live preview screenshot was produced by the OP or this EVAL.

`PREVIEW_READY_FOR_HUMAN_DECISION` reports only stable, nonempty compositor bytes under the checked fake-page conditions. It does not establish that the map is visible or semantically correct; both the OP and the test report retain `mapStateEstablished: false`. The wrapper’s turn flag is set from matching visible turn lines; no game turn was observed or changed in a live product session.

The wrapper writes an exclusive, fsynced claim before page observation and does not clear it after a later block. It depends on ordinary filesystem exclusive-create behavior. These offline tests do not establish crash or power-loss durability of the directory entry.

Exact EVAL artifact sizes and SHA-256 pins are in `EVAL-MANIFEST.sha256` (self-excluded).
