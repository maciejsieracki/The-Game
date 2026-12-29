# C22/MIG15/TASK01/G30/OP/PUBLIC-OFFER-DOM-PROBE/DEFENSE-01 RESULT/BLOCK

Result UTC: 2026-12-28T19:04:40Z  
Defense artifact: prepared and offline-verified. Runtime: **BLOCK / not run**; no approved host Chrome CDP endpoint, flock confirmation, or disposable fixture was available. No game runtime was opened or inferred from local tests.

## Defense changes

Work is isolated in `scratch/G30-TASK01-OP-DOM-DEFENSE-01`; the earlier probe was not overwritten. The copied runner rejects duplicate event IDs, empty offer/event IDs, and a missing event row even when a visible old action button bears the same ID. It now passes named, closure-free callbacks to Playwright `evaluateAll`. Tests serialize those exact callbacks through a separate VM context and verify that row IDs come from `data-id`, while visible text is read only as the old button label.

## Tests

- `node --check .../probe.cjs`: PASS.
- `node --check .../test.cjs`: PASS.
- `node --test .../test.cjs`: PASS, 6/6.
- `node .../probe.cjs --contract-check`: PASS, including duplicate event, empty ID, missing event with old button present, evaluateAll callback serialization, and attribute-versus-text checks. No Chrome launch.
- Pinned v37 build files reverified by the offline contract check: `index.html` 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`; `audio-pack-1.js` 39,803,262 bytes, SHA-256 `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`; `audio-pack-2.js` 39,999,512 bytes, SHA-256 `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`; `audio-pack-3.js` 11,556,324 bytes, SHA-256 `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`.

## Artifact SHA-256

| File | Bytes | SHA-256 |
|---|---:|---|
| `probe.cjs` | 9,385 | `6085dafa92a888bd66ebe196b9df16647eb2d415d8bf24737c1bfa9f3011572e` |
| `test.cjs` | 2,513 | `aad2c904452482fd70759cc5b8f8ff148f9bddbc677bc7010f87c04f28680a77` |
| `README.md` | 1,359 | `3efb3f80145c53ed3c82c231f1dcd5761a17fbbe0c1e0c17c28fff072169620e` |
| `package.json` | 227 | `4b56dd9d9ce79946f2f2fee2b9c4d34e67fc4dd3e26b79a9ba3eb4eb945c63c0` |

Runtime limits: these checks prove serialization and pure identity-case behavior only. They do not prove a live game DOM, offer/event identity, persistence, or resolution.
