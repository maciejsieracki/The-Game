# C22/MIG15/TASK03/G32/OP/SEAT-CAPTURE/DEFENSE-01 — RESULT

Status: **OFFLINE DEFENSE IMPLEMENTED**  
Start UTC: 2026-12-28 21:29:09 UTC

## Implementation

- `seat-capture.cjs` reads public seat-label text from an explicitly supplied selector at either stage and validates two distinct nonempty labels. It compares creator and after-build labels in order and rejects a reversed pair as `PLAYER_SWAP`.
- `seat-capture.test.cjs` runs using only Node's built-in test runner and an offline mock of `page.locator(...).allInnerTexts()`.
- `README.md` documents the caller contract, commands, pinned source, and runtime limitations.

No Chrome, WSL, Codex CLI, live UI, network, or game runtime was used. The pinned source and earlier OP artifacts were not modified.

## Commands and results

- `Get-FileHash -Algorithm SHA256 -LiteralPath 'scratch/G30-host-ui-14.cjs'` — confirmed pinned reference hash `847b133ad5a04f119d87fb431c46043c4900c6276af51eef4836af9c0165aa09`.
- `node --check .\scratch\G32-TASK03-OP-SEAT-CAPTURE-DEFENSE-01\seat-capture.cjs` — PASS.
- `node --check .\scratch\G32-TASK03-OP-SEAT-CAPTURE-DEFENSE-01\seat-capture.test.cjs` — PASS.
- `node --test .\scratch\G32-TASK03-OP-SEAT-CAPTURE-DEFENSE-01\seat-capture.test.cjs` — PASS, 4 tests: stable stage order, player swap rejected, missing seat rejected, identical labels rejected.

## Limits

The original source does not identify a public DOM selector for hotseat labels. The helper requires the approved host caller to provide the selector that targets exactly the two visible labels. Tests prove the reader/validator contract against mocks; no actual creator or post-Palace UI capture is claimed. The host must also call the helper at the two intended UI stages after confirming the selector.
