# C22/MIG15/TASK01/G32/OP/CDP-BUFFER/01 — RESULT/BLOCK

- P0: root `HOST-P0-G32.json`, matching root and G32 scope; exclusive local coordinator confirmed there by host metadata. No P0 changes or host actions were made by this operator.
- Reference `scratch/host-8097-a.json`: G31 seq 8097 reports `Network.getResponseBody` eviction for `index.html`; existing loaded-byte result remains BLOCK.
- Reference G31 seq 8081: `scratch/G31-TASK01-OP-HOST-BYTES-LAUNCHER-01/launcher.cjs` and its result establish the isolated headless Chrome, dynamic loopback, pinned assets, and host-only preflight pattern. Reference G31 seq 7956: `scratch/G31-TASK01-EVAL-CANARY-7956-01/RESULT.md` establishes producer validation/tamper rejection and that host runtime was not run.
- Implementation: new isolated `launcher.cjs` configures `Network.enable` with `maxTotalBufferSize=134217728` and `maxResourceBufferSize=67108864`, then observes the one original navigation and reads bodies by CDP request ID. It fails on loss, missing/duplicate pinned responses, status/provenance mismatch, byte mismatch, or digest mismatch. It makes no fetch call and rejects a duplicate original URL as a refetch.
- Pins: unchanged; `index.html` 21,656,369 B, `audio-pack-1.js` 39,803,262 B, `audio-pack-2.js` 39,999,512 B, `audio-pack-3.js` 11,556,324 B (96,015,467 B total). The adapter verifies local bytes and SHA-256 before host launch.
- Offline evidence: both `node --check` commands passed; `node --test .\scratch\G32-TASK01-OP-CDP-BUFFER-01\launcher.test.cjs` passed 5/5, including ordering, simulated inspector-cache loss, and duplicate/refetch refusal.
- Host Chrome run: NOT RUN by scope. No actual large CDP response was captured, so host retention and loaded-build qualification remain BLOCK pending authorized host execution with a fresh disposable copy and the established flock.
- Limitations: this cannot recover the already evicted G31 response; synthetic tests do not model Chrome's inspector cache. The existing pinned assets and old evidence were not edited.

## Artifacts

Created in this new isolated directory:

| File | Bytes | SHA-256 |
|---|---:|---|
| `launcher.cjs` | 12,641 | `387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1` |
| `launcher.test.cjs` | 4,960 | `ced03a18fe3e1da2f21ccafe8035ace47f32b85a3f9f46619f8fa7e87274a1f6` |
| `README.md` | 1,960 | `24eadd9b3ffddf6a1e1f59db9429ba37977dfefa039917d783276f94bd7f2567` |

`RESULT.md` is the current evidence record; its final byte count and SHA-256 are included in the keyed RESULT message to avoid a self-referential hash entry.

Input pin check (`scratch/host-task14-cfbe3ae0-02`), unchanged and verified by `verifyInputs`:

| File | Bytes | SHA-256 |
|---|---:|---|
| `index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `audio-pack-1.js` | 39,803,262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` |
| `audio-pack-2.js` | 39,999,512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` |
| `audio-pack-3.js` | 11,556,324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` |
