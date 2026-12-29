# Host instructions — TASK04 city founding

Basis: frozen source tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`; prepared build `scratch/host-task14-cfbe3ae0-02`. Offline operator deliverables only. This folder contains a read-only validator, not a game controller.

## Founding rules found in the frozen code

- `gra/src/game/cities.ts`: `canFoundCity` requires an existing map hex; rejects water, mountains, insufficient distance, out-of-territory placement, and an exhausted owner/era limit. `MIN_CITY_DISTANCE` is read from `miasto-params.json` (4 hexes in this snapshot); city-state founding has a 3-hex threshold.
- `cityFoundingLimitState`: owner-founded cities count against `cityLimitBase + (era - 1) * 5`. Main defaults the base to 10, with a game setup override. This is a per-era rules cap, not a map-size count cap.
- `gra/src/game/city-founding.ts`: first player city is free. Later cities cost 20 Pracy and 1 population, drawn from an eligible largest player city with population at least 2; at least 1 population remains. The UI affordability check is before founding.
- `gra/src/main.ts` in the frozen tree: founding mode is opened from the build UI; clicking a legal map hex runs the validation, affordability check, creates the city, finalizes it and refreshes the map/HUD. The later count must be observed in the visible UI.
- `gra/src/map/generator.ts`: named map presets include `ogromny` at 336×238 and `superogromny` at 672×476 (~319,872 grid cells). These are grid dimensions, not a guaranteed number of legal city sites. Terrain, starting territories, spacing, and current cities reduce usable sites. No hard global cap of 12 or 42 cities was found.

## UI procedure for the authorized host

1. On the intended live game page, note the visible player city count and active era. Do not use DevTools, console, save import/export, storage APIs, or database access.
2. Open the normal build/production UI and choose **Załóż miasto**. Read the visible affordability/status text first. For a subsequent city, confirm at least 20 Pracy and an eligible source city (population ≥2). If unavailable, record the displayed reason and stop; do not alter resources.
3. Use only a highlighted/legal land hex that is outside the minimum spacing from every city and inside the player's permitted territory. Click once. If rejected, record the visible reason; do not retry by changing underlying state.
4. Observe the city count in the normal HUD/list after the UI settles. Capture before/after count and the visible target (12 or 42). Run `node city-founding-path.test.cjs` for helper self-checks; a host adapter may use `runUiFoundingPath` only when its `observe`, `checkAffordance`, and `performUiSteps` are implemented as visible-UI operations.
5. Accept only `INCREASE_CONFIRMED` or `TARGET_REACHED`. `BLOCKED_RESOURCE` and `NO_COUNT_INCREASE` are negative outcomes. A count above the target is reported as met/exceeded, not exact completion.

## Limit and evidence boundary

The actual maximum for a particular game cannot be inferred from map dimensions alone or demonstrated from static source. The build has no fixed 12/42 cap; reachability depends on current map and rules state. A concrete actual-map limit requires host observation of no eligible legal land hexes or the active city limit being exhausted. No live UI run was performed from this offline sandbox, so this package does not claim that 12 or 42 was reached or that a specific map was exhausted.
