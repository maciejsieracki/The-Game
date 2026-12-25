# Raport Obrony, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224
GOAL: Okno 3D zna stan interfejsu mapy z main i pokazuje mapę tak jak web: przy otwartym panelu miasta chowa plakietki, inne miasta, szlaki i robotników, a przyciski granic i szlaków przy minimapie włączają i wyłączają te warstwy.

## Wynik

Gałąź jest scalona z D2-52A, D2-60 i D2-40. Oba konflikty są rozwiązane, a scalony kod nie wymagał żadnej poprawki: poza rozwiązaniem konfliktów doszły tylko testy. Próbne scalenie z aktualnym wip przechodzi bez konfliktu.

## Odpowiedź na zarzut 1: PRZYJMUJĘ

**(1) Scalenie.** Commit 7bb0e5459d, `git merge --no-ff` z 7b5c016821.

- `src-tauri/src/gpu3d/mod.rs:572-576`: `mapUi` przechodzi tylko z main, a `shared` używa `is_main_key()` zamiast `is_pan_key()`.
- `src-tauri/src/gpu3d/runtime.rs:758-761`: komentarz nad `map_input` mówi i o klawiszach, które zabiera panel miasta, i o stanie mapy z main.

**(2) Zachowania łączone.** Commit 3ba3f3bba4, tylko testy.

| Połączenie | Test | Co sprawdza |
|---|---|---|
| Panel miasta nad bitwą, okno 3D | `the_city_panel_over_a_storm_changes_only_the_map_under_it` (`siege_tests.rs:2356`) | Prawdziwy szturm w pauzie: otwarcie panelu, strzałka i następne miasto zmieniają mapę pod bitwą. Obraz bitwy jest identyczny co do piksela, a jej kamera stoi. Stan przetrwa odświeżenie gry i koniec bitwy; po zamknięciu panelu wracają miasta i plakietki, a granice zostają wyłączone, jak przed otwarciem. |
| Panel miasta nad bitwą, main | test strzałek z D2-40 w `main.cityPanel.test.mjs` (od `:585`) | Dodane asercje: każda zmiana miasta wysyła dokładnie jeden `mapUi` z nowym miastem, każdy inny krok żadnego. |
| Okno battle-panels | `other_windows_and_other_shapes_are_refused` (`map_ui_tests.rs:373-374`) | Polecenie `gpu3d_input` z tego okna jest odrzucane przed filtrem, a sam filtr też odrzuca jego `mapUi`. |
| Nowa gra i wczytanie w trakcie bitwy, okno 3D | `another_game_during_a_storm_starts_with_its_own_map` (`siege_tests.rs:2415`) | Cztery przypadki: nowa gra albo wczytanie, ze stanem nowej sesji wysłanym przed jej sceną albo bez niego. Znikają bitwa, jej panele, panel miasta i stare przełączniki; stan nowej sesji nie ginie, spóźniony stan starej nic nie zmienia. |
| Nowa gra i wczytanie pod ekranem końca bitwy, main | „a battle that ends closes the panel on the map too…” (`main.cityPanel.test.mjs:835`) | Koniec bitwy zamyka panel także na mapie i zachowuje przełączniki; następna gra zaczyna ze wszystkim włączonym. |

**(3) Bramki i testy.** Wyniki niżej. Porównałem nazwy testów obu gałęzi ze scalonym drzewem. Brakuje jednej, `a_drag_of_the_map_ends_when_a_battle_opens`. Zastąpił ją już temat D2-60 testem odwrotnego zachowania, zgodnie ze swoim kryterium 6 i z web; ta runda jej nie ruszała. W istniejących testach tylko dodałem asercje i jedno okno do listy odrzucanych.

## ZMIANY/COMMIT

- 7bb0e5459d: scalenie.
- 3ba3f3bba4: testy (`map_ui_tests.rs`, `siege_tests.rs`, `main.cityPanel.test.mjs`).
- Commit tego raportu jest ostatni na gałęzi claude-wip/d2-mapa-ui.

`rust-port/`, `.github/`, `gra/` i `tools/` są takie same jak w 7b5c016821.

## TESTY

| Bramka | Runda 1 | Po scaleniu |
|---|---|---|
| `cargo test --features gpu3d --lib`, bez filtra | 277 zielonych, 8 pominiętych | 293 zielone, 0 czerwonych, 9 pominiętych |
| `node --test`, src i tools | 725 zielonych, 1 pominięty | 736 zielonych, 0 czerwonych, 1 pominięty |
| `rust-port/engine`, `cargo test --test bridge_contract` | nie dotyczyło | 66 zielonych |

- Zielone: clippy `--all-targets -D warnings` z gpu3d i bez niej, `cargo fmt --check`, tsc, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`, `git diff --check`.
- Testy obrazu naprawdę się wykonały (`--nocapture`, bez `SKIPPED`).
- `bramki-przed-push.mjs --base 648485f03a`: **kod 2, wynik niepełny**. 10 bramek zielonych, żadna czerwona; `actionlint` niesprawdzony, bo w kontenerze nie ma tego narzędzia. Bramkę wybrały pliki `.github/`, które przyszły samym scaleniem.
- `bramki-przed-push.mjs --base 7b5c016821` (tylko pliki tego tematu): kod 0.
- W obu przebiegach nie uruchomiono bramek długich i tylko-CI.

Mutacje, 8 z 8 czerwonych (cofnięte z kopii pliku):

- Rust: `mapUi` przyjęty z innych okien; stary filtr klawiszy main; `mapUi` pomijany podczas bitwy; strzałka panelu trafia do bitwy; stan starej sesji użyty w nowej; stan sprzed sceny zgubiony.
- Front: brak resetu przy wczytaniu; brak zamknięcia panelu na mapie.

Próbne scalenie (`git merge-tree`) z `rust-port-wip/civ3-claude-20261220` (d6b30568d5): bez konfliktu.

## BLOKADY

Brak.

NIE_ZMIERZONO: natywne okno Tauri (zakaz w dispatchu); actionlint; bramki długie i tylko-CI.

Uwagi z rundy 1 nadal obowiązują: silnik nie podaje jeszcze szlaków ani robotników, a dział D1 ma w `runtime.rs` używać `shown_batches_with_units`.

RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
