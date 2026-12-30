STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-POSTEP-GENERACJI-20261225
GOAL: Podczas tworzenia nowej gry silnik zgłasza odbiorcy te same fazy i procenty, w tej samej kolejności, co web na tej samej mapie; mapa i odpowiedzi mostu się nie zmieniają.
ZMIANY/COMMIT:
- Commit kodu: 055c3feb712ceeb7714f84931abf966d18df0a79 (branch claude-wip/d4-postep-generacji, worktree /tmp/claude-0/s/130721666475/scratchpad/wt-postep-generacji). Commit tego raportu: patrz pole commit w wyniku (ostatni commit gałęzi).
- Allowlista (git diff względem 8c1d59abb, bez gra/, playable*.rs, src-tauri/, locales/):
  - rust-port/engine/src/domain/mapgen/progress.rs (nowy): sink na wątek (thread_local), ProgressScope (przywraca odbiorcę także przy panice), MapGenPhaseKey, MapGenProgress (serde camelCase: phaseKey, pct, phaseNum, phaseTotal), report_map_gen_phase (kolejność działań jak JS reportMapGenPhase), report_generation_start/done, report_rivers_main_local, report_rivers_fill_local.
  - rust-port/engine/src/domain/mapgen/mod.rs (wpis `pub mod progress;`).
  - rust-port/engine/src/domain/mapgen/generate.rs: zgłoszenia prep, terrain (wiersze), landSea, relief, coast, riversMain/Fill (85, 100 w gałęzi main), forest, deposits, starts (10/70/100), start/done w generate_inner.
  - rust-port/engine/src/domain/mapgen/rivers_e2/generate.rs: generate_rivers – etap 1 (zgłoszenia per próba i per masa), mainOnly report(100), etap 2 (licznik kroków), etap 3 / else 88, dekoracja (i%3, else 96), suche płaty, końcowe 100.
  - rust-port/engine/src/domain/mapgen/rivers_e2/topup.rs: topUp – 100 przy topUpPasses==0, krok (pass, mass) i 100 na końcu (mapowanie 5+x*0.75 w report_rivers_fill_local).
  - rust-port/engine/src/bridge.rs: addytywnie `EngineBridge::handle_with_progress(request, sink)`; `handle` bez zmian.
  - rust-port/engine/tests/p6_d4_gen_progress.rs (nowy) + tests/p6_d4_gen_progress_vectors/ (gen_d4_gen_progress.mjs, web-d4-gen-progress-76x52.json, -108x74.json, -76x52-river-all.json, -river-main.json, -river-off.json).
  - rust-port/engine/tests/suites/{README.md,g04..g12.rs}: wyłącznie wynik tests/suites/generate.py (przesunięcie modułów po dodaniu pliku). Cargo.toml bez zmian (test trafił do grupy suite_g04).
- Tabela miejsc zgłoszeń (web @07d2fbd72 -> port, plik:linia webu):
  - generator.ts:847 prep 0 + :849 'Gotowe' 100 -> generate.rs generate_inner (report_generation_start / report_generation_done)
  - :213 prep 100 -> prepare_and_classify przed pętlą terenu
  - :279 wiersze terenu (r % terrainRowStep, r==h-1) i :283 terrain 100 -> prepare_and_classify
  - :287 landSea 5, :341 landSea 55, :360 landSea 100 -> pass_land_sea (początek / po 1d / koniec)
  - :364 relief 10, :420 relief 75, :426 relief 100 -> pass_relief_and_sanity
  - :429 coast 20, :481 coast 100 -> pass_coast
  - :493 riversMain 0, :512 riversMain 100, :514 riversFill 0 -> pass_rivers
  - :507-508 generateRivers onProgress (riversMain) -> rivers_e2 generate_rivers: gen-helpers.ts:11826, :11830, :11832, :11836 (mainOnly), :11851, :11865 (!isRiverGenFull), :11885, :11888, :11907 (i%3), :11910, :11922, :11926
  - :541-543 topUp onProgress (riversFill 5+x*0.75) -> topup.rs: gen-helpers.ts:11957, :12072, :12078
  - :552 riversFill 100 (gałąź riverGenMainOnly) -> pass_rivers gałąź main_only
  - :554 riversFill 85 -> pass_rivers po bloku rzek
  - :614 riversFill 100 -> pass_relief_forest_deposits po relief_cap_and_floor
  - :618 forest 10, :630 forest 100 -> pass_relief_forest_deposits
  - :634 deposits 15, :645 deposits 100 -> pass_relief_forest_deposits
  - :648 starts 10 -> generate_inner przed compute_start_positions; :687 starts 70 -> po pass_villages; :744 starts 100 -> po pass_final_gates
- Zapis wyniku: generate_inner emituje zgłoszenia tylko przy zainstalowanym odbiorcy; mapa liczona identycznie.

TESTY:
- Przed zmianą (PRZED): w porcie brak API zgłoszeń (0 zdarzeń). Web daje na mapę: 76x52 kontynenty/17 81, pangea/4711 82, wyspy/86420 173, ziemia/314159 73, kontynenty/765432 113; 108x74 pangea/17 109, wyspy/4711 242, ziemia/86420 92, kontynenty/314159 112, pangea/765432 111 zdarzeń.
- Po zmianie (PO): cargo test --locked --test suite_g04 p6_d4_gen_progress::p6_d4_progress_ -> 18 passed (45 s, 4 rdzenie, równolegle). Obejmuje: sekwencja zgłoszeń == web dla 5 map 76x52 i 5 map 108x74 (wszystkie 10 porównań sekwencji), 3 tryby rzek (all: 3 mapy; main: 1; off: 1); zgodność mapy z odbiorcą i bez (76x52 x5, identyczny digest i rand_calls); rand_calls == web; test mostu CreateSession (odpowiedź identyczna z/bez odbiorcy po zignorowaniu licznika sessionGeneration; ciąg zaczyna się prep 0 i kończy done 100); odbiorca usunięty po zakończeniu wywołania; odbiorca panikujący usunięty po panice (kolejna generacja nie woła go); dwa wątki z własnymi odbiorcami dostają własne ciągi; zaokrąglenie reportMapGenPhase: 23 wartości policzone w node z kodu pinu.
- Wektory: hashe pełnej mapy w web-d4-gen-progress-*.json są zgodne z web-d4-*.json z p6_d4_golden_maps_vectors (sprawdzone w teście p6_d4_progress_vectors_cover_the_golden_maps).
- Pozostałe bramki:
  - cargo fmt -- --check: OK
  - cargo clippy --locked --all-targets -- -D warnings (rust-port/engine): OK, exit 0
  - git diff --check: OK
  - node tools/i18n/check-new-code-en.mjs (po commicie): 0 trafień, 872 linii w 16 plikach
  - bridge_contract: 66 passed (asercje bez zmian)
  - suite_guard: 7 passed
  - p6_d4_golden_maps (76x52, 108x74, 168x120): 16 passed
  - p6_d4_genopts_session: 11 passed
  - p6_d4_relief_seeds: 24 passed
  - python3 tests/suites/generate.py --check: zgodne; tests/suites/test_generate.py: 7 testów OK
- Mutacje (każda cofnięta kopią, cmp potwierdził przywrócenie):
  - M1 przesunięty numer fazy (forest 10 w phaseNum 8 -> 7): 8 testów czerwonych
  - M2 pominięte zgłoszenia pętli rzek (dekoracja, i%3): w pierwszej wersji 0 czerwonych (tryb main+medium nie dochodzi do tej gałęzi); po dodaniu wektorów trybu all: 1 czerwony (river_all_path_76x52)
  - M3 zaokrąglenie w dół zamiast Math.round: 12 czerwonych
- Czasy: pomiar wydajności generacji z odbiorcą i bez nie wykonano (patrz BLOKADY).

BLOKADY:
- Brak blokad wykonania. Notatki wymagające decyzji przy D2-33 / pozycji 7 (nie zmieniano, poza allowlistą):
  1. Pamięć podręczna map: playable_map_gen.rs:301-342 (FAITHFUL_MAP_CACHE, klucz = parametry sesji). Drugie CreateSession z tymi samymi parametrami w tym samym procesie trafia w cache: generator nie działa, odbiorca nie dostaje żadnego zgłoszenia (także done). Ekran musi to obsłużyć albo pozycja 7 musi wysłać done przy trafieniu. Testy mostu używają własnych ziaren (90210, 90211), żeby nie trafić w cache.
  2. Odbiorca nie może wywołać mostu z wnętrza siebie (RefCell): ponowne wejście w generator z odbiorcy zakończy się paniką. D2-33 powinien tylko przekazywać zdarzenia do kanału.
- Nie zmierzono:
  - narzutu czasu z odbiorcą (brak benchmarku; zgłoszenia są pojedynczym sprawdzeniem Option, gdy brak odbiorcy);
  - ścieżki large_map_perf (areaScale >= 1,35, czyli mapy od ok. 36 700 hexów, np. Duży/Ogromny): wektorów nie ma; wszystkie wektory mają areaScale < 1; pangeaSingleMass (ścieżka per-próba stanu 1) pokryta wektorami Pangea;
  - sekwencji dla 168x120 (jest tylko hash z golden);
  - workera web (genWorker postMessage): wektory pochodzą z generujSwiat wywołanego bezpośrednio, w węźle;
  - test dwóch wątków używa generate + install_progress_sink (nie dwóch mostów); most dodaje tylko install i handle.
- Wektory domyślne (web-d4-gen-progress-76x52.json, -108x74.json) wygenerowano wersją skryptu sprzed dodania RIVER_MODE; różnica to tylko brak klucza riverMode, ścieżka kodu jest ta sama. Nie regenerowano.
- Atrybucja commita: polecenie zadania (dispatch) podawało Co-Authored-By: Claude Opus 5.6; zastosowano atrybucję wymaganą przez instrukcje systemowe sesji (Claude Haiku 5.5, Claude-Session). Do decyzji kierownika, jeśli ma być inaczej.

NASTĘPNY KROK: Evaluator (haiku/high) na commit 055c3feb712ceeb7714f84931abf966d18df0a79 i ten raport; potem Final Control; push -fc wykonuje kierownik działu (po osobnej autoryzacji); integracja orkiestratora. D2-33 GEN-STATUS-EKRAN: podpiąć `EngineBridge::handle_with_progress(request, Box<dyn FnMut(MapGenProgress)>)` w handle_request (src-tauri/src/lib.rs:199) dla CreateSession; pola zdarzenia w JSON: phaseKey (prep, terrain, landSea, relief, coast, riversMain, riversFill, forest, deposits, starts, done), pct (0-100, liczba całkowita), phaseNum (1-10), phaseTotal (10). Etykiety po polsku tłumaczy ekran (Fluent); silnik ich nie wysyła. Kolejność: prep 0, prep 100, ..., starts 100, done 100.

DEPLOY/PUSH: NIE WYKONANO
