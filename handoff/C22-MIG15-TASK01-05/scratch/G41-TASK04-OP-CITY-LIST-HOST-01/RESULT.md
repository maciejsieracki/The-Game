# RESULT — C22/MIG15/TASK04/G41/OP/CITY-LIST-HOST/01

**Verdict:** OFFLINE INTEGRATION READY; host integration/runtime is **NOT QUALIFIED**. No Chrome, WSL, Codex CLI, or live game was started. No product files were edited. The isolated host entry loads the pinned G32 adapter and calls `runCityListStep(page)`, retains the existing shared-flock precondition and headless muted hardware-WebGL settings, captures before/after diagnostics and screenshots, and captures a screenshot on BLOCK whenever a page exists. It does not click the map, a city row, or a turn control.

**Offline verification:** Node syntax checks passed for the entry and both test files. `node --test scratch/G41-TASK04-OP-CITY-LIST-HOST-01/*.test.cjs` passed **11/11** (6 host composition checks and 5 CITY-LIST UI mock checks). No `--host-run` invocation was made.

## Frozen inputs

| Input | Bytes | SHA-256 |
|---|---:|---|
| `scratch/host-8595-a/result.json` | 17,115 | `6d3c2a1b243fd463d81e614bc23fc3b83404d49a16ecfd4cff8fe2c4dbffbb86` |
| `scratch/host-task14-cfbe3ae0-02/index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `scratch/host-task14-cfbe3ae0-02/audio-pack-1.js` | 39,803,262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` |
| `scratch/host-task14-cfbe3ae0-02/audio-pack-2.js` | 39,999,512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` |
| `scratch/host-task14-cfbe3ae0-02/audio-pack-3.js` | 11,556,324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` |
| `scratch/G41-TASK04-OP-CITY-COUNT-UI-01/city-count-ui.cjs` (copied as `city-list-step.cjs`) | 4,815 | `9b5766b15926741c11a4a53ca649e7c4bd430bc9bdd375e7a6c339d83ed6f3a4` |
| `scratch/G32-TASK01-OP-CDP-BUFFER-01/launcher.cjs` (copied as `cdp-buffer.cjs`) | 12,641 | `387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1` |
| `The-Game/gra/src/ui/cityListHud.ts` | 12,541 | `e1a59be46e3bcfc2d5f0b06e9e2e4d5d9e8fd82c08677d6ae9659ecd5b141233` |
| `The-Game/gra/src/ui/mapToolbarHud.ts` | 9,371 | `88892939a22f3a6cb48a16cadb39ad51e4f68da551d26505468b8da64f60e922` |
| `scratch/G41-TASK04-OP-CITY-COUNT-UI-01/HOST-INSTRUCTIONS.md` | 2,557 | `0ce316b6e3c8574b55793072c2275cfd2f4077e398e2341a2536e8f521842dd7` |
| `scratch/G41-TASK04-OP-CITY-COUNT-UI-01/RESULT.md` | 1,529 | `cef74ed74f517fc9d6d6652b6d6e1fb578db83cbf64646ffdba71f1616654239` |
| `scratch/G41-TASK04-OP-CITY-COUNT-UI-01/city-count-ui.test.cjs` | 4,186 | `66e514ab4e20bbba98fa1ace61a44734390f009cf4d567b597cc96acf6bdc919` |

The host entry independently verifies the four frozen build file hashes before serving. It uses no user-specific host evidence as a runtime input beyond the supplied build and host-provided Playwright module.

## Deliverable pins

| Deliverable | Bytes | SHA-256 |
|---|---:|---|
| `city-list-host-entry.cjs` | 11,557 | `287c2a115c8902d128fbf02f93e1fec26de80f4622b7387972b83794e689c54a` |
| `city-list-host-entry.test.cjs` | 2,817 | `6b3ba2b838e3083af1d2fdeba553467ab30bfc833081f9a8bf5febae00668dcf` |
| `city-list-step.cjs` | 4,815 | `9b5766b15926741c11a4a53ca649e7c4bd430bc9bdd375e7a6c339d83ed6f3a4` |
| `city-list-step.test.cjs` | 4,187 | `ce80bfaf6ea9a3d2f157c4bd642af16d2f5020c5746f165adbe1848e59d8520f` |
| `cdp-buffer.cjs` | 12,641 | `387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1` |
| `README.md` | 1,716 | `292374f58817b1219982495320182c387248c5d28a3c53547c7b6dcec2afe51a` |

On an authorized host run, `host-output/result.json` records per-screenshot byte counts and SHA-256 values. Host integration and runtime still require authorized execution and review; no product behavior or graphical runtime claim is made here.
