# Raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224
GOAL: Okno 3D zna stan interfejsu mapy z main i pokazuje mapę tak jak web: przy otwartym panelu miasta chowa plakietki, inne miasta, szlaki i robotników, a przyciski granic i szlaków przy minimapie włączają i wyłączają te warstwy.

## Wynik

Nie znalazłem wady do naprawy w zakresie tematu. Wszystkie kryteria są spełnione, z jawnymi pozycjami BRAK ŹRÓDŁA. Uwagi niżej dotyczą integracji i rzeczy, których w tym kontenerze nie da się zmierzyć.

## ZMIANY/COMMIT

Oceniany commit: e10335c26132350650a716fd43a8f0b5718be0b9, baza 931663152128cc2f1c1126e15ac364811db64eb9. Przeczytałem cały diff kodu. 19 plików, wszystkie w allowliście. `gra/`, `rust-port/`, `.github/`, `present.rs`, `src-tauri/src/lib.rs`, capabilities, locales i dom-harness bez zmian; treść `object_batches_with_units` bez zmian. Evaluator nie zmienił kodu i nie commitował.

## Kryteria

| Nr | Wynik | Jak sprawdzone |
|---|---|---|
| 1 | PRAWDA | tabela obejmuje wszystkie 7 pól `MapUiState` i przełączniki; główne odnośniki do web porównane z pinem |
| 2 | PRAWDA | jeden komunikat `mapUi`, wszystkie pola wymagane, `deny_unknown_fields`, tylko z main; test odrzuceń zielony; mutacja bramki sesji czerwona |
| 3 | PRAWDA | patrz „Panel miasta” |
| 4 | PRAWDA; robotnicy i złoża BRAK ŹRÓDŁA | własny pomiar w Chromium: 1280x800 i 1920x1080, start / szlaki / granice, zero różnic między web a portem; klasa „on” jak w web (`main.ts:15411-15416`, `:15618-15624`) |
| 5 | PRAWDA | testy resetu i stanu sprzed sceny; komunikaty sprzed utworzenia powierzchni czekają w kanale (`mod.rs`, `PendingStart.rx`) |
| 6 | PRAWDA | test z zatrutą blokadą silnika zielony; czas zmierzony własnoręcznie, niżej |
| 7 | PRAWDA | `a_badge_hidden_by_the_city_panel_is_no_target`; web `isWorldMapUnitMode`, `main.ts:6733-6734`, `:32261` |
| 8 | PRAWDA | `SessionScene::build_mode()`, test wszystkich pięciu wartości, main wysyła `off` |
| 9 | PRAWDA | wspólny fixture main → Rust, obraz przed i po; 10 własnych mutacji, wszystkie czerwone |

### Panel miasta

Własny test wypisał etykiety rysowanych obiektów przed otwarciem panelu Rzymu i po nim:

- przed: miasta, obrysy, bunty i plakietki 1-4, szlak, dwa pola robotników, granice;
- po: tylko miasto, obrys i bunt nr 1, granice; zero plakietek, szlaków i robotników; jednostki, rzeki, las i złoża bez zmian.

Web robi to samo: `isVisible` ukrywa model, obrys (`_syncMapOutline` z `show = false` go usuwa) i ikonę buntu, która jest dzieckiem modelu (`gra/src/render/cities.ts:505-595`, `:971-983`). Obejrzałem też obrazy offscreen kroków „granice”, „otwarcie”, „następne miasto” i „granice z powrotem”; zgadzają się z listą.

Zamknięcie ma jedno miejsce (`end()` w `cityPanelMount.ts`). Przycisk, Esc, klik mapy, wybór „miasto czy jednostka” i ekran błędu sprawdza test przełączników, nową sesję test resetu.

## TESTY

Własny świeży worktree, usunięty po pracy.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib`, bez filtra | 277 zielonych, 0 czerwonych, 8 pominiętych |
| clippy z gpu3d i bez niej, `--all-targets -D warnings` | zielone |
| `cargo fmt --check`, `git diff --check` | zielone |
| `node --test`, src i tools | 725 zielonych, 0 czerwonych, 1 pominięty |
| tsc, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | zielone |
| `bramki-przed-push.mjs --base 931663152…` | kod 0; bramki długie i tylko-CI nieuruchomione |

Liczby zgadzają się z raportem Operatora.

Mutacje Evaluatora, wszystkie czerwone:

- front (6): brak wysyłki, brak zamknięcia, brak otwarcia, brak resetu przy wczytaniu, brak resetu przy nowej grze, brak odświeżenia klasy szlaków;
- Rust (4): brak przyjęcia stanu, brak odrzucenia starej sesji, stan przyjęty dla cudzej sceny, brak ukrywania innych miast.

Czas jednej zmiany na mapie 168x120 (CPU tego kontenera, wersja release, bez rysowania klatki): mediana 8,0-8,4 ms, najwięcej 10,6 ms; ten sam stan 0,00 ms. Zgodne z raportem Operatora.

Istniejące testy: żadnego nie usunięto. `mapUi` jest zbierane osobno od wejść kamery, a `effect` dostał dodatkową asercję, więc testy nie są słabsze.

## Uwagi bez naprawy

- Silnik nie podaje dziś szlaków, robotników ani buntów. Ich znikanie jest dowiedzione na danych wstawionych w teście do ramki silnika. Operator podał to jawnie.
- Integracja: próbne scalenie z claude-wip/d2-warstwa-a bez konfliktu; z claude-wip/d2-code-main (51da79ab8c) jeden konflikt, w `src-tauri/src/gpu3d/mod.rs`. Przy scalaniu trzeba zachować regułę, że `MapUi` przychodzi tylko z main. Pod koniec oceny obu gałęzi lokalnych już nie było, więc scalenie trzeba powtórzyć na aktualnym wip.
- D1 powinien wołać `shown_batches_with_units` zamiast `object_batches_with_units`, inaczej ukryte miasta wrócą na mapę.

## BLOKADY

Brak.

NIE_ZMIERZONO: natywne okno Tauri; bramki długie i tylko-CI.

RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
