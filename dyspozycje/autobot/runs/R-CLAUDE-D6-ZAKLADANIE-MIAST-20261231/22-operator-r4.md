STATUS: INTEGRATION_PENDING
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115)
GOAL: Usunąć trzy ustalenia Final Control z rundy 3 (21-final-control-r3.md): (1) luka awaiting + heks w kręgu startu z plik:linia, (2) skład węzłów terytorium nie porównany z webem, (3) nota nit: test kolejek rywali bez stanu niepustego przed found_first_city. Bez zmian poza allowlistą i bez zmian gra/.
ZMIANY/COMMIT: 4deb8e85e6f4c78e08dc1aeff0a1fb28aa0f9996 (gałąź claude-wip/d6-zakladanie, worktree tematu). Pliki: rust-port/engine/src/domain/playable/found_city.rs (nagłówek: 3 nowe pozycje listy luk z plik:linia), rust-port/engine/tests/d6_zaklad_found_city.rs (found_first_city_drains_rival_queues: asercja, że kolejki są niepuste przed found_first_city, stan startowy z PlayableGame::new), rust-port/engine/tests/found_city_can_gen_web_vectors.mjs (nagłówek: odsyła do listy luk w found_city.rs zamiast do "raportu"). Brak zmian w gra/, mapgen, render_frame, Cargo.toml, src-tauri/src, bridge.rs. Pliki raportów runu (18-22) pozostają nieśledzone, nie dodawane do commita, jak w rundach 1-3.

Ustalenia:
1. NAPRAW. found_city.rs, lista luk (linie 18-30): dopisany wpis "Heks w kręgu startu przed pierwszym miastem": web tryFoundPlayerCityAt (main.ts:16451) i isFirstCityForOwner (main.ts:16483) zakładają miasto; port zwraca first_city_missing (found_city.rs:144-148) i kieruje do found_first_city (first_city.rs:92), które zakłada pierwsze miasto na tym heksie. Rozjazd dotyczy kontraktu komendy (web: jedna ścieżka, port: dwie komendy), nie skutku w stanie. Odmowa nie zmienia stanu (test found_city_before_first_city_checks_start_reveal, PASS).
2. NAPRAW jako jawna luka (dopuszczone dispozycją D6, K3). found_city.rs, lista luk: foundingTerritoryOpts (main.ts:12906-12920) składa węzły z foundingNodesForOwner (main.ts:5658), cityNodesForOwner (main.ts:5661) i buildAllTerritoryNodes (main.ts:5667) dla obcych fortów; port składa engine_territory_nodes / founding_nodes_for_owner w check_can_found_player_city. Skład NIE jest porównany z webem; wektory found_city_can_web_vectors.json podają tylko listę within. Nagłówek found_city_can_gen_web_vectors.mjs odsyła teraz do tej pozycji. Nie dodawałem testu porównawczego składu (poza zakresem tej rundy, wymagałoby osobnego generatora węzłów z pinu); luka jest jawna i zlokalizowana.
3. NAPRAW (nota nit). found_first_city_drains_rival_queues: test najpierw tworzy PlayableGame::new, sprawdza, że kolejki (spawn_cities, pending_same_type_rivals, pending_same_type_rival_owner_ids) są niepuste, dopiero potem wywołuje found_first_city. Warunek wstępny przeszedł, więc pomiar "opróżnia" jest rzeczywisty, a nie tautologiczny.
Odpowiedź na zarzuty 2 i 3 z obrony rundy 3 pozostaje jak w 20-obrona-r3.md (test kotwicy i pomiar kolejek już były); rundy 4 dotyczy tylko powyższych trzech punktów.

TESTY:
- cargo test --test suite_g10 d6_zaklad_found_city (CARGO_TARGET_DIR w scratchpad, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0): 49 passed, 0 failed, 0 ignored.
- cargo clippy --tests -- -D warnings (rust-port/engine): rc=0.
- git diff --check: rc=0.
- Nie uruchamiano pełnego cargo test --tests ani npm (zmiana dotyczy komentarzy, jednego testu i nagłówka skryptu; pełny bieg był w rundzie 3: 6055 passed, 0 failed). Target usunięty po bramce.
- Nie uruchamiano natywnej aplikacji Tauri.

BLOKADY: brak blokad technicznych. Luka skladu terytorium (ustalenie 2) pozostaje otwarta jako jawna luka, nie jako zamknięta zgodność.

RUNDY: 4/10 (ta runda: 4). Poprzedni werdykt: Final Control runda 3 = PASS-WITH-NOTES, z trzema ustaleniami do naprawy.

NASTĘPNY KROK: Evaluator (ta sama bramka, ten sam ID) weryfikuje commit 4deb8e85e6f4c78e08dc1aeff0a1fb28aa0f9996; potem Final Control. Integracja dopiero po Final Control.

DEPLOY/PUSH: NIE WYKONANO
