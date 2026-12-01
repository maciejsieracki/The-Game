# Operator #241 — production-menu save/load at turns 3 and 10

**Result: PASS** on the FALA947 artifact archived with commit reference `3592610e`.

- Bundle SHA-256: `98c23918d14ab05b4eb5c3da903ef7c0a124a2817b76955e9b07f837e11c9d1e`.
- Setup used `?civTest=1`, start-game hook, and first-city hook. Menu save/load interactions used the actual game menu and dialogs.
- T3: saved `Q241 tura 3` through `MENU → Zapisz grę`; toast reported save at turn 3. Advanced to T6; the production load dialog listed the slot; clicked it. Toast confirmed load at T3. State matched the T3 fixture exactly: turn 3, 9 world cities, 12 units, 1 player city, `awaitingFirstCity=false`.
- T10: continued from the restored T3 save, reached T10, saved `Q241 tura 10` through the menu, advanced to T11, then loaded the manual T10 slot through the menu. Toast confirmed load at T10. State matched exactly: turn 10, 9 world cities, 23 units, 1 player city, `awaitingFirstCity=false`.
- The load list also contained the expected per-turn autosaves (default interval 1); both manual slots remained visible among them.
- Zero page errors and zero unexpected asset 404s. The optional audio pack files returned 404 earlier in the T1 run only; not seen as a save/load failure.
- One preliminary harness attempt stopped before turn advancement because it used a 5-second welcome-card click timeout. I raised this to 30 seconds; the full retry passed. No product code changed.

Artifacts in this directory: `result.json` and screenshots `00-capital-before-progression.png`, `save-Q241-tura-3.png`, `loaded-Q241-tura-3.png`, `save-Q241-tura-10.png`, `loaded-Q241-tura-10.png`. Harness: `menu-test-t3-t10.cjs` (original runner, relies on the recorded local Playwright and release-bundle paths). This test script advances turns through the existing test hook, which calls the game's real end-turn path; save/load are through production UI.
