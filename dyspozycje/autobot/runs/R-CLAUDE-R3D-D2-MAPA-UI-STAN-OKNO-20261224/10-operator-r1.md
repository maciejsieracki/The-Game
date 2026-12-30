# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224
GOAL: Okno 3D zna stan interfejsu mapy z main i pokazuje mapę tak jak web: przy otwartym panelu miasta chowa plakietki, inne miasta, szlaki i robotników, a przyciski granic i szlaków przy minimapie włączają i wyłączają te warstwy.

## Wynik

Otwarty panel miasta zostawia na mapie tylko swoje miasto, bez plakietek, szlaków i robotników, z widocznymi granicami. Po zamknięciu mapa wraca do stanu przełączników; w teście z tą samą kamerą obraz jest identyczny co do piksela. Przy minimapie są przyciski granic i szlaków, w Chromium takie same jak w web.

Trzy rzeczy, które trzeba wiedzieć:

1. **Szlaków i robotników w grze jeszcze nie widać.** Silnik nie podaje ich w ramce (`render_frame.rs:285`, `:365`). Przycisk szlaków zmienia stan okna, ale dopóki silnik nie ma szlaków, mapa się nie zmienia; web bez szlaków zachowuje się tak samo. W testach dane szlaków, robotników i buntów są wstawione do ramki silnika, zanim dostanie ją klient.
2. **Renderer nie ukrywa modeli innych miast.** `city_panel_view_city_id` czyta tylko synchronizacja plakietek (`view/frame.rs:120`). rust-port/ jest poza zakresem, więc modele, obrysy i ikony buntu usuwa okno. `object_batches_with_units` jest bez zmian; okno woła nową `shown_batches_with_units`. Dział D1 ma w `runtime.rs` używać tej drugiej.
3. **Scalenie z D2-60 ma konflikt** w jednym warunku `parse_input` (niżej).

## ZMIANY/COMMIT

Kod: 600aed7a13. Commit raportu jest ostatni na gałęzi claude-wip/d2-mapa-ui.

- `controller/mapUiState.ts` (nowy): stan w main i jeden komunikat `mapUi` przez istniejące polecenie `gpu3d_input`. Wysyłany w całości po każdej zmianie, także w widoku 2D.
- `gpu3d/map_ui.rs` (nowy): typ `MapUi`, wszystkie pola wymagane, nieznane pola i wartości odrzucane.
- `camera.rs`, `mod.rs`: nowy rodzaj wejścia, przyjmowany tylko z main.
- `runtime.rs`: stan starszej sesji jest odrzucany; stan sesji jeszcze niewczytanej czeka na jej scenę.
- `scene.rs`: `set_map_ui`, `build_mode`, ukrywanie innych miast, zachowanie stanu przy zmianie jakości mapy.
- `cityPanelMount.ts`: miasto panelu ustawiane w jednym miejscu otwarcia i jednym zamknięcia.
- `cameraFocusPanels.ts`, `main.ts`: przyciski, reset przy nowej grze i wczytaniu.
- `src-tauri/src/lib.rs`, capabilities, locales, `ui/minimapHud.ts` i dom-harness: bez zmian (nie były potrzebne).

## Kryteria

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | `tabela-mapa-ui.md` |
| 2 | PRAWDA | `other_windows_and_other_shapes_are_refused`: map3d, obce okno, 13 złych wartości, brak każdego pola; sesja: `a_state_belongs_to_its_session` |
| 3 | PRAWDA | wspólny fixture `testdata/map-ui.json`; drogi zamknięcia w `main.cityPanel.test.mjs` |
| 4 | PRAWDA; robotnicy i złoża BRAK ŹRÓDŁA | main nie ma rzędu zoom z `ui/hud.ts`; zgodność wyglądu z web: niżej |
| 5 | PRAWDA | `a_state_belongs_to_its_session`, „a new game and a loaded one start with everything on” |
| 6 | PRAWDA | zmiana działa przy zablokowanym silniku (zatruta blokada); wybór, zasięg, trasa, hover, kamera i marsz bez zmian |
| 7 | PRAWDA | `a_badge_hidden_by_the_city_panel_is_no_target`; klik pod panelem nadal idzie do main |
| 8 | PRAWDA | `the_window_keeps_the_build_mode` |
| 9 | PRAWDA z uwagą | uwaga o danych szlaków i robotników wyżej, mutacje niżej |

Klasa „on”: w web klik szlaków odświeża ją od razu (`main.ts:15414`), a klik granic nie; klasa granic zmienia się dopiero przy następnym rysowaniu minimapy (`:15618-15624`, `ui/hud.ts:1950-1968`). Port robi tak samo, choć przycisk granic przez chwilę pokazuje stary stan.

Bez działającego okna 3D przyciski są ukryte, bo ich warstwy rysuje tylko to okno.

Czas jednej zmiany na mapie 168x120 (CPU, wersja release, ten kontener, bez rysowania klatki): mediana 7,8-8,3 ms, najwięcej 11,4 ms; ten sam stan 0,00 ms.

## Tryb budowy dla D1

- Odczyt: `SessionScene::build_mode() -> &BuildMode` (`gpu3d/map_ui.rs`).
- Wartości: `Off {}`; `Open {}` (panel budowy otwarty, nic nie wybrano); `City {}` (`foundCityMode`); `Improvement { key }` (`activeImprovementKey`, np. `droga`); `Wonder { key }` (`activeWonderId`).
- W main: pole `buildMode` w `mapUiState.ts`. Dziś zawsze `off`, bo main nie ma panelu budowy. Temat, który go doda, dopisuje tam zmianę stanu.
- Zmienia się tylko z komunikatem main. Przetrwa odświeżenie stanu gry i zmianę jakości; nowa sesja zaczyna od `Off`.
- Zmiana samego trybu budowy nie przerysowuje dziś mapy. D1 musi dodać przerysowanie razem z duchami.
- Kluczy okno nie sprawdza z listą silnika, odrzuca tylko pusty.
- W web otwarcie panelu miasta wyłącza tryb budowy (`main.ts:7156`).

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 270 zielonych, 7 pominiętych | 277 zielonych, 8 pominiętych (nowy pomiar czasu) |
| `node --test`, src i tools | 720 zielonych, 1 pominięty | 725 zielonych, 1 pominięty |

- clippy z gpu3d i bez niej, `cargo fmt --check`, tsc, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`, `git diff --check`: zielone.
- `bramki-przed-push.mjs --base 5d1594a315`: kod 0, szybkie bramki zielone. Nie uruchomiono: `bridge-contract-cjs` (długa) i części tylko dla CI.
- Mutacje: 17 z 17 czerwonych. Rust 9: przyjęcie stanu, stan sprzed sceny, stara sesja, plakietki, inne miasta, bunty, nadawca map3d, zmiana jakości, ten sam stan. Front 8: wysyłka, reset przy nowej grze, reset przy wczytaniu, otwarcie i zamknięcie panelu, klasa „on” szlaków i granic, język podpisów.
- Chromium, 1280x800 i 1920x1080: położenie, rozmiar, kolory i podpisy przycisków identyczne z web na starcie, po kliknięciu szlaków i po kliknięciu granic (`zrzut-chromium.mjs`, `minimapa-web.png`, `minimapa-port.png`).

Zmiana istniejących testów: w `main.cityPanel.test.mjs` udawany Rust zbiera komunikaty `mapUi` osobno, żeby dokładne listy wejść kamery zostały bez zmian. Za to każde wywołanie `effect` sprawdza teraz, że miasto na mapie zgadza się z miastem panelu. Żadnego testu nie usunięto.

## Próbne scalenie (git merge-tree)

- claude-wip/d2-warstwa-a (6323fd0186): bez konfliktu.
- claude-wip/d2-code-main (7e77c781f6): jeden konflikt, warunek w `parse_input` (`mod.rs`). Rozwiązanie: zostawić wersję tego tematu, a w `shared` wpisać `input.is_main_key()` zamiast `input.is_pan_key()`.

## BLOKADY

Brak.

NIE_ZMIERZONO:
- natywne okno Tauri; droga main → polecenie → okno jest sprawdzona w dwóch połowach przez wspólny fixture;
- dwie linie `accept_input`, które wymagają uruchomionej aplikacji (bez zmian w tym temacie).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
