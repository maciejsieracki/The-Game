# RESULT — TASK04 city founding path

## Verdict

PASS for offline rule inspection and a read-only UI observation validator. LIVE execution remains BLOCKED in this environment: this worker was explicitly limited to offline work with no Chrome/game runtime and may not manipulate game state, saves, or IndexedDB. Therefore neither the current map's legal-site exhaustion nor actual completion at 12/42 is claimed.

## Findings

Pinned basis: frozen source tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`, built artifact `scratch/host-task14-cfbe3ae0-02`. Source blob pins: `cities.ts` `52d484fd2f3144afb430159f30fd4557c5b6ce7b`; `city-founding.ts` `77e5198fc0a153975355b69baaf2fe77f89bbd1d`; frozen `main.ts` `f12b03f9613eb4487666a18c196b63fa9589b14c`; `generator.ts` `ca69f3bf7604953c7e3bc570b066ba702083c2bc`; `miasto-params.json` `8157d5955b8c1480e11bad73787a5981f875373c`.

The rules validate map membership, dry land, non-mountain terrain, city spacing, territory, and an owner/era cap of `cityLimitBase + 5*(era-1)`. Default base is 10, configurable in game setup. Default city distance is 4; city-state founding uses 3. First player city is free. Subsequent founding costs 20 Pracy and 1 population, from a qualifying source city with population ≥2. The source city retains at least 1 population. Map presets reach 672×476 grid cells (`superogromny`), but that is not the number of legal city sites. No global fixed cap at 12 or 42 appears in the frozen code.

The controller validator uses visible-UI adapter observations only and checks exactly one city added, target 12/42, affordability block, and unchanged count. Host UI procedure and evidence limitations are in `HOST-INSTRUCTIONS.md`.

## Verification

Ran `node scratch/G39-TASK04-OP-CITY-FOUNDING-PATH-01/city-founding-path.test.cjs` → `PASS: shortage blocked; no-count-increase detected; 12 and 42 targets validated.` Tests use mocked observations, not the game runtime.

## Artifact pins

- `city-founding-path.cjs` — 2740 bytes — SHA-256 `2ab2ddd8efe3cb507bc645685ef36f75e3efdec9b9b509e0908e29d7b1f79a23`
- `city-founding-path.test.cjs` — 1394 bytes — SHA-256 `fbab85836ead36407af7a5b7e7fcab7aef3f082a2ec25375ca4bb2b8a523f03b`
- `HOST-INSTRUCTIONS.md` — 3491 bytes — SHA-256 `22f697b2beae3d26fe494a32afc222bbf6cb09077c0b70f323a6946d0bf80683`

This report is excluded from its own artifact list to avoid a self-referential hash.
