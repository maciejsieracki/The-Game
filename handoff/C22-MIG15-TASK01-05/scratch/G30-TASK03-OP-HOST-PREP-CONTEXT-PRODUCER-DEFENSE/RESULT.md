C22/MIG15/TASK03/G30/OP/HOST-PREP-CONTEXT-PRODUCER/DEFENSE-01 RESULT/BLOCK 2026-12-28 20:20:45 UTC

Status: BLOCK for the requested exact-output-7864 run. No saved 7864 prepare JSON exists in `scratch/G30-TASK03-OP-HOST-TWO-OFFERS-PREPARATION/`; that directory contains only `prepare.cjs`, its source tests, README and prior BLOCK result. `verify-7864.cjs` was run without an input and returned BLOCK requiring the exact saved report. The synthetic shape fixture below is explicitly not represented as the real 7864 output.

Completed defense in the new folder `scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER-DEFENSE/`:
- Header validation now requires the real UTF-8 `Złóż nową propozycję do <sender>` and rejects the mojibake variant. A correct UTF-8 shape fixture passed both the new producer validator and the existing 7929 `parsePrepReport`; the mojibake fixture was rejected by both.
- Producer and pinned preparation child no longer invoke public `browser.close()` on shared CDP. The new wrapper disconnects through Playwright's local `_connection.close()`. Its child preload overrides the pinned prepare's `browser.close()` to the same local transport disconnect. Missing local transport close blocks before preparation actions. The original pinned `prepare.cjs` was not modified and retains SHA `44770CC24797E71E6E845B8CE95F6A04FD012F065C416A52713B836CE7D81426`.
- No Chrome/product host was run. The disconnect path is unit-tested with fake objects only; host Playwright compatibility remains unverified because no host was opened.

Tests: `node --test scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER-DEFENSE/producer.test.cjs` — 10 passed, 0 failed. Syntax checks passed for producer, lib, gate, safe disconnect, preload and exact-report verifier. Exact-report check without input returned the expected keyed BLOCK.

Host session `01a2bdf8-29e9-7f53-aef7-c95ee6e0cb4e`; task turn `01a2be4b-4ad6-7d83-b50c-956e3c0bceb4`. Metadata snapshot: `2026-12-28T20:19:33.806390+00:00`.

Artifacts (bytes; SHA-256):
- `gate.cjs` — 880; `373FE670CB43DE5AD6549018081CA264D49A0860829730D2DD9BBD65FD9834B0`
- `producer-lib.cjs` — 5099; `7E1789E10200008CB829E1AA214E27A9E1134A7D8E18B6F852B585A7D44C7128`
- `producer.cjs` — 6604; `E48FD75CDABA1AB0F8201C60143661714C53DDDF64307E14E292523595973501`
- `producer.test.cjs` — 4513; `2FE2F9312414BBC98CC08EB7903C39D814A1B255C5690E09F261088415A33DBA`
- `README.md` — 3671; `11B1467FF8898A28C13DCB90956317A651F684BEA65F39E424F4F96D9E6223E0`
- `safe-disconnect.cjs` — 1449; `4A2D3453556EBDC924978B39BBFF0AFB109B97A6EF89591FF350055E489D02DB`
- `safe-preload.cjs` — 987; `B49BBB11970937901DE878009B129D8B4A9838904C670FE2DB9DDC96EF9C624B`
- `verify-7864.cjs` — 1219; `AB5133A59C70425DF33215D7FBB482C89CC0E57D7FCF53E7601ECF27987CA056`
- `RESULT.md` — see final hash verification.
