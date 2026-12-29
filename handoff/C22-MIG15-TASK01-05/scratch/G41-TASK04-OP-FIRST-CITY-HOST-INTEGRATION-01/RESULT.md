# RESULT — C22/MIG15/TASK04/G41/OP/FIRST-CITY-HOST-INTEGRATION/01

**Verdict:** OFFLINE IMPLEMENTATION READY; live host integration BLOCK/not run. The executable composes frozen G37 dynamic loopback + UI14 with action seq8525 before its owned page is closed. It reads a rendered public UI count, safely stops when zero is absent/ambiguous, and requires both `--point-reviewed` and an exact SHA-256 match against the currently rendered map screenshot before its single guarded click. Missing/ambiguous count or map point writes screenshot plus visible UI clues and performs zero clicks. No Chrome, host, game, WSL, Codex CLI, replay, or live action was run. No runtime PASS is claimed; workflow STOP, P8 HOLD, LIVE false.

## Offline verification

`node --check` passed for the entry and test. `node --test scratch/G41-TASK04-OP-FIRST-CITY-HOST-INTEGRATION-01/first-city-host-integration.test.cjs` passed **9/9** offline tests: real pinned API loading, visible zero/positive count patterns, diagnostic screenshot and clues, missing/ambiguous count blocks, absent point, missing human-review acknowledgement, stale screenshot digest, one-click 0→1 mocked integration, and CLI guards.

## New artifacts

| Path | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G41-TASK04-OP-FIRST-CITY-HOST-INTEGRATION-01/first-city-host-integration.cjs` | 12,273 | `b9453ff94266765c3819a99b5dc1c79b44518eb27c4e82adaccc881caf79a708` |
| `scratch/G41-TASK04-OP-FIRST-CITY-HOST-INTEGRATION-01/first-city-host-integration.test.cjs` | 5,531 | `2465361597da19af76207997723f845ad9ba01d8492c25b874885d7890be048f` |
| `scratch/G41-TASK04-OP-FIRST-CITY-HOST-INTEGRATION-01/HOST-INSTRUCTIONS.md` | 3,581 | `5d430cc5e977cc8439d19be29a7c8c967ee8a1c100b740879771bc00ff158723` |

## Pinned inputs

- G37 seq8325 `scratch/G37-TASK01-OP-LOOPBACK-HOST-ENTRY-01/loopback-host-entry.cjs`: 7,648 B, SHA-256 `d535b372e87cec87f4fdc887c0933549fa312d28abf2fc4e70f9ea5bcf845e1f`.
- Action seq8525 `scratch/G40-TASK04-OP-FOUNDING-CLICK-DRIVER-01/founding-click-driver.cjs`: 8,864 B, SHA-256 `d5c67946f36f6696fca51ad850f2946b9b85570e740843935c994c6dd67d0f86`. Its pinned producer/build/host-record verifier ran via offline API loading.
- seq8526–8528 inputs were reviewed: offline test `D762038079E36B5665D7AA6BD7039F6DFACF3A6936B7B81DD4171C03C7CA693F`, host instructions `3B1C798969DBD51D887D459A0F0720F82F324290E6153FB5DD457F98E8BD0229`, result `B73098240A48D7D0F09E6410841A4A3FAD85FBEB820FD30759F8A59E7CA2CB2F`.
- `scratch/host-8329-a.json`: 2,672 B, SHA-256 `7d7aaf0e6309e8b2c647937c4f0debe7bbc5a906532b2d5e0a0ad22af322de25`.
- Frozen build index: 21,656,369 B, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.

Host command and point-review procedure are in `HOST-INSTRUCTIONS.md`.


