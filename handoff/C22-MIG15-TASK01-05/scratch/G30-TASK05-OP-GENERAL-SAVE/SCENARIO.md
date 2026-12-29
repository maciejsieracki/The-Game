# C22/MIG15/TASK05/G30/OP/GENERAL-SAVE-QUEUE/01

Status: design prepared; runtime `BLOCK` (not executed).

## Scope

Qualify whether a produced unit retains its general assignment through a production save/load, and whether changing the active city changes which pending queue is shown or mutated. This is a focused supplement to existing TASK05's general/save/load scenario and TASK04's multi-city purchasing checks; it does not claim either older result as evidence for these assertions.

## Pinned baseline

Use the frozen CFBE build described in `scratch/MIG15-CFBE/TASK05/README.md` only after a host operator confirms its hard pins. Recorded pins there: `index.html` 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`; `audio-pack-1.js` 39,803,262 bytes, SHA-256 `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`; `audio-pack-2.js` 39,999,512 bytes, SHA-256 `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`; `audio-pack-3.js` 11,556,324 bytes, SHA-256 `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`.

## Fixture and sequence

Prepare two owned cities A and B with distinct queues and at least one general G. Ensure city A has an order with a selected general assignment and city B has a different pending recruit order. Record canonical tuples for each city, including city ID, type, quantity, status/progress, `followGeneral`, `rallyGeneralId`, and any game-defined target fields. Record selected city and selected general separately. Use the actual visible city selector, recruitment UI, and save/load UI. Fixture setup and readback hooks may prepare/read deterministic state, but may not submit recruitment, change active city, save, or load on behalf of the UI.

1. Select city A, place an order through rendered recruitment controls, assign G using the rendered control, and submit. Select city B and submit a distinct pending order. Verify both city queues and intents.
2. Advance using the rendered `Koniec tury` control until A's assigned unit is produced. Read the resulting unit's rally and/or march target as defined by the build. Require it to reference G. Keep a second pending order in A if feasible, and keep B's distinct pending order, so queue comparison remains meaningful after production.
3. Switch active city A → B → A using the rendered selector. At each step compare the visible queue and draft to direct readback for that city. Require no cross-city row/draft leakage and no mutation of either queue from selection alone.
4. Save through the production save path to a unique test slot with A active. Record produced-unit general intent and exact pending queue tuples for both cities immediately before save. Perturb in-memory state using a documented isolation fixture and confirm the perturbation; it is not persistence evidence.
5. Load through the production load path. Read both city queues and produced-unit intent from game state, then use the visible city selector to inspect A and B. Require exact per-city pending queue equality with the pre-save snapshot and require the produced unit to retain its pre-save general assignment. Require selected-city behavior to match the game's documented load contract; if that contract is not established, report it as an observation and do not infer a failure.

## Acceptance and failure rules

PASS requires a pinned build, actual rendered city selection and recruitment actions, an actually produced unit assigned to G, production save and load after production, exact readback for both pending city queues, and preserved produced-unit general intent after load. Report each assertion separately. FAIL applies only when prerequisites and observers work and an asserted value differs. Missing host, approved Chrome host integration, build pin, rendered control, deterministic fixture/readback hook, or production handler is BLOCK. Do not substitute direct state writes for UI actions or save/load evidence. Do not infer city selection's post-load policy without a documented contract.

## Execution boundary and current evidence

No browser, Chrome, WSL product runtime, private data, or production build was accessed for this preparation. No run or product changes were made. Host runtime remains BLOCK pending an approved host runner and deterministic readback hooks; the procedure above is not a PASS. Session ID: UNKNOWN. Game turn ID: UNKNOWN.

## Provenance

Coordinator request: `C22/MIG15/TASK05/G30/OP/GENERAL-SAVE-QUEUE/01`. Read `audit-civ6/AUTOBOT-CODEX.md` including C22-FILL15 and `MIGRATION-01.md`. Existing references consulted: `scratch/MIG15-CFBE/TASK05/README.md` and `scratch/MIG15-CFBE/TASK04/README.md`. Output is confined to this new directory.
