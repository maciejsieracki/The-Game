# Result — C22/MIG15/TASK04/G30/OP/PARTIAL-PURCHASE-UI-SETUP/01

- Result: executable host-only preparator delivered; live UI setup `BLOCK` / not run.
- UTC: 2026-12-28 19:05:06 UTC.
- Scope: `runner.cjs` attaches only to an existing host CDP session, finds an already-open isolated-game tab, reads the real owned-city ID count, checks visible panel/card state, reads the visible basket's gold/manpower/stock limits, and enters the target quantity through the rendered `+` control. It returns `PREPARED_NOT_PURCHASED` only when the exact city count matches and the live budget cap is exactly N-1; no purchase control is clicked. Any post-entry mismatch clears the draft through visible `−` controls.
- Negative guards: offline contract checks verify that 12 actual cities vs expected 42 yields `EXPECTED_BLOCK`, and a hidden panel yields `EXPECTED_BLOCK`. Host CLI modes are also provided for these cases; they require observing a real negative precondition.
- Tests: `node --check runner.cjs` PASS; `node runner.cjs --contract-check` PASS (`OFFLINE_CONTRACT_OK`, pinned playwright-core 1.56.1, no navigation/launch). The offline contract also checks a synthetic 12-unit resource cap of 11. No host runtime was used.
- Limits: game/UI setup and negative behaviors have not been executed against a live game. Host CDP endpoint and host-lock declaration were unavailable. No Chrome WSL or product navigation was used. Session/turn IDs: UNKNOWN.
