# Egypt growth: live browser attempt (standalone scratch)

## Scope

Attempted a bounded browser measurement against the pinned source tree `9b1d15444b0a08234eacdf72dfbc4eab0abd854f` after FALA947. The original player save/seed is unavailable. Intended fixture was a real new game, seed 4242, normal game difficulty, player culture/religion influence `trudny`, AI `latwy`, and an Egypt/Greek matched cohort for five real turns. No product or report branch files were changed during this attempt.

## Runtime and observations

- CUA browser initialization failed twice with `the gaas-browser node_repl sandbox cannot be disabled`.
- Local Playwright with `/usr/bin/chromium` did open the Vite-served game at `http://127.0.0.1:5173/`.
- On the initial true-new-game setup, browser console confirmed the deterministic roster for seed 4242: Harappa, Sumer, Greeks, Egypt, Incas, Chinese; Stone era, normal difficulty; requested human culture influence `trudny`, AI `latwy`.
- The map-loading overlay remained visible at `3/10 · Ląd i ocean` after the new-game hook had emitted `[NewGame] Tech wcześniejszych epok` and did not clear within a 120-second cap. The same map-generation stall prevented the AI city cohort from being created.
- A second bounded try used the small two-civ `?playtest=mapa` preset and `mapQuality=low`; waiting for its two preset cities timed out at 60 seconds. The browser reported a 404 resource but no completed scenario.
- The first diagnostic accidentally called `foundFirstCity()` before the map overlay completed and only produced the human city; it was discarded as a race-contaminated setup and not treated as gameplay evidence.

## Conclusion

No live population measurement was obtained. This is an environment/harness block before a playable cohort exists, not a negative/positive game result. Do not infer that Egypt growth is or is not responsible from these attempts. Static source-level matched test results are in the Operator run report; the live measurement needs an environment where world generation finishes in a browser.
