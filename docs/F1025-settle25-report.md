# F1025 #14 — AI city founding near inland lakes

## Scope and evidence boundary

Operator F1025-settle25 inspected commit `b0d913a563311c844318e72518103894f2538898` read-only (tree `cbab3b8e60aa9963ab05f35e4cbb2615b7854e92`). The source path was analyzed without gameplay-code changes. The inherited record does not contain qualifying lake-settlement campaign evidence: `GOALS-F1020.md` requests AI settlement and real fleet production near lakes and oceans; `PRZEJECIE-C22.md` says the settlement save/entry was unconfirmed and explicitly classifies 14/14 as isolated. The lake R1 evaluator likewise says its fixtures are not a normal game founding or full game path. Those records remain source/test evidence only.

## F1024 decision path

`gra/src/game/ai.ts` has no lake/ocean term in `hexCityScore`. It scores land terrain yields, a river on the candidate hex, resource overlays/deficits, enemy-city distance, then planner-level cluster and polar adjustments. `findCityFoundingHex` skips `morze`, `plytkie_morze`, and `gory`; it does not skip a land hex because it is beside inland water. Thus a lakeshore tile can be selected, but the inspected score does not reward lake adjacency or open-ocean adjacency. The `freshwater.ts` lake helpers classify fresh-water access; the founding score does not call them.

`planCityFounding` applies affordability, consolidation/expansion gates, min distance, own-territory reach, and `canFoundCity`, then emits `foundCityAt`. `main.ts` rechecks affordability and territory/city-limit rules before the command creates a city. A planned command alone is not proof that the campaign founded a city.

## Coordinated campaign evidence

The shared F1024 real campaign `hard/11` was observed through normal end-turns with instrumented readback. Its 31 snapshots cover turns 1–31 and record 112 accepted AI `foundCityAt` effects; 24 resulting cities had ocean adjacency and 0 had lake adjacency. Each accepted event had an adjacent-water classification. This verifies ordinary AI founding events and ocean adjacency for that campaign; it does not establish lake settlement because no lakeshore founding was observed. Evidence is archived with the coordinated fleet25 campaign artifacts.

A separate real `hard/22` campaign had 20,160 map hexes and `lakeHexCount=0` on its per-turn snapshots. Its player start was not open-ocean adjacent. It therefore cannot answer #14. Evidence is archived with the coordinated fleet25 campaign artifacts.

## Generator-only candidate screening

A browser-only harness imported production `mapGenAsync.ts` through Vite and ran its inline gen-worker route with Chromium sandbox enabled, no extra launch args, and a WebGL guard. The valid Mały-map inputs were 108×74, `kontynenty`, 30% land, medium world density/detail, hard, 15 civ types, 2 city-states, villages enabled, river generation on at `main+medium`. The seed33 request was captured as `{seed:33, rozmiar:"maly", typ:"kontynenty", genOpts:{worldDensity:{resources:"medium",rivers:"medium",desert:"medium",forest:"medium",relief:"medium"},worldDetail:"medium",mapSizeMenuLabel:"Mały",landFraction:0.3,difficulty:"hard",civTypesCount:15,cityStatesCount:2,villageRewardsEnabled:true},riverGenEnabled:true,riverGenPhase:"main+medium"}`.

The corrected worker screen found no single seed among 33, 77, 88, 99, 15, and 57 with both AI reachable lake-shore tiles and a legal radius-5 open-ocean player first-city tile. Seed33 had zero lakes and zero coastal candidates; its planned player start `(81,17)` matches the real campaign’s player city. Seed77 had 3 lake hexes, 8 AI-reachable lake-shore candidates, and no player ocean candidate. Seed88 had 5 lake hexes, 10 AI-reachable lake-shore candidates, and no player ocean candidate. Seed99 had 0 lakes and 6 player ocean candidates; seed15 had 0 lakes and 7 player ocean candidates; seed57 had 0 lakes and 6 player ocean candidates. The candidate screen uses production start-plan data and checks land terrain, minimum spacing from planned cities, and radius 5; it does not execute `tryFoundPlayerCityAt` or AI turns.

A previous screen batch was disqualified: it passed the invalid world type spelling `kontinenty`, while production uses `kontynenty`. Its results are retained privately only to document the invalid input and must not be used as evidence. Corrected screen output records worker request payloads and pre-start map fingerprints; the seed33 live campaign output does not retain raw map tuples, so a terrain-only campaign fingerprint could not be recomputed after city placement.

## Real Mały campaign observations

The Hard Mały seed33 campaign completed 20 end-turn transitions and stopped at the runner’s player NNS gate. Readback shows map seed 33, 7,992 hexes, 0 lake hexes, and 22 accepted AI foundings across snapshots T1–T21: six ocean-adjacent, 15 river-only, and one inland. None was lake-adjacent. The player city spawned at `(81,17)`, matching the corrected generator start plan. This campaign provides negative evidence for seed33 only.

The separate Hard Mały seed88 campaign completed 50 end-turn transitions and 51 snapshots, turns 1–51. Runtime readback shows map seed 88, 7,992 hexes, fingerprint `712df3b9828d2029444b2784cca680c723c1de7fae1a83393fb7c838b0eb0fff`, and exactly five lake hexes at every snapshot. Its 90 accepted AI `foundCityAt` effects classify as 1 lake-adjacent, 36 ocean-adjacent, 47 river-adjacent, and 6 inland; categories prioritize lake, then ocean, then river, then inland.

The lake event occurred on turn 22: AI owner 16 founded Adab (`city81`) at `(50,40)` on hills. The event readback listed three adjacent lake hexes `(49,40)`, `(50,41)`, and `(49,41)`. The same-turn city snapshot confirms all three as lake, with `riverAdjacent=false` and `portAccess=false`. This is direct campaign evidence that the organic AI found a city beside an inland lake. It does not imply the city has a naval port or that lake adjacency was a scoring bonus; source inspection shows no lake term in the city score.

## Node checks on F1024 source

- `node gra/tools/ai-city-yield-test.cjs` — 42 PASS, 0 FAIL. Uses the real `terrain-yields.json` with production `hexCityScore`; it confirms current land yield and river scoring. It is an isolated function check, not an AI campaign.
- `node gra/tools/ai-founding-territory-test.cjs` — 29 passed, 0 failed. Exercises production `planCityFounding` and source guard checks with test fixtures. It confirms the territorial decision path and river preference, but contains no lake scenario and is not gameplay evidence.

Neither script starts a campaign, creates a save, uses seed 4242, reruns the accepted 14/14 lake harness, or establishes where a live AI founded a city.

## Source pins

- `gra/src/game/ai.ts`: SHA-256 `a4181018f91ec13bbb03a5be067a1fd7e7c8b672c29669c66a893dd4e7d98735`
- `gra/src/map/freshwater.ts`: SHA-256 `04bde17411b95cbd0ccdc77cbf2c0c840a238ff2e2770ce8dbfac066be95113b`
- `gra/data/ai-params.json`: SHA-256 `17de34b7f89f8ce118d2247b8772b6173ea468c1e04f2e4b2ee9edd2cce29a9a`
- `gra/data/terrain-yields.json`: SHA-256 `5272166f8e2d737bd2ad33357459aef3de356a14ad4e1db0e472b2e48dd3c90c`

## Current status

Source decision path: inspected. Node function/planner checks: PASS within their fixture scope. Real seed88 campaign confirms one organic AI lake-adjacent founding among 90 accepted foundings, with five live lake hexes at all 51 snapshots. Seed33 had no lakes and no lake-adjacent founding; seed22 had no lakes. Corrected generator-only screening remains candidate planning evidence, not gameplay proof.
