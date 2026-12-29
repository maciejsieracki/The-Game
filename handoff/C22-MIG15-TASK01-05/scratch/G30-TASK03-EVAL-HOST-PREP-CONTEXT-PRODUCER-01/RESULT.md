# C22/MIG15/TASK03/G30/EVAL/HOST-PREP-CONTEXT-PRODUCER/01 — BLOCK

- Result UTC: 2026-12-28 20:14:13 UTC.
- Session/turn/SQLite seq: unavailable in this evaluator workspace. No product session, browser, or replay was accessed.
- Producer result input `scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER/RESULT.md`: SHA-256 `be7a491cc7bdc9484738f24be9595f31bee26f0e2d7c4a72f783969a34fbb844` (matches assignment).
- Producer source `producer.cjs`: 6,323 bytes, SHA-256 `7a02980c96592f7e00f35fd0f385bbd4944d5df0bf105494644d20fe9e8c0570`.

## Compatibility with preparation and continuity consumers

The producer pins and invokes the existing 7864 preparation source `scratch/G30-TASK03-OP-HOST-TWO-OFFERS-PREPARATION/prepare.cjs` (SHA-256 `44770cc24797e71e6e845b8ce95f6a04fd012f065c416a52713b836ce7d81426`) exactly once in a child process. It expects the same `PREP_KEY`, `verdict`, sender/recipient, runTag, two IDs, visible handoff, recipient inbox, and row fields as that driver. Since 7864 had no saved JSON/context, this producer does not consume or reconstruct that prior run; it requires fresh run inputs and creates a new run. Its sample/test tag `FRESH_7864` is fixture data, not a replay token enforced by production code.

The producer context schema has `buildId`, exact `pageUrl`, `targetId`, visible `buildMarker`, `preparedAtUtc`, and pre/post snapshots. Those fields match what the 7929 continuity capture reads from `C22_PREP_CONTEXT_PATH`; `preparation.json` is the original report object that it expects as input. The output structure is conceptually compatible if the producer succeeds.

There is a blocking schema/content mismatch before that point: `producer-lib.cjs::parsePrep()` requires a mojibaked heading string (`ZĹ‚ĂłĹĽ nowÄ… ...`) while 7864 `prepare.cjs` validates/emits the normal heading text `Złóż nową propozycję do ...`. The 7929 continuity library also expects the normal text. I passed a synthetic preparation report with the actual expected heading through both validators: producer returned `post-handoff recipient seat heading missing`, while continuity parser accepted it. Producer tests pass only because their fixture uses the producer’s mojibaked string. Therefore a valid real 7864-shaped output cannot pass this producer’s `parsePrep`, and a fresh run will block before it writes artifacts.

The producer parses stdout JSON then reserializes the object to `preparation.json`; values/structure are retained but byte-for-byte stdout whitespace is not. It writes `context.json` and `bundle.json` from the same validated structures in a staging directory and renames the staging directory. Its offline `gate.cjs` validates `bundle.json`; it does not compare the separate `preparation.json` and `context.json` files to bundle members after writing.

## Host safety and evidence limits

The wrapper and the pinned child `prepare.cjs` both call `browser.close()` after `connectOverCDP`. That is not a safe disconnect guarantee for an already-running shared host browser and may close Chrome; this should be resolved before host use. The wrapper captures URL/target before and after the child and checks the public build stamp, but it does not verify four loaded build-file bytes. The sample context target identity is useful for same-page continuity, but not a byte-authenticated build.

No artifacts from a successful producer run exist. The producer’s six tests are synthetic library checks; they do not prove a browser tab, accepted real output, or page/context identity. No simulated test PASS is counted as a game PASS.

## Offline verification

- `node --check producer.cjs`, `producer-lib.cjs`, `gate.cjs` — PASS.
- `node --test producer.test.cjs` — PASS, 6/6 synthetic cases (valid fixture, missing context, changed URL, changed target, changed/duplicate ID). The valid fixture uses the incompatible mojibaked heading and does not include a regression case for the actual `Złóż nową propozycję do` heading.
- Synthetic actual-heading cross-check: producer `parsePrep` BLOCK; 7929 `parsePrepReport` PASS.
- Host producer, CDP, product preparation, and replay — NOT RUN / BLOCK.

## Artifact and input pins

- `producer-lib.cjs`: 5,098 bytes, `4e798926d27ec8ef382c4f56ff76d8dccb069cde284d11691917cf49e3454f60`.
- `gate.cjs`: 880 bytes, `373fe670cb43de5ad6549018081ca264d49a0860829730d2dd9bbd65fd9834b0`.
- `producer.test.cjs`: 2,600 bytes, `34e0792dd50576b6e76271ae94399d68cab1cea81bfbfd0ef2d0cde2905de69f`.
- 7864 `prepare.cjs`: 9,588 bytes, `44770cc24797e71e6e845b8ce95f6a04fd012f065c416a52713b836ce7d81426`.
- Producer RESULT: `be7a491cc7bdc9484738f24be9595f31bee26f0e2d7c4a72f783969a34fbb844`.

Verdict: BLOCK. Context field shape is compatible with 7929 and the producer uses the pinned 7864 driver, but the heading-text mismatch rejects the genuine preparation JSON before writing outputs. No host runtime evidence or replay exists.
