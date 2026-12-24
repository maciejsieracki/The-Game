# RAPORT FINAL CONTROL r1: R-CLAUDE-D6-USTAW-ADV-A-20261223

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-USTAW-ADV-A-20261223 (pozycja 4 D6), runda 1/5
GOAL: victoryMode, `off` dla miast-państw, alias `rivals` i tempo działają w silniku jak w webie (pin 07d2fbd72). GOAL niezmieniony względem 00-dispatch.md.
ZMIANY/COMMIT: HEAD 3be3ce72, baza 78785842 (merge-base zgodny). Diff: `playable.rs`, `victory.rs`, nowy `tests/p6_ustaw_adv_a.rs`, raporty runu. Allowlista zachowana; brak zmian w gra/, DTO/render, mapgen, gpu3d. Final Control nie zmienił kodu: tymczasowy probe usunięty, pliki bazowe przywrócone z kopii (sha256 zgodne), `git status` czysty.

TESTY (własne uruchomienia):
- `p6_ustaw_adv_a` na HEAD: 20/20 OK.
- Te same pliki z bazy 78785842: 11 FAILED, 9 OK. Czerwone: K2 (off), K3 (rivals, cityStatesCount), null victoryMode, moc, zapis z null i z off+pace. Zielone (kontrole): dominacja, moc_i_dominacja, nieznany tryb (baza ignoruje tryb), precedencja cityStatesCount, guard >32. Ewaluator podał 10 FAILED, Obrona 5 (inna baza 93079268); rozbieżność nie zmienia wyroku.
- Pełny `cargo test --no-fail-fast` engine na HEAD: 4851 passed, 0 failed, 2 ignored, EXIT 0.
- `cargo clippy --all-targets -- -D warnings`: EXIT 0. `rustfmt --check` (edition 2021, 3 pliki): EXIT 0. `git diff --check`: OK.
- Probe tymczasowy na HEAD (plik usunięty): `cityStatesCount:null`, `rivals:null`, `rivals:"4"`, `victoryMode:5`, `advanced:null` dają błąd deserializacji; `cityStateDifficultyOverride:null` i `victoryMode:null`+off dają OK.
- NIE_ZMIERZONO: runtime dla pól pace = null (typ String bez Option, błąd wynika z kodu playable.rs:90-96); zgodność z uruchomioną grą web.

WERDYKTY:
1. (nieznany victoryMode) ZAMKNIĘTE. `victory_mode_sanitized` i decyzja w playable.rs; web `migrateAdvanced` (newGameFlow.ts:378-390) zostawia DEFAULT. Odrzucenie legacy `victoryPowerAndDominance` przyjęte: pole żyje w prefs i jest migrowane przed params (newGameFlow.ts:455-456, main.ts:44503).
2. (victoryMode null) ZAMKNIĘTE. Testy null_* czerwone na bazie, zielone na HEAD.
3. (K4, dokumentacja tempa) NAPRAW. Brak tematu dla `wzrostLudnosciPace`, a dispatch wymaga tematu dla każdego pola bez odbiorcy. Raport błędnie wskazuje czytnik web (population-growth-tempo.ts): w gra/src nie ma wołających `applyGrowthThresholdPace`, `growthFoodThreshold` ani `growthFoodStorageCap`; `wzrostLudnosciPace` jest tylko przekazywany do `advanceCityEconomy` i tam nieczytany (turn-economy.ts:2367). Dokument B-wzrost-ludnosci-tempo twierdzi inaczej, jest nieaktualny. Poprawka: opisać brak odbiorcy po obu stronach (zgodne z web) i podać temat albo jawne „bez tematu". Trzy pozostałe linie (buildingCostPace, kosztJednostekPace, ruchSwiataPace) sprawdzone w kodzie, zgodne.
4. (rivals:NOT_IMPLEMENTED) UWAGA. Pin w fixture `pre-etap2-state.json` potwierdzony; wpis w BLOKADY z D6-7.
5. (rivals przy off) ZAMKNIĘTE. `rivals: city_states_count` (playable.rs:256); test czerwony na bazie, zielony na HEAD.
6. (gałąź nauki) ODDAL. Nauka nieosiągalna w obu wersjach: w Rust `wszystkie_tech_zbadane` i `rakieta_wystrzelona` stałe false (playable.rs:2857-2858); w web `rakietaWystrzelona` ustawiana tylko na false (playerState.ts:155, main.ts:34963), a `isNaukaVictory` zwraca wartość rakiety (victory.ts:162-166). Gałąź asertowana w tests/p6_victory.rs:272-294.
7. (własny) NAPRAW. K5 wymaga, by nieznana lub brakująca wartość zachowywała się jak w web. Null lub zły typ w polach tematu dają błąd deserializacji (probe). Web: `cityStatesCount || parseInt(String(rivals)) || default` (main.ts:44440); `migrateAdvanced` ignoruje niepasujące victoryMode (newGameFlow.ts:378-390); `params.advanced ? … : undefined` (main.ts:44503). Obrona sama odroczyła to do D6-7, ale K5 jest kryterium tego tematu. Poprawka: deserializery null→brak dla cityStatesCount, rivals, advanced, victoryMode (nie-string→default), pięciu pól pace, z testami czerwonymi na HEAD. Ryzyko praktyczne małe: Rust nie zapisuje null.
8. (własny) UWAGA. Komentarz testu `rivals_above_32_is_rejected_before_resolution` (p6_ustaw_adv_a.rs:199) nazywa regułę „web-range guard". Web nie ma progu 32 (brak takiej reguły w gra/src); reguła pochodzi z bazy (playable.rs:316). Poprawić komentarz; rozbieżność dla 33..40 leży poza suwakiem.

AGREGAT: choć jeden NAPRAW (#3, #7) → FAIL.
RUNDY: 1/5. Wyrok FAIL; kolejna runda 2/5 na tym samym ID i gałęzi.
NASTĘPNY KROK: Operator r2 (poprawki #3, #7 z testami, komentarz #8), potem Evaluator r2 i Final Control r2.
DEPLOY/PUSH: NIE WYKONANO
