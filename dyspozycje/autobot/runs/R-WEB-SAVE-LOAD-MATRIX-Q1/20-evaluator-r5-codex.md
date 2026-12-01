STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-MATRIX-Q1 (SAVEMAT r5)
GOAL: Meet r5 dispatch acceptance on the maximum configuration: byte-exact raw A==A' for at least 10 consecutive post-save turns on seeds 4242 and 7; one production UI save/load click path with at least 6 post-load turns; and post-load render evidence with state/render/scene measurements.
ZAKRES/BAZA: Independently reviewed r5 dispatch, operator report, source/test diffs, run JSON/logs and preserved render against `origin/main` base `2f2b1a52`; candidate branch `codex/savemat-r5` at `c7b6ace073e02b8d0fdc8daeb1025a593f62ca36` (remote readback matched at evaluation time). Scope was limited to the dispatch allowlist and its evidence. No live browser rerun.

## Werdykt względem kryteriów

1. **Raw A==A' / 10 tur / seed 4242 — FAIL.** A2 and A3 independently reached turns 4–13 (10 turns) on the same build and seed, but the byte-exact comparator reports `byteExactRawSnapshotTurns=0/10` and `byteExactRawUnitsCitiesTurns=0/10`; only canonical unit/city output matches 10/10. The first raw differences include generated `stackGroupId` values and `meta.savedAt`. Evidence: `dane/r5/A2-A3-max-4242-raw-compare.json`; source states retained separately as `A2-max-4242-raw-state.json` and `A3-max-4242-raw-state.json`.
2. **Raw A==A' / 10 tur / seed 7 — NOT MET.** No r5 A/A' pair or byte-exact comparison for seed 7 is present. Prior rounds do not replace r5's current-base acceptance.
3. **Production UI flow / >=6 post-load turns — NOT MET.** The max-config click-path attempt saved at t3 and advanced dirty turns, but the load dialog exposed no save row and timed out before a completed comparison (`UI-max-4242-k6-attempt2-failure.log`). The successful diagnostic UI flow used reduced setup (`rivals=1`, `civTypes=4`) and completed only one post-load turn; its A comparison failed. It proves the menu/save/load click path and render capture work in that reduced setup, but does not meet either the max-setup or six-turn threshold. Evidence: `UI-diagnostic-rivals1.json`; `UI-max-4242-k6-attempt2-failure.log`.
4. **Post-load render and measurements — PASS for this criterion.** The loaded max-save screenshot and JSON record are present. At save turn 3: state 20,160 hexes, 141 cities, 52 units; renderer 273 calls, 1,309,546 triangles, 0 points, 48 lines; canvas 1280x800; scene census 141 city models, 5 unit tokens, 7,777 scene objects, 4,791 meshes, 30 instanced meshes. The census is registered scene objects, not visible/rasterized entities. There were no page errors; the two console 404s are favicon requests. Evidence: `B-max-4242-after-load-render.json`, `B-max-4242-after-load.png`.
5. **Six-turn B pause-load continuity — PASS-WITH-NOTES, additional evidence only.** Loading the max A2 save into a fresh setup with `rivals=1`, `civTypes=4` produced exact A matches on t4–t9 (6/6), `rebuild=false`, `mapDiffers=true`, and no page errors. This establishes one pause-load path for the max save under a lighter startup; it is not the requested max-setup production UI flow, and does not cure raw A/A' inequality. Evidence: `B-diagnostic-maxsave-rivals1-k6.json`.

## Zakres i jakość dowodu

- Commit `c7b6ace` adds evidence and the operator report; this evaluator found no out-of-allowlist game behavior/data change. The allowed `main.ts` change is described as a read-only `civTest` scene-census hook. The operator records a successful typecheck, syntax checks for the runners, and successful builds at `e06f7140` / the census build. These do not substitute for unmet matrix cells.
- Existing evidence is legible and source runs are retained, but acceptance is conjunctive. Passing canonical comparisons or B pause-load cannot be reported as passing raw A/A' or the production UI threshold.
- No separate reproduction was run: the long live runs and one-Chromium slot are not necessary to establish failure because preserved comparison JSON directly records unequal bytes and missing cells.

## Zarzuty wymagające odpowiedzi

1. Provide a seed-4242 fix or documented owner-approved adjustment to the strict byte-exact criterion; current evidence misses 10/10 at every compared turn.
2. Preserve A/A' raw byte-exact evidence for seed 7 on the stated build/base, or record the cell as unavailable and obtain an explicit acceptance change.
3. Produce one production max-config UI click path with at least six post-load turns and a valid same-config comparison; reduced-setup one-turn diagnostic and the max UI timeout are insufficient.

`OBRONA: WYMAGANA — trzy konkretne zarzuty powyżej. Obrona nie może zmienić dispatchu; zmiana AC wymaga decyzji właściciela.`

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-MATRIX-Q1 (SAVEMAT r5)
GOAL: Kompletna akceptacja macierzy zapisu/odczytu r5 wg `00-dispatch-r5.md`.
ZMIANY/COMMIT: wyłącznie raport Evaluatora `20-evaluator-r5-codex.md`, commit do gałęzi WIP; brak zmian w kodzie gry przez Evaluatora.
TESTY: Readback statycznych artefaktów JSON/PNG/logów oraz porównanie kryterium z dyspozycją; niezależnych długich pomiarów przeglądarkowych nie powtarzano.
BLOKADY: Nierówne surowe bajty A/A' dla seed 4242; brak A/A' seed 7; brak produkcyjnego UI >=6 tur po wczytaniu na maksymalnej konfiguracji. Długi runtime i ograniczona liczba slotów przeglądarki ograniczyły pokrycie Operatora.
RUNDY: 5/5; poprzedni r4 Evaluator FAIL (`341250820`). Bieżący FAIL wyczerpuje zwykły limit pięciu rund.
NASTĘPNY KROK: Niezależna Obrona może odpowiedzieć na powyższe zarzuty wyłącznie w obecnych AC. Po piątej rundzie nie uruchamiać kolejnego zwykłego cyklu. Dalsza próba wymaga jawnej decyzji orkiestratora/właściciela zgodnie z C-053; alternatywnie zatrzymać ID z tym nierozwiązanym FAIL-em.
DEPLOY: NIE WYKONANO. PUSH: wyłącznie raport na gałęzi WIP; remote readback wymagany po pushu.
