# RESULT — C22/MIG15/TASK04/G42/OP/LOOPBACK-API-INTEGRATION/01

**Offline result: PASS through the launch boundary. Host runtime: BLOCK / NOT RUN.** The entry loads and verifies every composed module, verifies the frozen build payload hashes, constructs the pinned transport, and successfully binds a dynamic `127.0.0.1` server. It stops before loading Playwright or launching Chrome in offline tests. No Chrome, WSL, product write, game click, or host `--host-run` was performed. STOP remains in force; P8 remains HOLD; runtime is not qualified.

The G32 adapter's actual CommonJS exports are `NETWORK_BUFFER`, `PINS`, `captureBeforeNavigation`, `checkBlankTarget`, `createPinnedServer`, `nameFor`, `preflight`, `runHost`, `validateRecords`, and `verifyInputs`. **It does not export `listenLoopback`.** The entry now owns the dynamic loopback bind, matching the prior working G37 transport pattern. The other actual module exports checked are UI14 `runUi14FirstTurn` and the city step's `runCityListStep` (plus its public constants and helpers). `runCityListStep` is preserved and its mock tests confirm read/return behavior; it reports `mapClicked: false` and does not click the map or a city row.

## Verification

- `node --check scratch/G42-TASK04-OP-LOOPBACK-API-INTEGRATION-01/loopback-api-integration.cjs` — PASS.
- `node --test scratch/G42-TASK04-OP-LOOPBACK-API-INTEGRATION-01/*.test.cjs` — PASS, 10/10.
- Covered actual module exports, flock/copy/absolute-module/game-URL preflight negatives, source pin mismatch, missing required export, frozen build pins, successful loopback bind and cleanup, and the public city-list no-map-click contract.
- A first draft attempted HTTP client requests against the bound ephemeral socket; the sandbox returned `EACCES` on loopback connect. That assertion was removed. The current passing tests establish build verification and successful bind through the launch boundary, but do not claim HTTP response delivery was exercised from this sandbox.
- The host command was not run. Chrome setup, original-response capture, first-turn UI path, city-list rendering, and return-to-map still require authorized host execution and review.

## Frozen inputs

| Input | Bytes | SHA-256 |
|---|---:|---|
| `scratch/host-8753-a.json` (prior failure record) | 275 | `9a49cfb58d2f190173253c8bfcd0b614edeefc48816b5e04638aea78c2d07016` |
| `scratch/host-8595-a/result.json` (working transport evidence) | 17,115 | `6d3c2a1b243fd463d81e614bc23fc3b83404d49a16ecfd4cff8fe2c4dbffbb86` |
| `scratch/host-task14-cfbe3ae0-02/index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `scratch/host-task14-cfbe3ae0-02/audio-pack-1.js` | 39,803,262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` |
| `scratch/host-task14-cfbe3ae0-02/audio-pack-2.js` | 39,999,512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` |
| `scratch/host-task14-cfbe3ae0-02/audio-pack-3.js` | 11,556,324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` |

The four build records match the immutable `cfbe3ae0` payload pins used by the prior 8595 capture. No HEAD-dependent build inputs are referenced.

## Deliverable pins

| File | Bytes | SHA-256 |
|---|---:|---|
| `loopback-api-integration.cjs` | 9,087 | `ac5540c93d0bbc096c4242a31555e6e95b4ee47c1300d3647f80d980478c5a9b` |
| `loopback-api-integration.test.cjs` | 3,436 | `93302ee89809dad71391c83be13316221d3d8a667bf3e02adbd099f748d15be5` |
| `city-list-step.cjs` | 4,815 | `9b5766b15926741c11a4a53ca649e7c4bd430bc9bdd375e7a6c339d83ed6f3a4` |
| `city-list-step.test.cjs` | 4,187 | `ce80bfaf6ea9a3d2f157c4bd642af16d2f5020c5746f165adbe1848e59d8520f` |
| `cdp-buffer.cjs` | 12,641 | `387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1` |
| `ui14-driver.cjs` | 1,988 | `9c45f9576c27c2026abebe632b1c4668895c65732110c2b456dece246682ccbf` |
| `HOST-INSTRUCTIONS.md` | 1,502 | `72cb840fff2096b4dabb79e28cba4841f134479ab1ca061711d577388561d53a` |
| `README.md` | 464 | `13b295d6c7b813efc4c5f3328aef54c1ab784a8578cf9464b9483d22e929707e` |

Exact authorized host invocation is in `HOST-INSTRUCTIONS.md`:

```powershell
node scratch/G42-TASK04-OP-LOOPBACK-API-INTEGRATION-01/loopback-api-integration.cjs --host-run
```
