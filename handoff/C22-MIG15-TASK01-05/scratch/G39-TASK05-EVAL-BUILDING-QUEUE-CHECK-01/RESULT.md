# C22/MIG15/TASK05/G39/EVAL/BUILDING-QUEUE-CHECK/01

Verdict: **FAIL** for independent qualification of G38 event seq 8390 against the requested building template, city isolation, cancellation, queue intent, and leader readback checks.

## Inputs pinned

- G38 seq 8390 artifact `scratch/G38-TASK05-OP-BUILDING-COMPLETION-01/building-completion.cjs`: 13,569 bytes; SHA-256 `3aa43eeb89df7f628b9d11c744428945be2f906bc5aed3a82e7d247eed25116e` (matched the seq 8390 ledger pin).
- Frozen build `scratch/host-task14-cfbe3ae0-02/index.html`: 21,656,369 bytes; SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- Frozen source tree `cfbe3ae0` (tree object); source object IDs used: `gra/data/buildings.json` `bc6e5c05dd011cf170af777b0f69b23d6ff7f094`, `gra/src/game/production.ts` `a21648e105e7efbf09dbb7d7faf3ae04c1fa7f23`, `gra/src/ui/cityPanel.ts` `5844689341280314320dae0867cf3e4056fd2cce`, `gra/src/game/recruit-general.ts` `14bcfaea2ab7dd3d5e7f40e3d4c5f058a7641bdb`. These are Git object IDs, not SHA-256 digests.

## Findings

- **Real building template: partial PASS.** Frozen `buildings.json` contains stable `id` and `nazwa` records. Frozen `buildingProductionItem()` emits `kind: 'budynek'`, the template id and name. G38's snapshot observes only queue index and rendered label; `bindBefore()` does not prove that the queued item's template id/name matches `C22_EXPECTED_BUILDING`. Independent test supplied two real template names and demonstrated that the mismatched pair binds successfully.
- **Wrong city: FAIL.** G38 gathers visible city headings and queue rows globally. It checks that the target heading exists exactly once, but it does not associate the queue row or owned-building panel with that heading or a city id. A target heading can coexist with an unscoped queue row from another city and still bind.
- **Cancellation: PASS, narrow negative.** Queue disappearance alone is rejected because a building-count increase is also required. This is a useful offline negative case. It does not establish a real production event; no runtime ran.
- **Queue intent and leader choice after readback: FAIL / out of G38 evidence.** The artifact saves and reloads a game state, then checks only the target building count and slot string. It captures no pending queue tuples, `followGeneral`, `rallyGeneralId`, selected general, or spawned unit leader target. The frozen production model stores these recruitment fields separately; that behavior is not covered by this building completion result. Its successful synthetic case can have an empty queue after reload.

The G38 offline test returned `OFFLINE_PASS` for its synthetic target-building add and the listed negative checks. That result does not repair the missing template identity, city scoping, queue-intent, or leader readback checks.

## Limitations

Offline only. No Chrome, game runtime, save file, or host DOM execution was performed. No runtime behavior or release/P8 qualification is claimed. P8 HOLD and STOP workflow remain.

## Evaluation artifact pins

- `independent-check.cjs`: 4,898 bytes; SHA-256 `85567fdfc97837ae702df3e09b2731bb5c24ed3fa064c1c4b44d278944502ef5`.
- `RESULT.md`: size and SHA-256 recorded in the keyed result message after final file write.
