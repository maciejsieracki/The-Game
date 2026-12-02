# FALA949 fresh human-play run

## Verdict

**PASS — new manual UI run completed through turn 20 with player autopilot off.** It supplies a real growth comparison, but not a causal matched-city AI audit: nearby city-state Kapua tracks Rome closely (both pop 4 at T20), while owner aggregates show several AI cities reaching pop 5–6. The read-only hook does not identify those aggregate cities or expose their growth percentages, allocations, technology completion turns, or improvement spend. Do not attribute the aggregate gap to AI behavior alone.

No product changes or pushes were made. No user save was loaded. The game used the published FALA949 bundle with SHA-256 `52220645faf63cf9edb24ff585494d9e12d4a35715203b3d1dfbb234ea3d57d1` (source publication `a063997827f7bed2082529a408fa369f571c8442`); diagnostic branch base was `f48da8df837d67563a14c32ac0c17ec5195d1baa`.

## Setup and manual choices

- Fresh seeded game, seed 949; Roman player; small map; Continents; standard speed; normal difficulty; standard AI. The in-game setup selected six civs and six city-state rivals.
- Player AI autopilot was checked through `__aiEconomyMeasure.playerAiAutopilotForTestState()` and remained `false` at every sampled turn.
- Founded Rome on the map through the UI. No automatic player pilot ran.
- Switched city rations from auto 6 to individual 5. At T4 the city UI reported +2 food/t, 11.5% total growth contribution: ration +5.5%, small city +5%, happiness +2%, civilization +1%, difficulty +1%, citizen supplies −3%.
- Left work allocation at 50% buildings / 50% empire pool. Selected Palace; UI cost 64 Work. It showed 11/64 at T4, 63/64 at T15, and was completed by T16. Palace was the one observed building; no irrigation was placed.
- Selected Agriculture in the research UI, then Woodworking. UI showed Woodworking completed by T9; after that, subsequent research advanced without a queued plan (the T20 panel showed Garncarstwo 79/160 PN, +15 PN/t, research plan 0/4). A T5 technology card showed Gospodarka wodna as eligible at 180 PN; the card described irrigation as +5 food, +2 production, +2 growth at a river. No irrigation completion or build was observed.

## Population comparison

The closest visible comparison, Kapua (a Roman city-state), was pop 1 at T4, pop 2 at T13, and pop 4 at T20. Rome was pop 1 at T4, pop 2 at T9/T13, and pop 4 at T20. These are sparse UI observations, not a full city-state turn log; they show Rome briefly ahead and then tied.

The hook’s first four non-player owner rows each represented one city in the sampled window. Their observed population totals were:

| Turn | Rome | Owner 1 | Owner 2 | Owner 3 | Owner 4 |
|---:|---:|---:|---:|---:|---:|
| 4 | 1 | 1 | 1 | 1 | 1 |
| 9 | 2 | 2 | 2 | 2 | 2 |
| 13 | 2 | 3 | 3 | 3 | 3 |
| 16 | 3 | 4 | 4 | 4 | 4 |
| 18 | 4 | 4 | 5 | 4 | 4 |
| 19 | 4 | 5 | 5 | 5 | 5 |
| 20 | 4 | 6 | 6 | 5 | 5 |

This establishes an aggregate divergence by T13 and a 1–2 citizen gap by T20, but the owner rows cannot be tied to Kapua or fixed AI city IDs. No per-AI-city growth percentage or contribution breakdown was available in the exposed hook. The only city growth percentage breakdown captured was Rome at T4.

## Economy timeline

Selected per-turn UI/hook readings are in `human-run-t1-t20.json`. Rome’s population stayed 1 through T8, rose to 2 on T9, reached 3 on T14, and reached 4 on T18. After each increase, the UI reported temporary lower food flow before it settled: +2/t before first growth, −2/t at T9 then 0/t at T10, −3/t at T14 then 0/t at T15, and −8/t from T16. Food stock reached 0 at T18; at T19 the hook flagged army food shortage with a 25% penalty while city population remained 4. Treasury flow turned negative after Palace completion/upkeep and later unit costs became visible.

At T20 Rome had population 4, food stock 0 and net food −6/t, treasury 34 with −5/t net, Work 127 with +17/t, science 79 with +15/t, clay stock 361 and +31/t net (gross +35/t, use 4/t), and timber usage 6/t with no timber production. Palace upkeep was 4 gold/t; hook fields separately reported garrison upkeep 8 and unit upkeep 8, while the top-level treasury flow reflects combined game accounting. Do not sum those fields independently without a more detailed ledger.

## Evidence and limits

- `human-run-t1-t20.json`: recorded turn checkpoints and comparison rows, including owner aggregates and selected inventories/flows.
- `t15-city-palace-63-of-64.png`: city UI at T15, Palace at 63/64 Work.
- `t20-research.png`: T20 research panel and map; Kapua and Rome are both labeled population 4, research is Garncarstwo 79/160, and the starvation notice is visible.
- The T4 UI growth breakdown was read live; it was not preserved as a screenshot.
- The hook exposes owner-level aggregates rather than per-city AI rates and build/research action history. Therefore no exact AI growth percentage, city-specific starting yield match, actual AI upgrade cost, or AI research completion timing is claimed.

## Checks

This was a live UI observation, not a code change. No test suite or product build was run. Bundle SHA-256 was rechecked after the run. No gameplay modifications were made outside the normal human UI choices listed above.
