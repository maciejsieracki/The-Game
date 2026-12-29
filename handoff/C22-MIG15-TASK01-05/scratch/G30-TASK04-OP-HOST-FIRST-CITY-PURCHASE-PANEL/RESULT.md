# Result — C22/MIG15/TASK04/G30/OP/HOST-FIRST-CITY-PURCHASE-PANEL/01

- Result: host adapter prepared; runtime `BLOCK` / not run.
- UTC: 2026-12-28 19:44:49 UTC.
- Adapter route: from an already-open visible city view, verify `.civ-v-w3-city-name` against the required `G30_FIRST_CITY_NAME`; verify the visible `button[data-city-exit]` is topmost and exit to map; verify the visible `.civ-hud [data-act="armia"]` is topmost and open it; then require the exact visible public panel `[data-mass-recruitment] #civ-empire-recruit-panel` and parse every visible unit card's `.erp-meta` against the explicit 12/42 total. It writes a `handoff.json` only after all guards pass. No quantity or purchase control is touched.
- Negatives: offline synthetic contract covers another city name (`BLOCK_OTHER_CITY`) and an obscured control (`BLOCK_OBSCURED_CONTROL`). It also checks correct panel metadata for 12 and rejection for 42.
- Pins: before CDP attach, the adapter verifies the four frozen build file hashes/byte counts and host Playwright 1.56.1 package SHA `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`. No private test hook or page navigation is used.
- Tests: `node --check runner.cjs` PASS; `node runner.cjs --contract-check` PASS; `attachAttempts=0`.
- Runtime: BLOCK / NOT RUN, as requested. No Chrome/WSL/Codex or host session was opened. No authenticated first-city name/city count capture was available, so host state and handoff remain unverified. Session/turn IDs: UNKNOWN.
