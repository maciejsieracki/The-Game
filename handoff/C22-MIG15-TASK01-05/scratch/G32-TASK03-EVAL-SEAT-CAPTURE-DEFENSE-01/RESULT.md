# C22/MIG15/TASK03/G32/EVAL/SEAT-CAPTURE/DEFENSE-01

Status: **PASS — offline helper contract only**  
Start UTC: 2026-12-28 21:34:25 UTC

## Pinned input verification

All five requested byte counts and SHA-256 values matched the supplied pins:

| Input | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G32-TASK03-OP-SEAT-CAPTURE-DEFENSE-01/README.md` | 2046 | `adf98a044d4ea11a8f85e55e80cfaa89b4496411cd1b709b2ac56effd6051a6e` |
| `scratch/G32-TASK03-OP-SEAT-CAPTURE-DEFENSE-01/RESULT.md` | 1771 | `6b0e31925da91d8b786ee1eab178943fe0f7367cf0db3ed1b550d792cce87ec1` |
| `scratch/G32-TASK03-OP-SEAT-CAPTURE-DEFENSE-01/seat-capture.cjs` | 2823 | `abe679cad671227522462d481b482684a4d2bde37f5e594c346ceef0e5da457e` |
| `scratch/G32-TASK03-OP-SEAT-CAPTURE-DEFENSE-01/seat-capture.test.cjs` | 1960 | `1270fa1e86573f17736b89c431563ef7e271b58414b6f30dd4aed1f90599eecd` |
| `scratch/G30-host-ui-14.cjs` | 5886 | `847b133ad5a04f119d87fb431c46043c4900c6276af51eef4836af9c0165aa09` |

## Findings

- `captureSeatLabels` at `seat-capture.cjs:12-29` calls the supplied page's `locator(selector).allInnerTexts()` and validates the result. Calling it once with `phase: 'creator'` and once with `phase: 'after-build'` is the documented contract. The implementation itself does not drive either UI stage or prove that a host made those calls at those times.
- `validateSeatSnapshots` at `seat-capture.cjs:47-62` checks exact label text in seat-array order. It reports `PLAYER_SWAP` for reversal and `SEAT_IDENTITY_CHANGED` for other changes. This validates continuity of distinct public label strings by position; it does not independently bind a label to a person/account or prove the selector targets the intended seat elements.
- `validateLabels` at `seat-capture.cjs:32-42` enforces exactly two entries, nonempty trimmed text, and distinct labels. The tests cover stable snapshots, reversed order, one missing seat, and identical labels (`seat-capture.test.cjs:13-57`). `node --test .\\scratch\\G32-TASK03-OP-SEAT-CAPTURE-DEFENSE-01\\seat-capture.test.cjs` passed: 4 tests, 0 failures.
- The pinned host script captures general `document.body.innerText` and visible button captions and inspects a city entry/build flow; it contains no seat-label locator or creator/post-build seat capture. The OP README explicitly says no public seat-label selector was established and requires the caller to supply one.

## Scope and limitation

For the stated v73 offline defense scope—an injectable reader/validator plus mocked swap, missing-label, and identical-label checks—the result passes. It does **not** establish live UI behavior, a real selector, correctly timed stage calls, or person-to-seat identity. Those claims require host integration evidence with a confirmed selector and real creator/post-build captures. No browser or WSL was used; no OP input or product file was edited.
