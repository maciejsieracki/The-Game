# Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MAIN-POZYCJA-PO-DOJSCIU-20261224
GOAL: minimapa i panele main pokazują nowe pole jednostki w tej samej chwili marszu co w web, a nie przed dojściem figurki w oknie 3D.

## ZMIANY/COMMIT

Kod: `1ca44c08fd765d2172e557ec1bb8b4ae63eda177` (gałąź `claude-wip/d2-main-pozycja`, dispatch `1fc37912c`, baza `924a482fc`). Ten raport jest w następnym commicie.

Pin web potwierdza wyzwalacz. Pozycja, punkty ruchu i mgła zmieniają się raz, w ostatniej klatce marszu (`gra/src/main.ts:44084-44196`), a nie po każdym heksie. Pełne porównanie: `tabela-dojscie.md`.

- `gpu3d/arrival.rs` (nowy): zdarzenie rozkazu z ruchem czeka na koniec przejazdu figurki. Rozkazy bez ruchu idą od razu. Escape w trakcie marszu czeka razem z nim, bo stan silnika ma już nowe pole.
- `gpu3d/runtime.rs`: `World::click`, `World::clear_selection` i koniec `tick_frame` korzystają z `arrival.rs`.
- `gpu3d/state_event.rs` (komentarz), `gpu3d/mod.rs` (deklaracja modułu).
- Testy: `map_click.rs`, `main.mapState.test.mjs`, `testdata/arrival.json` (nowy), `state-event.json`, `map-press.json`.
- Kod frontu bez zmian: `main` nadal czyta silnik dopiero po zdarzeniu i nie trzyma własnych pozycji.

Marsz bez dojścia (przeładowanie, wczytanie gry, bitwa, błąd sceny, brak przejazdu, okno bez powierzchni) zwalnia zdarzenie najpóźniej w następnej iteracji pętli. Zbyt wolny przejazd kończy limit `1 s + 3 × 0,14 s × liczba heksów` od pierwszej klatki przejazdu.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 230 ok, 0 błędów, 6 pominiętych | 235 ok, 0 błędów, 6 pominiętych |
| `node --test` (src, tools) | 541 ok, 0 błędów, 1 pominięty | 542 ok, 0 błędów, 1 pominięty |
| clippy `-D warnings` z gpu3d i bez | nie mierzono | 0 / 0 |
| `cargo fmt --check`, `tsc --noEmit`, `npm run check`, `git diff --check` | nie mierzono | czyste |

Nowe testy od wejścia okna 3D, na prawdziwym silniku i `tick_frame` z zegarem:

- `main_hears_of_a_march_when_the_figure_arrives`: 1 heks, 3 heksy, wielotur, dołączenie do stosu, Escape w drodze, koniec tury w drodze. Liczy klatki bez zdarzenia (20 ms każda): 7, 21, 14, 7, 21, 3.
- `a_march_without_an_arrival_is_told_too`: wszystkie zakończenia bez dojścia i wolne klatki.
- `a_series_of_marches_tells_main_once_for_each`: jedno zdarzenie na marsz, klik w drodze nic nie dodaje.
- Dwa testy jednostkowe limitu i kolejności w `arrival.rs`.
- `main.mapState.test.mjs`: prawdziwy `main.ts` dostaje te same marsze. Minimapa i lista armii trzymają stare pole, bez żadnego odczytu silnika, aż do zdarzenia. Przy końcu tury nowy widok przychodzi wcześniej, z odpowiedzią `advance_turn`.

Mutacje, cofnięte przez kopię pliku (testy `arrival` i `map_click`):

| Mutacja | Czerwone testy |
|---|---|
| cofnięta poprawka (zdarzenie od razu) | 5 |
| brak limitu | 2 |
| czekanie mimo okna bez powierzchni | 1 |
| czekanie pod bitwą | 1 |
| brak czekania na przeładowanie | 6 |

Zmienione oczekiwania starych testów dotyczą tylko chwili zdarzenia marszu: krok „a march” w `state-event.json` (D2-30) oraz „a march” i „a click while a unit moves” w `map-press.json` (D2-47). Liczba zdarzeń jest ta sama. Żaden test nie został usunięty.

Próbne scalenie (`git merge-tree`) z `claude-wip/d2-bitwa-panele` (`225018b28`): bez konfliktów. Wyniku scalenia nie kompilowano.

## BLOKADY

Brak.

## UWAGI

1. Silnik ma jedno, nowe pole. Gdy gracz w trakcie marszu otworzy listę armii, `main` czyta silnik i pokazuje nowe pole przed dojściem; web pokazałby stare. Zapisane jako RÓŻNICA (kryterium 5), komend nie wstrzymano.
2. Poniżej ok. 3 klatek na sekundę limit może minąć przed dojściem i `main` pokaże pole wcześniej niż figurka.
3. Limit sprawdza wątek okna 3D. Gdy ten wątek stanie lub padnie w trakcie marszu, zdarzenie nie wyjdzie. Przed zmianą wychodziło tuż po kliknięciu, więc w tym przypadku kryterium 3 nie jest spełnione. `main` pokaże ruch przy następnym własnym odczycie.
4. Ukryte okno 3D i widok 2D sprawdzono tylko z kodu. Natywnie: NIE_ZMIERZONO.
5. Zajęcie miasta marszem, wioski, obozy, okno łączenia armii i okno przed bitwą: BRAK ŹRÓDŁA w porcie.
6. Stopka commitów ma `Co-Authored-By: Claude Opus 5.6`, a zlecenie podawało wersję bez nazwy modelu. Tak nakazuje instrukcja systemowa tej sesji, a zlecenie ze skryptu nie ma uprawnień użytkownika, żeby ją zmienić. Orkiestrator może poprawić stopkę przy integracji.
7. Poza worktree został roboczy plik `/tmp/claude-0/s/463370339795/scratchpad/keep_map_click.rs`. Jego usunięcie zablokowała kontrola bezpieczeństwa; można go skasować.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
