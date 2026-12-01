# Evaluator #241 — manual menu save/load at turns 3 and 10

**Verdict: PASS WITH NOTES** for the scoped production-menu round-trip at T3 and T10. This verdict does not close the broader SAVEMAT matrix or the other #241 hunger/resource cases.

## Independent checks

- Read the archived operator report, JSON, runner, and all five screenshots at commit `8750d6f03a5c78a3a564dd7df9ef49383442d8f4` (`codex/test-zapisu-menu-241`).
- Independently hashed the locally available pinned HTML bundle: `98c23918d14ab05b4eb5c3da903ef7c0a124a2817b76955e9b07f837e11c9d1e`, matching the runner's required SHA-256 and the report's FALA947 archive reference `3592610e`.
- Reviewed the runner: saving opens the production pause menu and save dialog, fills the manual slot name, clicks `Zapisz`, and requires the success toast. Loading opens the production load dialog, confirms the named row is listed, clicks that specific row and `Wczytaj`, requires the load toast and expected turn, then deep-compares the recorded state fixture.
- JSON records both round trips. T3 was saved, advanced to T6, and restored to `{turn:3,cities:9,units:12,playerCities:1,awaitingFirstCity:false}`. T10 was saved, advanced to T11, and restored to `{turn:10,cities:9,units:23,playerCities:1,awaitingFirstCity:false}`. Both named manual slots appear in the production load lists. Screenshots corroborate the paused menu and post-load game screens at both turns.
- Result records `PASS`, no page errors, and no unexpected 404s. The archived T3/T10 attempt note says one earlier harness run stopped at the welcome-card timeout before advancement; the retry used the longer timeout and completed.

## Notes and limits

- I reviewed the durable artifacts and re-hashed the bundle; I did not independently rerun the browser scenario.
- The five-field fixture demonstrates selected state restoration, not byte-for-byte equivalence of the entire serialized save or every game subsystem. Start-game/first-city test hooks set up the fixture; turn advancement calls the engine end-turn path. Menu save, slot selection, and load are exercised through the production UI.
- Evidence supports only the T3/T10 manual-slot scope. It is not evidence that all save compatibility, autosave rotation, or hunger-specific #241 cases pass.

No product files were changed.
