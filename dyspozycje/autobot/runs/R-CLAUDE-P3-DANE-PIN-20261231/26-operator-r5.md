STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-P3-DANE-PIN-20261231
GOAL: Każdy plik danych JSON pinu 07d2fbd72 ma w porcie odpowiednik zgodny treścią albo udokumentowany, sprawdzony powód, dlaczego go nie potrzeba. Runda 5: wykonać dopisek D6 po rundzie 4 (a) brąz per epoka jak web, (b) zbadać 12 BRAK i ROZNI, (c) gpu3d z lavapipe; regeneracja wektorów z pinu 07d2fbd72.
Wynik rundy 5: (a) wykonane w większości (kod + econ-params + wektory q3/q5/advance; q4/q4b/q6/empirefood nie dały się wygenerować na pinie, patrz BLOKADY); (b) NIE WYKONANE (tylko wstępne liczenie odwołań); (c) wykonane, czerwone gpu3d znikły. Tabela 41 plików NIE domknięta.

ZMIANY/COMMIT (worktree /tmp/claude-0/s/681008379446/scratchpad/d6-p3dane, gałąź claude-wip/d6-p3-dane; 3 commity, bez push/merge/PR):
- 4bb3016281 brąz per epoka + econ-params:
  - rust-port/engine/data/econ-params.json: zsynchronizowany bajtowo z pinem 07d2fbd72 (`git show 07d2fbd72:gra/data/econ-params.json | cmp -` = identyczne). Usunięte ai_rush_jednostka_rezerwa_zlota i ai_rush_jednostka_max_na_ture (brak konsumenta w Rust), dodane budynek_huta_braz_epoka2/3_przepustowosc (50/75).
  - rust-port/engine/src/data/economy_society.rs: pola struktury zgodne z JSON (usunięte 2 ai_rush, dodane 2 braz). Uwaga: plik ma nagłówek "GENERATED"; edycja ręczna, generator tej struktury nie został zidentyfikowany w tej rundzie.
  - rust-port/engine/src/domain/turn_economy_resources.rs: ConverterRecipe.throughput_era_param_keys; converter_throughput_era_param_key (web converterThroughputEraParamKey, converters.ts:177-185, carry-forward); CONVERTER_FOUNDRY_ERA_RECIPE_IDS = 3 id jak w pinie (odlewnie zelaza/stali; brąz NIE jest w zbiorze, był błędnie w 6 id).
  - rust-port/engine/tests/p6_turn_econ_res_pipeline.rs: test converter_throughputs_for_era_match_web_vectors przepisany pod regułę pinu (brąz: epoka <=2 -> 50, >=3 -> 75; odlewnie zelaza/stali wprost z wektora stali); run_converter (brak osi outMult w wektorach pinu -> 1.0); outMult sprawdzany wprost; nowy test braz_production_follows_owner_era_rows (epoka 2 -> 50, epoka 3 -> 75).
  - rust-port/engine/tests/p6_turn_econ_res_vectors/pipeline.json: regeneracja generatorem gen-p6-turn-econ-res-vectors.mjs z pinu 07d2fbd72 (kopia generatora w scratch z podmienionym PIN; repo generatora nietknięte).
- 8b872415a1 wektory q3/q5/advance:
  - tests/p6_adv_q3_vectors/q3.json (gen-q3-pin23dd-kopia-z-tools.mjs, PIN podmieniony),
  - tests/p6_adv_q5_vectors/q5.json + unit_table_0..5.json (gen-p6-adv-q5-vectors.mjs z R-RUSTPORT-P6-ADVANCE-CITY-ECONOMY-Q5-Q1, PIN podmieniony),
  - tests/p6_adv_city_econ_vectors/advance.json (gen-p6-adv-city-econ-vectors.mjs, PIN podmieniony).
- b56c1223e2 poprawka fallbacku i harnessu advance:
  - converter_throughputs_for_era: wiersz epoki z fallbackiem = bazowa przepustowość receptury (web advanceCityEconomy, turn-economy.ts:2464-2487), nie 50.
  - p6_adv_city_econ_pipeline.rs: scenariusze advance dostają wiersze brązu z pinu (web webData() kasuje tylko ECON_KEYS generatora, a wierszy brązu tam nie ma); thrCases porównuje przepustowości bez kluczy #outMult (wektor ich nie niesie).

NIE COMMITOWANE: worktree ma niezcommitowaną zmianę w dyspozycje/autobot/runs/R-CLAUDE-P3-DANE-PIN-20261231/00-dispatch.md (+5 linii: "Dopisek D6 (DANE-REPIN od orkiestratora, ten sam temat)"). Nie ja ją wprowadziłem; nie dodawałem jej do commitów. Treść dopisku patrz w sekcji NASTĘPNY KROK.
Ten raport (26-operator-r5.md) zapisany w worktree; nie commitowany w tej rundzie.

TESTY (CARGO_TARGET_DIR prywatny w scratch, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0; .target usunięty po bramkach):
- rust-port/engine:
  - cargo fmt --check: OK (po cargo fmt, tylko pliki .rs tematu).
  - python3 rust-port/engine/tests/suites/generate.py --check: "OK: grupy i Cargo.toml zgodne z generatorem".
  - suite_g01 p6_* (w tym p6_turn_econ_res_pipeline i p6_adv_city_econ_pipeline): 266 passed, 0 failed.
  - Pełny cargo test --no-fail-fast (przebieg przed commitem b56c1223 i przed poprawką fallbacku): przerwany limitem czasu tła; wynik czerwonych z ukierunkowanych przebiegów po ostatnim commicie:
    - p6_adv_q4_preview::preview_pipeline_matches_running_web: CZERWONE (pin q4 nie generuje się, BLOKADA 2)
    - p6_adv_q4_pipeline::city_loop_matches_running_web, city_loop_manual_mode_matches_running_web: CZERWONE (j.w.)
    - p6_adv_q5_tick::whole_advance_city_economy_matches_running_web: CZERWONE, nowy odczyt: "plain-5 b0 pieniadz: rust=90 web=92" (wektor q5 z pinu; przed rundą 5 też czerwone)
    - p6_adv_q6_wire::game_economy_wiring_matches_running_web: CZERWONE (generator q6 nie działa na pinie, BLOKADA 2)
    - p6_empirefood_e2e::empire_food_block_matches_running_web: CZERWONE (generator empirefood nie działa na pinie, BLOKADA 2)
    - p6_repin_d2_imp::parity_city_terrain_sums_imp_bit_exact, parity_full_city_with_improvements_bit_exact: CZERWONE (generator imp niezregenerowany, pin 4bbef/edb8 w logach)
    - Razem znane czerwone w engine: 8 (w rundzie 4: 9; zloto_resolver_is_snapshot_before_drain_z_q4_3 jest zielony od tej rundy). Nowych czerwonych względem r4: 0.
    - Nie przeliczone w tej rundzie: pełny przebieg engine po ostatnim commicie (poprzedni pełny przebieg był przerwany; wszystkie suite z zmienionymi wektorami przeliczone pojedynczo).
  - p6_adv_q3_pipeline (suite_g07): 10 passed, 0 failed.
- src-tauri z VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json: cargo test --locked --no-fail-fast: 437 passed, 0 failed, 14 ignored (r4: 42 failed = GL bez sterownika Vulkan; wniosek z r4 potwierdzony: to był błąd środowiska, nie danych). Log: /tmp/claude-0/s/681008379446/scratchpad/d6-gen/tauri-r5.log
- rust-port/client: NIE przeliczone w tej rundzie (zmiany nie dotykają client/src; wynik r4: 224 passed, 0 failed).
- Tabela 41 plików: NIE aktualizowana w tej rundzie poza jednym wierszem: econ-params.json = ZGODNY (cmp identyczne z pinem). Pozostałe wiersze jak w r4 (22-operator-r4.md). Stan r4: ZGODNY 22 (+econ-params = 23), ROZNI 7 (ai-params, combat-params, ui-params treściowo; resources, society-params, tech tylko pole id), BRAK 12.

BLOKADY:
1. Brąz w ścieżce advance/preview: wiersze epoki i fallback zgodne z pinem w testach advance; NIEROZSTRZYGNIĘTE pozostaje, czy funkcja converter_throughputs_for_era (współdzielona przez preview i advance) powinna mieć fallback jak web preview (turn-economy.ts:1503, recipe.throughputFallback=50) czy jak web advance (:2484, bazowa przepustowość). Web advance: potwierdzone wektorami thrCases. Preview: nie testowane czerwono w tej rundzie (q4 nie do regeneracji). Różnica działa tylko gdy wiersze epoki są nieobecne w raw.
2. Generatory nie działają na pinie 07d2fbd72 bez zmiany harnessu (nie zmieniano w repo, bo są poza allowlistą i to osobna praca):
   - gen-q4-vectors (R-RUSTPORT-P6-ADVANCE-CITY-ECONOMY-Q4-Q1) i gen-p6-adv-q4b-preview-vectors: esbuild "anchor: oczekiwano dokładnie 1 wystąpienia ... const strataFraction" (pin 07d2fbd72 zmienił turn-economy.ts; kotwica w pluginie nie pasuje).
   - gen-q6-pin23dd-kopia-z-tools.mjs i gen-empirefood-pin23dd-kopia-z-tools.mjs: TypeError "Cannot read properties of undefined (reading 'get')" w `builtByCity.get(cityId)` (sygnatura wywołania weba zmieniona między pinami).
   - gen-imp.mts (R-RUSTPORT-REPIN-EKONOMIA-D2-Q1): nie uruchamiany w tej rundzie.
   Wymagana osobna praca: aktualizacja harnessów generatorów do pinu 07d2fbd72 albo decyzja o nowym pinie wektorów. Bez tego 4 testy (q4 x3, q6, empirefood) pozostają na starych wektorach z pinu 23dd/4bbef i nie potwierdzają danych z 07d2fbd72.
3. Czerwone p6_adv_q5_tick::whole_advance (pieniadz 90 vs 92) i p6_repin_d2_imp (2): wymagają analizy logiki portu względem weba, nie danych; nie zbadano w tej rundzie.
4. Generatory wpisują pin na sztywno (gen-p6-turn-econ-res-vectors, gen-q3/q5/q6, gen-p6-adv-*): regeneracja wymagała kopii z podmienionym PIN w scratch. Rekomendacja: parametryzować PIN w generatorach (zmiana poza allowlistą tego tematu, do decyzji orkiestratora).
5. Tabela 41: 12 BRAK i 4 ROZNI treściowo nieobjęte w tej rundzie. Wstępne odwołania w kodzie/web (grep, bez oceny wystarczalności): army-consolidation-params (web 1 / port 3), building-cards-top5 (2/0), city-administrator-params (1/0), civ-music (4/0), diplomacy-aggressor-params (1/2), diplomacy-tick-params (2/5), diplomacy-war-peace-params (4/8), siege-engine-params (1/1), tech-cards-top5 (5/0), war-allin-params (1/2), war-rules-params (4/8), war-weariness-params (3/4). Liczby nie są dowodem zgodności ani decyzją o pominięciu.
6. Dopisek orkiestratora w worktree (niezcommitowany, patrz ZMIANY): kryterium "dla tech, combat-params, econ-params, ui-params (nowa_gra.ustawienia), terrain-improvements każda różnica wobec pinu usunięta albo opisana jako świadomy dodatek portu, z testem czerwieniejącym przy rozjeździe" NIE zostało spełnione: combat-params (militia_* i militia_pop_fraction 1.0 vs 0.2 - zmiana zachowania walki, nie tylko danych) i ui-params (2 różnice) wymagają decyzji właściciela/FC; ai-params (53 różnice) nieruszone.
7. Sprzątanie: .target i katalogi robocze generatorów usunięte. Scratch d6-gen zawiera kopie generatorów z podmienionym PIN i logi (nie w repo).

RUNDY: 5/10. Zużyte rundy tematu: 5. Ostatni werdykt FC: FAIL (13-final-control-r1.md; r2-r4 bez werdyktu FC). Decyzja wymagana: TAK.

ODPOWIEDŹ NA USTALENIA FC (dopisek D6 po r4):
- a) brąz per epoka: WYKONANE w kodzie i econ-params; wektory pipeline/q3/q5/advance zregenerowane z pinu; regeneracja q4/q4b/q6/empirefood NIE WYKONANA (BLOKADA 2). Usunięcie ai_rush_*: WYKONANE w JSON i w strukturze.
- b) 12 BRAK i ROZNI (ai-params, combat-params, ui-params): NIE WYKONANE w tej rundzie (poza econ-params = ZGODNY).
- c) gpu3d z VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json: WYKONANE, 437 passed / 0 failed (src-tauri).
- Commity: porcjami, 3 commity, git add konkretnych plików, git -c user.name=Claude -c user.email=noreply@anthropic.com, trailery Co-Authored-By i Claude-Session dosłownie.

NASTĘPNY KROK: orkiestrator/FC decyduje:
(a) generatory q4/q4b/q6/empirefood/imp: aktualizacja harnessu do pinu 07d2fbd72 (osobny temat, poza allowlistą tego tematu) albo akceptacja, że te 4+2 testy zostają czerwone;
(b) fallback converter_throughputs_for_era dla preview vs advance (BLOKADA 1);
(c) combat-params militia_* i ui-params: decyzja, czy port zmienia zachowanie (osobny temat gry) czy dane pozostają świadomym odstępstwem;
(d) runda 6/10 tego samego ID: 12 BRAK + ai-params (53) + analiza whole_advance i repin_d2_imp.
Dopisek w 00-dispatch.md (worktree, niezcommitowany) traktuję jako kryterium do domknięcia w rundzie 6.

DEPLOY/PUSH: NIE WYKONANO
