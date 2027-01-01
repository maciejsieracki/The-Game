STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BARBARZYNCY-RUCH-20261231
GOAL: Poz. 153: 20 tur ruchu i ataków barbarzyńców port vs web na tych samych seedach; test wektorowy (pin 07d2fbd72). Najpierw istniejące testy (rozszerzyć, nie dublować). Obozy nie są w PlayableState (luka D6) - testować funkcje silnika i to, co istnieje.

ZMIANY/COMMIT: brak zmian w kodzie i w testach (allowlista rust-port/engine/tests/** nietknięta). Worktree /tmp/claude-0/s/978716030049/scratchpad/wt-barb (gałąź claude-wip/d5-barb, HEAD fbc35eb233 "D5 barb: dispatch"). Katalog runu utworzony; w nim tylko ten raport. Commit raportu: patrz sekcja NASTĘPNY KROK (commit wykonany przez Operatora po zapisie raportu, jeśli git status pokazuje wyłącznie ten plik).

TESTY:
- PRZED (istniejące testy barbarzyńców, bez zmian kodu): `cargo test --test suite_g08 --test suite_g11 --test suite_g12` z CARGO_TARGET_DIR w worktree, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0:
  - suite_g08: 493 passed, 0 failed, 151.84 s (zawiera barbarian_land_phase_composition.rs)
  - suite_g11: 349 passed, 0 failed, 4 ignored, 80.55 s (zawiera barbarian_session_map_projection.rs)
  - suite_g12: 390 passed, 0 failed, 77.14 s (zawiera barbarian_raw_owner_boundary.rs oraz barbarians.rs, 13 testów barbarzyńców)
- Uwaga metodologiczna: testy barbarzyńców NIE są osobnymi targetami w Cargo.toml (autotests = false, rejestracja przez tests/suites/generate.py -> g08/g11/g12). `cargo test --test barbarians` zwraca "no test target named barbarians" - to nie jest błąd, tylko sposób rejestracji. `python3 tests/suites/generate.py --check` -> OK (exit 0).
- Czas kompilacji: dwa uruchomienia cargo przekroczyły 580 s (kompilacja na współdzielonych 4 rdzeniach); pełny przebieg w tle, log: /tmp/claude-0/s/978716030049/scratchpad/barb-logs/pre.log
- PO: nie wykonano (brak zmian w kodzie, więc pomiar PO nie ma czego różnicować).
- Brak pomiaru czasu CPU w rozbiciu na bramki poza wartościami `user` powyżej (dla suite_gNN nie zbierano osobno).
- Web vectors (K1, gałąź główna): NIE wygenerowano. Brak runnera 20-turowego dla web `decideBarbarianMoves` (gra/src/game/barbarians.ts:1820-2590 @ 07d2fbd72). Web ma jednak istniejące harnessy referencyjne: gra/tools/barb-city-behavior-test.cjs, barb-camp-destruction-test.cjs, barb-city-capture-cluster-test.cjs (git show 07d2fbd72:gra/tools/...). Wykonanie ich jako generatora wektorów wymaga transpilacji łańcucha importów (units/setup, city-hex-movement, siegeDefenders, ai-move-range, warAllInCapital) i pełnej pętli tury po stronie portu; nie zrobione w tej rundzie.

BLOKADY:
1. Techniczna (K1 główna gałąź): brak wektorów 20-tur web vs port na seedach. Port nie ma pętli pełnej tury barbarzyńców (decide_barbarian_moves, tick_camps, spawn_and_tick_land_camps działają na kawałkach; obozy poza PlayableState - luka D6, zgodnie z GOAL).
2. Scope: rozstrzygnięcie, czy w tej sesji wystarczy alternatywa K1 ("jasne wskazanie, czego port nie ma, plik:linia") zamiast pełnych wektorów - wymaga decyzji właściciela, bo to zmienia kryterium końca. Nie rozstrzygam tego sam.
3. Limit czasu: każda bramka cargo to 2-10 min kompilacji; 10 rund przy tym tempie wymaga wykonania etapu kompilacji w tle.

Wstępne różnice zaobserwowane przy czytaniu (NIE zweryfikowane wektorami, do potwierdzenia w rundzie 2):
- Kolejność priorytetów jest zgodna: web gra/src/game/barbarians.ts:1930-2000 (retreat -> atak sąsiada -> pościg) vs port rust-port/engine/src/domain/barbarians.rs:788-900 (rally -> retreat -> atak -> pościg).
- Web przed rally wykonuje all-in na stolicę (allInTargets, barbarians.ts:1868-1900, flaga WAR_ALLIN_CAPITAL_ENABLED); port nie ma odpowiednika w decide_barbarian_moves - różnica do potwierdzenia wektorem.
- Web blokuje obce miasta przez addForeignCityBlocks (barbarians.ts:1930-1937 okolica); port w decide_barbarian_moves buduje `occupied` tylko z pozycji jednostek (barbarians.rs:820-830) - brak blokady obcych miast w tej funkcji; do potwierdzenia.
- Web skipDefenselessCities = true (barbarians.ts:1857) - stała zamiast bramki trudności; port city_targets filtr (barbarians.rs ~ 880-900) używa cleared_city_ids; do porównania na wektorze.

NASTĘPNY KROK: Runda 2 (po decyzji właściciela w sprawie K1): (a) zbudować generator wektorów z web barbarians.ts (wzór: rust-port/engine/tests/city_panel_gen_web_vectors.mjs, pin 07d2fbd72) dla 3-5 seedów x 20 tur ruchu, albo (b) zapisać pełną listę różnic plik:linia jako wynik K1. Potem test w rust-port/engine/tests/ z mutacją (K3) i bramki: clippy/fmt 1.100.1, suite_guard, generate --check (OK), git diff --check, check-new-code-en.
DEPLOY/PUSH: NIE WYKONANO
