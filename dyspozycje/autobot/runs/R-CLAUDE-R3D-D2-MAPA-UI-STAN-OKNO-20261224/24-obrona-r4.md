# Raport Obrony, runda 4

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224
GOAL: Okno 3D zna stan interfejsu mapy z main i pokazuje mapę tak jak web: przy otwartym panelu miasta chowa plakietki, inne miasta, szlaki i robotników, a przyciski granic i szlaków przy minimapie włączają i wyłączają te warstwy.

## Wynik

Gałąź jest scalona z D1-52 i z aktualnym wip. Tryb budowy ma jedno wejście: `mapUi` z main. Bramki uruchomione w tej rundzie są zielone, a próbne scalenie z wip przechodzi bez konfliktu.

Uwaga dla orkiestratora: gałąź claude-wip/d2-minimapa-tempo (9d30216548) koliduje z tym tematem w 9 plikach. Niesie starszą wersję tych samych plików i trzeba ją dostosować po wejściu tego tematu na wip.

## Odpowiedź na zarzut 1: PRZYJMUJĘ

| Punkt dopisku | Co zrobione |
|---|---|
| 1. Jedyne wejście | Zniknęły `build_ghost::FromMain`, `BuildDesk`, gałąź w `accept_input`, `World::sync_build_mode` i `LoopStats::build_mode`. Droga: `parse_input` → `World::set_map_ui` (`runtime.rs:430`) → `SessionScene::set_map_ui` (`scene.rs:517`) → `set_build_mode` (`scene.rs:767`). |
| 2. Jeden typ | `BuildMode` jest tylko w `map_ui.rs`. Rysowanie nie czyta klucza cudu. |
| 3. Stan w `BuildView` | Pole `build_mode` i jego odczyt w `scene.rs` usunięte. Odczyt: `build_view().mode()`. |
| 4. Własności obu stron | Czekanie na scenę, odrzucenie starej sesji i start od Off: `mode_belongs_to_one_game`, `a_state_belongs_to_its_session`. Przebudowa sceny i odświeżenie gry: `mode_survives_a_new_terrain_quality`, `the_window_keeps_the_build_mode` (tryb razem z wyłączonymi granicami). Ten sam stan nic nie kosztuje: ten sam test, druga wysyłka daje `Present`. |
| 5. Panel miasta | Opis niżej. |
| 6. Testy | Przepięte i nowe wymienione niżej. |

### Panel miasta a warstwy D1-52

- **Duch, krążki, warstwa kopalni.** W web otwarcie panelu kończy tryb budowy (`main.ts:7208` → `:7156` → `exitBuildMode`), a zamknięcie go nie przywraca. Tak samo robi teraz `showCity` w `mapUiState.ts`: jeden komunikat z miastem i `buildMode: off`. Okno niczego nie zgaduje, rysuje stan z main.
- **Puls oblężenia.** `refreshSiegeMarkers` (`:17493`) i `pulse` (`:44270`) nie pytają o panel, więc znacznik zostaje i pulsuje. Pilnuje tego test `siege_marker_pulses_under_the_city_panel`.
- **Lista rysowania.** `runtime.rs` składa obiekty wyłącznie przez `shown_batches_with_units`, więc krążki są w tej liście i w zakresie jednostek. Ducha, kopalnię i znacznik oblężenia okno dokłada co klatkę, jak w D1-52.

### Testy

Przepięte z komunikatu `buildMode` na `mapUi`; żaden przypadek nie zniknął:

- W `build_ghost.rs`: `city_mode_shows_discs_and_a_city_ghost`, `improvement_mode_shows_its_hexes_and_a_ghost_only_on_them`, `mine_mode_replaces_the_discs_with_the_layer`, `road_ghost_joins_the_neighbour_roads`, `marks_end_with_the_mode_and_are_built_only_on_a_change`, `mode_belongs_to_one_game`, `mode_survives_a_new_terrain_quality`, `messages_of_main`, `window_picture_shows_the_build_mode`, `window_picture_shows_the_city_ghosts`.
- W `mode_belongs_to_one_game` nowa gra bez trybu i stan wysłany przed sceną to teraz dwa osobne kroki. Stan czekający wchodzi od razu ze sceną, a nie klatkę później.
- W `map_ui_tests.rs`: `the_window_keeps_the_build_mode`. Zmiana trybu daje teraz `Redraw`, bo tryb jest już rysowany (wcześniej test oczekiwał `Present`, „nothing draws it yet”).

Nowe:

- `the_messages_of_main_reach_the_picture` (`build_ghost.rs:1031`): cała droga `mapUi` → tryb → duch w obrazie. Komunikaty pochodzą z sekcji `build` wspólnego `testdata/map-ui.json`.
- `mapUiState.test.mjs`: prawdziwy `createMapUi` wysyła dokładnie te komunikaty; nowa gra zaczyna bez trybu.
- `siege_marker_pulses_under_the_city_panel`.

Porównanie nazw testów ze wszystkimi trzema scalanymi stronami (ad18e56f2f, 5fbd6b9e03, wip 44962584): brakuje jednej, `B4: the web pins of both frontend gates…`. Usunął ją wcześniej wip, nie ma jej też w 5fbd6b9e03.

Main nie ma jeszcze panelu budowy, więc w grze nadal wysyła „off”. Dlatego wspólny fixture trybu sprawdza `createMapUi`, a nie kliknięcie w main. Przyszły panel ma wołać `mapUi.setBuildMode(…)`; dziś w grze nikt tej funkcji nie woła.

## ZMIANY/COMMIT

- 8 plików zmienionych ręcznie w `src-tauri`: `gpu3d/{build_ghost,map_ui,map_ui_tests,mod,runtime,scene}.rs`, `gpu3d/testdata/map-ui.json`, `frontend-v2/src/controller/mapUiState.ts`. Nowy plik: `mapUiState.test.mjs`. Uzupełniona `tabela-mapa-ui.md`.
- Pierwszy commit rundy: scalenie `--no-ff` z 5fbd6b9e03, zawiera rozwiązanie konfliktów i testy.
- b35685f1fb: scalenie wip 44962584.
- da5bb1a923: komentarz i nazwa zrzutu w teście.
- f3434f4351: scalenie wip 0af8922ab2 (lista miast).
- Commit tego raportu jest ostatni na gałęzi claude-wip/d2-mapa-ui.

Własnych zmian w `rust-port/`, `.github/`, `gra/` i `locales/` nie ma.

## TESTY

Toolchain Rust 1.100.1. Rust zmierzony na da5bb1a923; późniejsze scalenie wip nie zmieniło żadnego pliku w `src-tauri/src`, `rust-port` ani `locales` (`git diff --stat` pusty). Front i bramki zmierzone na f3434f4351.

| Bramka | Runda 3 | Teraz |
|---|---|---|
| `cargo test --features gpu3d --lib`, bez filtra | 302 zielone, 10 pominiętych | 319 zielonych, 0 czerwonych, 11 pominiętych |
| `node --test`, src i tools | 753 zielone, 1 pominięty | 772 zielone, 0 czerwonych, 1 pominięty |
| clippy `--all-targets -D warnings`, z gpu3d i bez | kod 0 | kod 0 |
| `cargo fmt --check` | kod 0 | kod 0 |
| `node tests/bridge_contract.cjs` | PASS | PASS |
| `bramki-przed-push.mjs` | kod 0 | kod 0, 5 z 5 szybkich zielonych |

- W `bramki-przed-push` zielone są: `git diff --check`, KOD-EN, typecheck, `typecheck:harness`, `check`, `harness:i18n`, `harness:i18n:mutate`, newgame-rust-path, ścieżki CI.
- KOD-EN pomija linie wpisane ręcznie w commicie scalającym. Sprawdziłem je osobno, na tym samym drzewie jako jednym zwykłym commicie: kod 0, 0 trafień.
- Zrzuty z nowego testu obejrzałem: krążki i duch farmy oraz miasta są widoczne, pod panelem miasta znikają razem z plakietką.

Mutacje, 8 z 8 czerwonych (cofnięte z kopii pliku):

| Mutacja | Czerwone |
|---|---|
| tryb nie idzie do sceny | 11 testów |
| stan sprzed sceny zgubiony | 3 |
| przyjęty stan starej sesji | 2 |
| przebudowa sceny gubi tryb | 2 |
| duch nie trafia do obrazu | 2 |
| ten sam stan nie jest pomijany | 2 |
| main: panel nie kończy trybu budowy | 1 |
| main: nowa gra nie zeruje stanu | 1 |

Próbne scalenia (`git merge-tree`): wip 0af8922ab2 bez konfliktu, claude-wip/d2-panel-esc bez konfliktu, claude-wip/d2-minimapa-tempo z konfliktem (opis w sekcji Wynik).

## BLOKADY

Brak.

NIE_ZMIERZONO: natywne okno Tauri (zakaz w dispatchu); bramki uruchamiane tylko w CI, w tym harness mapa-duza i newgame w Chromium.

RUNDY: 4/5
NASTĘPNY KROK: Evaluator / Final Control
DEPLOY/PUSH: NIE WYKONANO
