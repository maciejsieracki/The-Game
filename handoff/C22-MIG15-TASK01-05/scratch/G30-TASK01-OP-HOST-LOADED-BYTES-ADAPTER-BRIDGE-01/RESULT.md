# C22/MIG15/TASK01/G30/OP/HOST-LOADED-BYTES-ADAPTER-BRIDGE/01 RESULT/BLOCK

- Result UTC: `2026-12-28T20:17:09Z`
- Agent session: `01a2bdf2-2795-72c2-97a2-abf612dbd63a` (inherited task session)
- Agent turn: `UNKNOWN` (not exposed to this subagent; no turn identifier is fabricated)
- Runtime: **BLOCK / not run**. No Chrome, WSL, or Codex was used. No host adapter action or turn handoff was attempted.
- Prior producer 7956: remains WIP. This bridge does not read or replay prior producer `runs/` output and does not qualify its UNKNOWN turn.

## Prepared bridge

Artifact directory: `scratch/G30-TASK01-OP-HOST-LOADED-BYTES-ADAPTER-BRIDGE-01`.

The host runner starts a fresh producer capture in memory, then passes its four response records to adapter 7884's `compareServedBuild` and `runHandoffToInbox` within one existing Chrome/CDP connection. Before the turn action, it requires the exact bridge objective, same target ID, same loopback URL, matching disposable-copy IDs, and all four matching bytes/SHA pins. The tests reject target substitution, objective substitution, missing or mismatching files, copy mismatch, and URL substitution. The two original input files were not edited.

## Inputs and four build pins

| Input | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G30-TASK01-OP-HOST-LOADED-BYTES-PRODUCER-01/producer.cjs` | 8,952 | `5c63c4d1d3e1a4c2155404f2cc74936dd626e5587e9f40dce001e6053ba56503` |
| `scratch/G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-DEFENSE-01/adapter.cjs` (adapter 7884) | 18,889 | `8c7317372f3f5307524bc47851f428c3e90b29a1ca2c4ac6f7a53c9a3c719ba2` |

| Loaded file | Bytes | SHA-256 |
|---|---:|---|
| `index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `audio-pack-1.js` | 39,803,262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` |
| `audio-pack-2.js` | 39,999,512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` |
| `audio-pack-3.js` | 11,556,324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` |

## Offline verification

- `node --check bridge.cjs`: PASS.
- `node --check bridge.test.cjs`: PASS.
- `node --test bridge.test.cjs`: PASS, 10/10.
- `node bridge.cjs --contract-check`: PASS; verified source input pins and all four build pins, without attaching to Chrome.
- Host run: NOT RUN. The documented host command is in `README.md`.

## Artifact SHA-256

| File | Bytes | SHA-256 |
|---|---:|---|
| `bridge.cjs` | 12,012 | `aaa39d46cce8158fb89581d0c9d2f0094f129c74b90aab2e8b6118264613ace2` |
| `bridge.test.cjs` | 3,980 | `0fa0693632620863d880ee2c63ff7290f655dacf4d74c7973fab00abe74bf855` |
| `README.md` | 2,909 | `f2b91b4ce946d1c0f5d7aba0a032493834a77944e02db271f74c3958e764c07d` |
| `package.json` | 260 | `c53fb091442dd39bf18bbd8ff5c72ddd5e0fc4536bbcf716486ea728d547d688` |

Limits: offline gate tests do not establish served runtime bytes, host CDP identity, seat change, or game behavior. The future host result must provide those facts; until then the runtime verdict remains BLOCK.
