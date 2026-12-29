# C22/MIG15/TASK01/G30/OP/HOST-LOADED-BYTES-PRODUCER/01 RESULT/BLOCK

- UTC: 2026-12-28 20:08:42 UTC
- Session: `01a2bdf2-2795-72c2-97a2-abf612dbd63a`
- Turn: `UNKNOWN` (not independently available in this task context)
- Artifact directory: `scratch/G30-TASK01-OP-HOST-LOADED-BYTES-PRODUCER-01`

## Result

Offline producer tests pass, but loaded-byte evidence is BLOCK because host runtime was not run. No Chrome was attached or launched, no WSL or Codex was used, and no product data or prior report was replayed.

The host adapter arms CDP `Network` response listeners before the fresh page's first navigation, binds to exactly one expected blank page target, reads original request bodies using `Network.getResponseBody`, and does not refetch. It checks all four pinned byte counts and SHA-256 values. Duplicate matching paths, missing responses, wrong bytes/hash, non-200 status, or service worker responses block. This code has not been exercised against a host target; therefore it does not prove a future served build.

## Checks

- `node --check producer.cjs` - PASS
- `node --check producer.test.cjs` - PASS
- `node --test producer.test.cjs` - PASS, 8/8
- `node producer.cjs --contract-check` - PASS, offline only
- `--host-run` - NOT RUN

Negative tests cover a second identical URL, byte-count mismatch, missing original response, service worker response, ambiguous or mismatched CDP target, and host preflight failure. Exact host command and requirements are in [README.md](./README.md).

## Artifact SHA-256

| File | Bytes | SHA-256 |
|---|---:|---|
| `producer.cjs` | 8,952 | `5c63c4d1d3e1a4c2155404f2cc74936dd626e5587e9f40dce001e6053ba56503` |
| `producer.test.cjs` | 3,008 | `fd31e9f0805f4552f499439d4c425cf9ba0e6582a099159a79de7b2f5df4ed0f` |
| `package.json` | 291 | `461b30e9b44928ebae0ac7e24613cc519c356ae54fb019a3337fe463c5ea5a08` |
| `README.md` | 2,541 | `87300a0c76042bc6d501f4eeb64b5d609567ba4132a4a2444c2dbe3de55fa5ca` |

