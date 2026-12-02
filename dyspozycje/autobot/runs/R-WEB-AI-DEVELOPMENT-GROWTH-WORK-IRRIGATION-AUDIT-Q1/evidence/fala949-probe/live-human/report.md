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

## Supplement: local diagnostic run through T11

A second fresh FALA949 game was run on the local test build based on `c43bb3b279115395fd41adaa9c7f0f7174e213a2`. The build added a read-only mirror of the exact per-city rows returned by `applyPostCentralPopulationGrowth`, plus owner Work pools, science pools/targets/completed technologies, buildings, ration levels, and irrigation. The mirror was read after each turn; no test hook that changes civs or game state was called. Published bundle remained untouched. The local bundle SHA-256 is `dc22f93094de23f0fd0a53196bde5477e913122c49beb8bec0fd7deedc137545`.

The game was seeded FALA949 on a small map at normal difficulty and standard speed. `playerAutopilot` was `false` on every snapshot. I founded Rome through the UI, queued Palace (UI cost 64 Work), changed its rations to individual level 4, and left work allocation and research selection at their defaults. The default Rome research target was Woodworking; no research change was made in this diagnostic run. The AI remained active. This differs from the earlier published-bundle T1–T20 run, which used individual rations 5 and manually selected research.

At T2 both Rome and a major-AI city were pop 1 and fed. Rome's exact row was 13.5% growth (ration +4.5, small city +5, happiness +3, civilization +1, player difficulty +1, citizen supplies −1), production/ration 8/8 and food balance 0. China's major-AI city (owner 15) was 14.5% (ration +5.5, small city +5, happiness +3, civ +2, difficulty 0, supplies −1), production/ration 10/10 and balance 0. At T8 Rome was still pop 1 with fractional buffer .925 and 12.5% growth; that AI city had reached pop 2 with buffer .06 and 16% growth. By T11 both were pop 2; Rome was at 10.5%, production/ration 13/12 and balance +1, while the AI city was at 14%, production/ration 23/22 and balance +1. This is a descriptive divergence, not a matched causal comparison: the AI city was a different civilization on a different map site and had a higher ration level and civ growth bonus. The nearest major AI city to Rome by hex distance was owner 1 at distance 22; its population matched Rome at the sampled T9 and T11 checkpoints. The closest non-player city by coordinates was a Roman `defensive-copy` owner, not a major AI.

The AI console log recorded 132 purchase events over the captured T1–T11 chronology. Technology buys were 98 × 20 science = 1,960 science: Woodworking 41, Agriculture 36, Hunting 15, Animal Husbandry 6. Land improvement purchases were 34 × 20/25 Work = 690 Work: 32 Farms at 20 Work each and 2 Sawmills at 25 Work each. These costs come directly from the AI purchase messages (`Zbadano` / `Ulepszenie`), not inferred from pool deltas. The snapshot also records current AI science pools, targets and completed-tech sets per owner. The event logger's turn field is unavailable (it serialized a pending `page.evaluate` promise), so no purchase is attributed to an exact turn. An AI Palace is present in owner 15's city by T9, but the AI console did not emit its construction cost; no exact AI Palace spend is claimed. No irrigation was present in any snapshot through T11.

The earlier first instrumentation attempt stopped at T2 because the newly added per-city mirror was scoped incorrectly and produced `ReferenceError: growthAuditLastRowsByCity is not defined`. The local test-only hook was corrected to store that mirror on `window`, rebuilt, and the fresh `diagnostic-run-fixed` captured valid per-city growth rows for T2–T11. This did not touch the published bundle or user saves. No test suite was run; the local diagnostic Vite build succeeded. No commit or push was made.

Evidence for this supplement is in `diagnostic-run-fixed/`: `telemetry.jsonl` contains the per-turn snapshots; `ai-events.jsonl` preserves the cost-bearing AI messages; `diagnostic-summary.json` gives the normalized comparison and event totals; `local-diagnostic.patch` and `vite-build.log` record the local instrumentation/build; screenshots document the UI setup. Checksums: telemetry `e20c8d80391bf8062c4594d7cec22a243e40234e5d424824436e6a4d4cbd0ce5`; AI events `0db3ac7e7441db11e8515b6a43608773ba2912883755bc73e0d825d176d5d46f`; summary `0551fa5a6675fad28568128a65b4cd830481c0a947ce1d088c992b69ea7fc98e`; patch `6bebc71be04f51aa7e3e82dbcf2da85ecd507c82184fb7ebe77b371450deba27`.
