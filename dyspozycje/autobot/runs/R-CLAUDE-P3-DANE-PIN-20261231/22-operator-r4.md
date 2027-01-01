STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-P3-DANE-PIN-20261231
GOAL: Każdy plik danych JSON pinu 07d2fbd72 ma w porcie odpowiednik zgodny treścią albo udokumentowany, sprawdzony powód, dlaczego go nie potrzeba. Runda 4: scalić najświeższy origin/rust-port-wip/civ3-claude-20261220 (tests/suites: theirs + generate.py), naprawić czerwone testy przez regenerację wektorów z weba, domknąć tabelę 41 plików. Wynik: scalenie wykonane; czerwone testy NIE naprawione (wymagają zmiany kodu, patrz BLOKADY); tabela nadal niepełna.

ZMIANY/COMMIT:
- Commit rundy 4: 725f892ea7 (gałąź claude-wip/d6-p3-dane, worktree /tmp/claude-0/s/681008379446/scratchpad/d6-p3dane). Treść: scalenie origin/rust-port-wip/civ3-claude-20261220 (SHA 36f4f1b09d). Scalenie automatyczne, bez konfliktów. rust-port/engine/tests/suites/ identyczne z origin (`git diff --stat origin/rust-port-wip/civ3-claude-20261220 -- rust-port/engine/tests/suites` puste). Scalenie nie dotyka gra/ (0 plików w gra/).
- Brak nowych zmian danych ani wektorów w tej rundzie. Nie regenerowano wektorów (patrz BLOKADY 1-2). Nie zmieniano testów, asercji ani generatorów.
- Raport: ten plik, commit osobny.
- Ustalenie 1 FC (przeczytano 18-operator-r3.md i dopisek D6 w dispatchu): wykonano scalenie. Regeneracja: NIE WYKONANO dla zestawów czerwonych, z powodu BLOKAD 1-2.

TESTY (pomiary na commicie 725f892ea7):
- cargo fmt --check: rust-port/engine exit 0, rust-port/client exit 0, src-tauri exit 0.
- python3 rust-port/engine/tests/suites/generate.py --check: "OK: grupy i Cargo.toml zgodne z generatorem", exit 0.
- cargo test --locked --no-fail-fast, rust-port/engine: 5941 passed, 9 failed (suma po wszystkich binarkach i doctestach, log: /tmp/claude-0/s/681008379446/scratchpad/d6-p3dane-engine-r4.log). Czerwone (te same 9 co w rundzie 3):
  - p6_adv_q6_wire::game_economy_wiring_matches_running_web
  - p6_adv_q4_preview::preview_pipeline_matches_running_web
  - p6_adv_q5_tick::zloto_resolver_is_snapshot_before_drain_z_q4_3
  - p6_adv_q5_tick::whole_advance_city_economy_matches_running_web
  - p6_empirefood_e2e::empire_food_block_matches_running_web
  - p6_repin_d2_imp::parity_city_terrain_sums_imp_bit_exact
  - p6_repin_d2_imp::parity_full_city_with_improvements_bit_exact
  - p6_adv_q4_pipeline::city_loop_manual_mode_matches_running_web
  - p6_adv_q4_pipeline::city_loop_matches_running_web
- cargo test --locked --no-fail-fast, rust-port/client: 224 passed, 0 failed (log: /tmp/claude-0/s/681008379446/scratchpad/d6-p3dane-client-r4.log).
- cargo test --locked --no-fail-fast, src-tauri: 395 passed, 42 failed, 14 ignored (log: /tmp/claude-0/s/681008379446/scratchpad/d6-p3dane-tauri-r4.log). Wszystkie 42 to testy gpu3d (battle_camera, build_ghost, e2e_tests, map_ui_tests, plate_pick, recovery, resize_leak_tests, runtime, scene, siege_tests). Przyczyna z komunikatów: wgpu-30.0.1 "Validation Error ... WGSL `textureLoad` from depth textures is not supported in GLSL" (backend GL w sandboxie, bez prawdziwego GPU). To jest błąd środowiska renderu, nie danych JSON. Baseline (HEAD przed scaleniem) NIE zmierzony w tej rundzie, więc przypisanie do środowiska jest wnioskiem, nie pomiarem.
- Sprzątanie: CARGO_TARGET_DIR (.target) usunięty po bramkach. Scratch pin-d6r4 usunięty. Procesy cargo innych sesji (pid 7344, 18360, 32456, 5640) nie były ruszane.
- Dowód, że 9 czerwonych testów engine to dane, a nie kod testu: rust po zmianie ma lodzie 6/6/6, wektor weba (regenerowany w rundzie 3) ma 2/3/3 dla testów q4/q5/q6 i empirefood. Dla d2_imp cities/full i economy r3 dryf econ-params (BLOKADA 2).

TABELA 41 PLIKÓW JSON (pin 07d2fbd72 gra/data/* vs rust-port/engine/data/*; polecenie: `git archive 07d2fbd72 gra/data | tar -x` do katalogu poza repo, potem `cmp <pin>/F rust-port/engine/data/F`; dla ROZNI dodatkowo porównanie z pominięciem pola "id"; pełne wyniki: /tmp/claude-0/s/681008379446/scratchpad/d6-r4-tabela.txt):
| # | Plik | Status | Uzasadnienie |
|---|---|---|---|
| 1 | ai-params.json | ROZNI | 53 różnice wartości/kluczy bez "id" (np. sklad_armii_germanie_wrecz, sklad_armii_slowianie_konnica, ai_wojna_armia_szuka_armii_wlaczone). OTWARTE, nie zsynchronizowane. |
| 2 | army-consolidation-params.json | BRAK | OTWARTE, nie zbadane w tej rundzie. |
| 3 | auto-battle-params.json | ZGODNY | cmp identyczne. |
| 4 | building-cards-top5.json | BRAK | OTWARTE, nie zbadane. |
| 5 | buildings.json | ZGODNY | cmp identyczne. |
| 6 | citizen-resource-upkeep.json | ZGODNY | cmp identyczne. |
| 7 | city-administrator-params.json | BRAK | OTWARTE, nie zbadane. |
| 8 | city-names-pools.json | ZGODNY | cmp identyczne. |
| 9 | civ-ai.json | ZGODNY | cmp identyczne. |
| 10 | civ-matrix.json | ZGODNY | cmp identyczne. |
| 11 | civ-music.json | BRAK | OTWARTE, nie zbadane. |
| 12 | civ-params.json | ZGODNY | cmp identyczne. |
| 13 | civs.json | ZGODNY | cmp identyczne. |
| 14 | combat-params.json | ROZNI | 8 różnic treści bez "id": militia_regen_turns, militia_morale_min_margin_over_flee, militia_roster, _militia_regen_opis, militia_pop_fraction (pin 1.0, port 0.2), oraz opis ranged_damage_mult (pin "Kopia z gra/data/combat-params.json"). OTWARTE, nie zsynchronizowane. |
| 15 | counters.json | ZGODNY | cmp identyczne (po scaleniu origin/rust-port-wip; D6-63 zrobione na wip). |
| 16 | diplomacy-acceptance-points.json | ZGODNY | cmp identyczne. |
| 17 | diplomacy-aggressor-params.json | BRAK | OTWARTE, nie zbadane. |
| 18 | diplomacy-tick-params.json | BRAK | OTWARTE, nie zbadane. |
| 19 | diplomacy-war-peace-params.json | BRAK | OTWARTE, nie zbadane. |
| 20 | diplomacy.json | ZGODNY | cmp identyczne. |
| 21 | e-start-params.json | ZGODNY | cmp identyczne. |
| 22 | econ-params.json | ROZNI | 5 różnic treści bez "id": pin ma budynek_huta_braz_epoka2_przepustowosc i budynek_huta_braz_epoka3_przepustowosc (per-epoka przepustowość brązu, używane przez gra/src/game/converters.ts throughputEraParamKeys), port ich nie ma; port ma ai_rush_jednostka_rezerwa_zlota i ai_rush_jednostka_max_na_ture, których pin nie ma. W kodzie Rust brak odpowiednika klucza braz_epoka (grep bez trafień w rust-port/engine/src i rust-port/client/src). To zmiana kodu, nie tylko danych. |
| 23 | epoka-ludnosc-manpower.json | ZGODNY | cmp identyczne. |
| 24 | map-gen-params.json | ZGODNY | cmp identyczne. |
| 25 | miasto-params.json | ZGODNY | cmp identyczne. |
| 26 | power-params.json | ZGODNY | cmp identyczne. |
| 27 | resources.json | ROZNI | Różnica wyłącznie w polu "id" (po usunięciu "id": 0 różnic treści). Udokumentowane rozszerzenie portu. |
| 28 | siege-engine-params.json | BRAK | OTWARTE, nie zbadane. |
| 29 | society-params.json | ROZNI | Różnica wyłącznie w polu "id" (0 różnic treści). |
| 30 | tech-cards-top5.json | BRAK | OTWARTE, nie zbadane. |
| 31 | tech.json | ROZNI | Różnica wyłącznie w polu "id" (0 różnic treści po usunięciu "id"). Treść zgodna z pinem od rundy 3. |
| 32 | terrain-combat.json | ZGODNY | cmp identyczne. |
| 33 | terrain-improvements.json | ZGODNY | cmp identyczne (lodzie_rybackie 6/6/6 od rundy 3). |
| 34 | terrain-movement.json | ZGODNY | cmp identyczne. |
| 35 | terrain-yields.json | ZGODNY | cmp identyczne. |
| 36 | ui-params.json | ROZNI | 2 różnice treści: lista nowa_gra/ustawienia (pin 17 pozycji, port 15), etykieta "Wojna epoki z udziałem gracza" (pin) vs "Wojna epoki" (port). OTWARTE. |
| 37 | units.json | ZGODNY | cmp identyczne. |
| 38 | war-allin-params.json | BRAK | OTWARTE, nie zbadane. |
| 39 | war-rules-params.json | BRAK | OTWARTE, nie zbadane. |
| 40 | war-weariness-params.json | BRAK | OTWARTE, nie zbadane. |
| 41 | wonders.json | ZGODNY | cmp identyczne. |

Podsumowanie: ZGODNY 22 (w tym counters.json po scaleniu). ROZNI 7: treściowo zgodne 3 (resources, society-params, tech: tylko "id"), treściowo różne 4 (ai-params, combat-params, econ-params, ui-params). BRAK 12 (JSON, bez powodu). Plik earth-mask-source.png z gra/data nie jest JSON i nie jest w tabeli. Status końcowy tematu NIE osiągnięty: 12 BRAK i 4 ROZNI treściowo nie mają zbadanego powodu lub synchronizacji.

BLOKADY:
1. Czerwone testy engine (9) nie są naprawialne regeneracją z pinu w tym temacie. Pin 07d2fbd72 (converters.ts) liczy przepustowość brązu per epoka z kluczy budynek_huta_braz_epoka2/3_przepustowosc (50/75). Port nie ma tych kluczy ani odpowiednika w kodzie Rust. Regeneracja wektorów z weba dałaby wartości, których port nie wyprodukuje, więc testy pozostałyby czerwone (a zmiana oczekiwań byłaby osłabianiem asercji). Naprawa wymaga portu formuły brązu w kodzie Rust, nie tylko danych.
2. Generatory czerwonych zestawów są przypięte do innych pinów i nie są uruchamiane pinem 07d2fbd72: p6_adv_q4/q5/q6 (generatory gen-q3/q5/q6-pin23dd-kopia-z-tools.mjs, pin 23dd158e9, wymagają esbuild i instrumentacji w pamięci), p6_empirefood (pin 4bbef081d), p6_repin_d2_imp cities/full (dryf econ-params jak wyżej). Nie zregenerowano ich, bo regeneracja bez synchronizacji econ-params nie zmienia wyniku testu (patrz BLOKADA 1).
3. src-tauri: 42 testy gpu3d czerwone przez backend wgpu GLSL w sandboxie (patrz TESTY). Wymagana decyzja, czy traktować to jako znany błąd środowiska; baseline do potwierdzenia na maszynie z GPU lub przy pomiarze HEAD przed scaleniem.
4. Metadane generatorów (gen-p61b-web-vectors.mjs, gen-p623-vectors.mjs, economy 07-/10-, gen-imp.mts) wpisują pin na sztywno. Dotyczy rundy 3; generatorów nie zmieniano (poza allowlistą).
5. Tabela: 12 BRAK i 4 ROZNI treściowo wymagają zbadania (nie zrobiono w tej rundzie).

ODPOWIEDŹ NA USTALENIA FC R3 (dopisek D6):
- Pkt 1 (scalenie origin/rust-port-wip/civ3-claude-20261220, tests/suites theirs + generate.py): WYKONANE (725f892ea7). Dalsze punkty dopisku (regeneracja wektorów zestawów czerwonych): NIE WYKONANE, BLOKADA 1-2.

DECYZJA WYMAGANA: TAK. Właściciel/orkiestrator musi rozstrzygnąć:
(a) osobny temat na port econ-params i formuły brązu (przepustowość per epoka, klucze ai_rush_*) w kodzie Rust, po czym regeneracja wektorów economy/imp/empirefood/q4-q6 pinem 07d2fbd72;
(b) czy zbadać 12 BRAK i 4 ROZNI treściowo w kolejnej rundzie (runda 5/10 tego samego ID);
(c) czy 42 testy gpu3d w src-tauri traktować jako błąd środowiska (zmierzyć baseline).

NASTĘPNY KROK: FC/orkiestrator: decyzje (a)-(c). Po decyzjach: runda 5/10 tego samego ID.

RUNDY: 4/10. Zużyte rundy tematu: 4. Ostatni werdykt FC: FAIL (13-final-control-r1.md; r2 i r3 bez werdyktu FC). Decyzja wymagana: TAK.

DEPLOY/PUSH: NIE WYKONANO
