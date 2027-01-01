STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-P3-DANE-PIN-20261231
GOAL: Każdy plik danych JSON pinu 07d2fbd72 ma w porcie odpowiednik zgodny treścią albo udokumentowany, sprawdzony powód, dlaczego go nie potrzeba.

ZMIANY/COMMIT (gałąź claude-wip/d6-p3-dane, baza rundy a94393bfcd; bez push/merge/PR):
- ab6c2d89d6 wektory q4/q4b/q4c/q6/empirefood/imp z pinu; generatory w rust-port/engine/tests/*_vectors/. Dwie różnice logiki portu naprawione jak web: redukcja korupcji obejmuje palac_ii, palac_iii i trybunal; bonus za szlaki morskie ponad pierwszy tylko dla miasta z Portem.
- f22555c9a7 przepustowość brązu: podgląd = throughputFallback (turn-economy.ts:1503), advance = baza receptury (:2484); test preview_vs_advance.
- 15897abcba combat-params i ui-params = pin; MilitiaParams::pin() i ai_siege czytają z danych; odnowa Milicji (PlayableState.militia_regen_at_turn, ustawiane w apply_outcome, czytane przez adapter; pole pomijane w zapisie, gdy puste); test w p6_d4_terrain8_state.
- 00b8932ada ai-params = pin (53 parametry, pola w AiParams); strażnik p3_dane_pin.
- 770634faee strażnik pilnuje też 5 tabel data/derived.
- a320950092 cofnięte zdublowane tłumaczenia EN, dodane przeze mnie w 15897abcba (locales/en/data.ftl bez zmian netto).
- 0db8d1ccfc militia_morale_min_margin_over_flee jako liczba całkowita (rt_combat_params).

TABELA 41 PLIKÓW
Porównanie: `git show 07d2fbd72:gra/data/<plik> | cmp - rust-port/engine/data/<plik>`. Całość: `python3 rust-port/engine/tests/p3_dane_pin/gen_manifest.py --check` i `cargo test --test suite_g09 p3_dane_pin`.

Zgodne bajtowo (26): ai-params, auto-battle-params, buildings, citizen-resource-upkeep, city-names-pools, civ-ai, civ-matrix, civ-params, civs, combat-params, counters, diplomacy-acceptance-points, diplomacy, e-start-params, econ-params, epoka-ludnosc-manpower, map-gen-params, miasto-params, power-params, terrain-combat, terrain-improvements, terrain-movement, terrain-yields, ui-params, units, wonders.

Zgodne poza świadomą warstwą id (3): resources, society-params, tech. Różnią je wyłącznie pola id dodane w porcie (ścieżki w manifest.json).

Bez pliku w data/ (12), porównanie dla tabel derived: `gen_manifest.py --check` (wartości bez kluczy _*, opis, sekcja):
| plik | powód | sprawdzenie |
|---|---|---|
| army-consolidation-params | tabela data/derived | wartości równe |
| diplomacy-aggressor-params | tabela data/derived | wartości równe |
| diplomacy-tick-params | tabela data/derived | wartości równe |
| diplomacy-war-peace-params | tabela data/derived | wartości równe |
| war-allin-params | tabela data/derived | wartości równe |
| siege-engine-params | stała SIEGE_ENGINE_UNITS_PER_MACHINE (siege_engine_build.rs) | 10 = 10 |
| war-rules-params | stałe w diplomacy_multiwar*.rs | R1 40, brąz/żelazo 40, limity 1/null/null/1, ery, ignoreR1 zgodne; próg stone web omija (war-rules-multiwar.ts, isPlayerEligibleForEraWarPool); engageRadius web zawsze podaje jawnie (komentarz war_rules_multiwar.rs, nie weryfikowałem ponownie w webie); splitArmyByWarCount nie ma stałej |
| war-weariness-params | stałe WAR_WEARINESS_PARAMS, OFFER_PARAMS, CZLOWIEK_* | porównane ręcznie, równe |
| city-administrator-params | port nie ma logiki administratora (web game/city-administrator.ts) | brak wartości w kodzie (grep) |
| building-cards-top5 | tylko karty UI (web ui/entityCards/buildingAdapter.ts); src-tauri/frontend-v2/src/ui/entityCards importuje go z nieistniejącego frontend-v2/data/ | pozycja do rejestru (montaż kart) |
| tech-cards-top5 | tylko karty i panele UI (web technologyAdapter.ts, cityPanel.ts) | pozycja do rejestru jak wyżej |
| civ-music | dźwięk (web audio/civMusic.ts); port nie ma audio | pominięty |

Stałe w war-rules, war-weariness i siege-engine nie są objęte strażnikiem.

PARAMETRY DANYCH BEZ LOGIKI W PORCIE (pozycje do rejestru):
- sklad_armii_* (45 kluczy): brak portu web game/ai-army-composition.ts (:66-68).
- propozycja_wymiany_surowcow_cooldown_tur: web game/ai.ts:6207; port ma tylko klucz cooldownu, nie ma propozycji AI.
- tury_do_pokoju_po_prosbie: wartość 2 nadal literałem w diplomacy_ai_forced_peace.rs (równa danym). Klucze ai_wojna_armia_szuka_armii_* port czyta już z pliku.
- ui-params auto_build_enabled, fog_reveal_key_f, player_epoch_war: dane są w katalogu, ale StartGameParams ich nie przyjmuje. NIE spełnia to zdania z poz. 65 „wartości z kreatora mają dojść do silnika”. Playable nie wykonuje auto-budowy, a frontend-v2 oznacza player_epoch_war i auto_build_enabled jako nieobsługiwane. Pozycja do rejestru (D2/D5 + silnik).

GENERATORY (PIN na sztywno 07d2fbd72): gen_q4.mjs, gen_q4b.mjs, gen_q6.mjs, gen_empirefood.mjs uruchamiane `node <gen> <REPO> <WORK> <esbuild/lib/main.js> <OUT>`; gen-imp.mts wymaga kopii do gra/src/game z czystego git archive pinu i loader hooks z R-RUSTPORT-REPIN-EKONOMIA-D2-Q1/logs.
Zmiany harnessu względem starych kopii: kotwica strataFraction; computeSeaTradeBonusIncomeByCity dostaje mapę budynków; popCap dostaje flagę spichlerz_ii (jak main.ts). Sklejka main.ts w q6/empirefood jest przepisana ręcznie i nie obejmuje refreshCityAdministrators ani przepływu surowców szlakami; tych dwóch rzeczy wektory nie sprawdzają.

TESTY (prywatny CARGO_TARGET_DIR, usuwany po etapach; CARGO_INCREMENTAL=0, DEV_DEBUG=0, TEST_DEBUG=0):
- Przed rundą (wg r5): engine 8 czerwonych (q4 x3, q5_tick, q6, empirefood, imp x2).
- rust-port/engine `cargo test --no-fail-fast`: 5953 passed, 1 failed (rt_combat_params), 10 ignored. Po poprawce 0db8d1ccfc powtórzony tylko suite_g06: 513 passed, 0 failed. Pełny przebieg po tej poprawce NIE był powtórzony; cargo clippy --all-targets po niej czysto.
- cargo fmt --check: OK. suites/generate.py --check: OK.
- rust-port/client: 293 passed, 0 failed.
- src-tauri (VK_ICD_FILENAMES=lavapipe), cargo test --locked: 437 passed, 0 failed, 14 ignored.
- frontend-v2, node --test (101 plików *.test.mjs): 975 testów, 967 pass, 1 fail: perf-report-pl-en „PL: header, pl-PL date and build stamp” (regex wymaga dwucyfrowego dnia, dziś 1.01.2027). Temat nie zmienia frontendu.
- Strażnik czerwienieje: po zmianie tech.json i combat-params.json (militia_pop_fraction 0.2) test p3_dane_pin = FAIL; pliki przywrócone.

BLOKADY: brak. Do decyzji/rejestru: pozycje wyżej.
UWAGI DLA FC: nowe pole stanu militiaRegenAtTurn (DTO/zapis, tylko gdy niepuste); zmiana locales poza allowlistą cofnięta (netto zero).
RUNDY: 6/10.
NASTĘPNY KROK: Evaluator i Final Control; potem integracja z wip.
DEPLOY/PUSH: NIE WYKONANO
