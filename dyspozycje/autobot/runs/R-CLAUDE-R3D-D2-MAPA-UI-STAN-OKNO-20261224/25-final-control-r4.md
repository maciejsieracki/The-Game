# FINAL CONTROL, runda 4/5

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224
GOAL: Okno 3D zna stan interfejsu mapy z main i pokazuje mapę tak jak web; jedno źródło trybu budowy (`mapUi`) razem z D1-52.
ZMIANY/COMMIT: oceniony b1d2b1c387b852a2dd39185616b6c16fe0925cd9; bez zmian w kodzie i bez commita. Merge-base z wip: 0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe. Wszystkie 29 zmienionych plików to `src-tauri/src/gpu3d/**`, `src-tauri/frontend-v2/src/**` i katalog runu, czyli zakres = allowlista; `gra/`, `rust-port/`, `.github/` i `src-tauri/src/lib.rs` bez zmian.

## Orzeczenie per zarzut

1. **ODDAL** (wykonane, nic do naprawy). Potwierdzone na kodzie, testami i mutacjami; szczegóły w tabeli.

## Kryteria końca

`gpu3d --lib` = `cargo test --features gpu3d --lib`, toolchain 1.100.1: 319 zielonych, 0 czerwonych, 11 pominiętych (`ignored`). Testy obrazu `the_messages_of_main…` i `the_state_of_main…` uruchomione też z `--nocapture`: 0 wpisów SKIPPED, więc obraz naprawdę powstał (adapter programowy).

### Runda 1

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela pól i przełączników | odczyt `tabela-mapa-ui.md`: 7 pól `MapUiState`, przełączniki, zdarzenia, tryb budowy, każdy wiersz ze stanem; wyrywkowo `git show 07d2fbd72:gra/src/main.ts` :2973-2976, :6591-6615, :7156, :7208, :15451-15457, :44270 zgodne | spełnione |
| 2. Jeden kanał, odrzucanie | `other_windows_and_other_shapes_are_refused`, `a_state_belongs_to_its_session` zielone; mutacja filtra nadawcy w `parse_input`: 12 czerwonych; mutacja kontroli sesji: 2 czerwone | spełnione |
| 3. Panel miasta i każda droga zamknięcia | `the_state_of_main_changes_the_picture` oraz `every way out of the panel gives back the map…` zielone; mutacja ukrywania miast: 4 czerwone; usunięcie `showCity(null)`: 20 czerwonych | spełnione |
| 4. Przyciski przy minimapie | testy `the buttons light up as in the web, in both languages` i `without a working 3D window…` zielone; robotnicy i złoża: BRAK ŹRÓDŁA opisany w tabeli | spełnione |
| 5. Nowa gra, wczytanie, stan przed sceną | `a new game and a loaded one start with everything on`, `a_state_belongs_to_its_session` zielone; usunięcie `newSession` w main: 2 czerwone; usunięcie przyjęcia przy przeładowaniu: 3 czerwone | spełnione |
| 6. Bez pytania silnika, bez kosztu przy równym stanie | `a_change_asks_no_engine_and_keeps_the_rest` zielony; `map_ui_cost_168x120` (CPU, profil testowy bez optymalizacji): mediana ok. 62 ms na zmianę, równy stan 0,00 ms. Nowy tryb budowy pyta silnik o pola, zgodnie z dopiskiem rundy 4 | spełnione |
| 7. Wskazywanie zgodne z obrazem | `a_badge_hidden_by_the_city_panel_is_no_target` zielony | spełnione |
| 8. Stan trybu budowy | `BuildMode` w `map_ui.rs`, odczyt `build_view().mode()`; `the_window_keeps_the_build_mode` zielony. Warunek „niczego nie rysuje” zastąpiony przez rundę 4 | spełnione |
| 9. Testy od main.ts do ramki, czerwienieją po usunięciu | wspólny `testdata/map-ui.json`; usunięcie wysyłki w main: 16 czerwonych; przyjęcia w Rust i resetu sesji: jak wyżej | spełnione |

### Runda 2

| Kryterium | Pomiar | Wynik |
|---|---|---|
| Scalenie 7b5c016821 z D2-52A i D2-60 | `git merge-base --is-ancestor`: 7b5c016821, 1fadab8a92 i 2a497e5594 są przodkami | spełnione |
| Połączenia: panel pod bitwą, okno battle-panels, nowa gra i wczytanie w bitwie | `the_city_panel_over_a_storm…`, `another_game_during_a_storm…`, `other_windows_and_other_shapes_are_refused` zielone | spełnione |

### Runda 3

| Kryterium | Pomiar | Wynik |
|---|---|---|
| KOD-EN | `check-new-code-en.mjs --base <wip> --head HEAD`, bazy 0af8922ab2 i 69c8a0421f: kod 0, 0 trafień, 1 ostrzeżenie (`cameraFocusPanels.ts:552`, klucze i18n, nie blokuje) | spełnione |
| Front i kroki frontend-v2.yml | `node --test`: 772 zielone, 0 czerwonych, 1 pominięty; `tsc --noEmit`, `check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`, `harness:newgame-rust-path`, `harness:mapa-duza`, `harness:newgame`: kod 0 | spełnione |
| bramki-przed-push | kod 0, czerwone: brak, nie sprawdzono: brak | spełnione |

### Runda 4

| Kryterium | Pomiar | Wynik |
|---|---|---|
| Scalenie `--no-ff` | `git log --merges`: 908bb92af8 (z 5fbd6b9e03), b35685f1fb i f3434f4351 (z wip), po dwóch rodziców | spełnione |
| 1. Jedyne wejście `mapUi` | grep `BuildDesk`, `sync_build_mode`, `build_ghost::FromMain`, `test_build_desk`: 0 trafień; stary komunikat `buildMode` odrzucany w teście `messages_of_main` | spełnione |
| 2. Jeden typ | grep `enum BuildMode` w `src-tauri/src`: tylko `map_ui.rs:40`; rysowanie dopasowuje `Wonder { .. }` bez klucza. `BuildMode` w `rust-port/client` to wcześniejszy typ wejściowy klienta | spełnione |
| 3. Stan w `BuildView` | `runtime.rs:430` → `scene.rs:517` → `scene.rs:767`; mutacja bez `set_build_mode`: 11 czerwonych | spełnione |
| 4. Własności obu stron | `mode_belongs_to_one_game`, `mode_survives_a_new_terrain_quality`, `a_state_belongs_to_its_session`, `the_window_keeps_the_build_mode` zielone; mutacja przebudowy bez `apply_map_ui`: 1 czerwony | spełnione |
| 5. Panel i lista rysowania | krążki pól idą przez `shown_batches_with_units` (mutacja usuwająca je: 6 czerwonych); duch i warstwa kopalni (`build_mode_batches`) oraz znaczniki oblężenia są dokładane co klatkę obok tej listy i panel ich nie filtruje (usunięcie `build_mode_batches`: 2 czerwone). Web: otwarcie panelu kończy tryb (:7208 → :7156), a oblężenie o panel nie pyta (:17493, :44270). Mutacja `showCity` bez `off`: 1 czerwony; `siege_marker_pulses_under_the_city_panel` zielony | spełnione |
| 6. Przepięte testy i test całej drogi | porównanie z 5fbd6b9e03: przypadki zachowane, `mode_belongs_to_one_game` ma dodatkowe; `the_messages_of_main_reach_the_picture` (`build_ghost.rs:1031`) zielony i sprawdza obraz | spełnione |
| Żaden test nie usunięty ani nie osłabiony | porównanie nazw testów Rust względem 0af8922ab2, 5fbd6b9e03 i ab6df9d6ae oraz testów frontu względem 0af8922ab2 i ab6df9d6ae: 0 brakujących; jedyne nowe `ignore` to pomiar czasu | spełnione |
| Próbne scalenie z wip | `git merge-tree --write-tree`: kod 0 dla 69c8a0421f i dla nowszego c4a5c907ed | spełnione |
| Rust | `cargo fmt --check` 0; clippy `--all-targets -D warnings` z gpu3d 0, bez gpu3d 0 | spełnione |
| Pozostałe | `git diff --check` 0; `cargo test --test bridge_contract` 66 zielonych; `bridge_contract.cjs` PASS | spełnione |

### Nie zmierzono

- Zachowanie w natywnym oknie Tauri na prawdziwej karcie graficznej: uruchamianie aplikacji jest zabronione w tym temacie.

TESTY: jak w tabeli. Mutacje własne: 12 skutecznych, wszystkie czerwone (4 we froncie, 8 w Rust). Trzynasta była źle postawiona (szukała duchów w liście, w której ich nie ma) i przeszła na zielono; zastąpiły ją dwie właściwe, ujęte w liczbie 12.
BLOKADY: brak.
UWAGI (bez poprawki): zapis Obrony, że `runtime.rs` składa obiekty tylko przez `shown_batches_with_units`, dotyczy listy obiektów; duch, warstwa kopalni i oblężenie są dokładane osobno co klatkę. Baza 9316631521 z dispatchu nie jest przodkiem gałęzi; jest nim bliźniacze scalenie 3b2ef1117b o tych samych rodzicach, więc zakresu to nie zmienia.
RUNDY: 4/5
NASTĘPNY KROK: push na gałąź -fc i integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
