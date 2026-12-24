# Final Control, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WYBOR-MIASTO-JEDNOSTKA-PARYTET-20261224
GOAL: Okno wyboru „miasto czy jednostka” zamyka się przy końcu tury dokładnie wtedy, gdy robi to web, a Spacja naciśnięta w oknie 3D przy otwartym wyborze daje ten sam skutek co w web.

Kod i testy są gotowe do integracji. Wszystkie trzy zarzuty były słuszne i są naprawione w stanie końcowym. Uwagi niżej nie wymagają kolejnej rundy.

## ZMIANY/COMMIT

- Sprawdzony stan: `1ff092b31c3d1c3425d7ba6c23ddea9511b591e8`, świeży worktree. Final Control nie zmieniał kodu i nie commitował.
- Merge-base z bazą: `33fa75ce51589845c94d86b363d4b37ad6775f45`, czyli sama baza.
- Zakres: 19 plików, wszystkie na allowliście. `ui/cityUnitPick.ts` i `gra/` bez zmian.

## Orzeczenia o zarzutach

Orzeczenie dotyczy słuszności zarzutu; „wykonane” znaczy, że poprawka jest już w `1ff092b31c`.

| Nr | Orzeczenie | Dowód |
|---|---|---|
| 1 | NAPRAW, wykonane | Po dodaniu `bubbles: true` w `mapWindowKeys.ts:64` test „3D window: arrows go from tile to tile and pan the map once…” jest czerwony (53 przeszło, 1 błąd). Bez mutacji 54 z 54 (dwa pliki testów). |
| 2 | NAPRAW, wykonane | Wiersze web sprawdzone na pinie: 26215 to `openStartupMainMenu`; 26302 prowadzi do `doStartGame` (44904), którego początek (44904-44930) nie woła zamknięcia okna; 26306 to `onMainMenu`; 16510 to `hideCityPanelFull` po założeniu miasta; 34704 i 36382 to `onEnterCity`. Tabela podaje każdy z nich ze stanem portu. Pozostałe wywołania z pinu też są w tabeli, poza zaczepami testowymi 30149, 30160 i 30387 (nie są drogą gracza). |
| 3 | NAPRAW, wykonane | `cityPick.ts:118` sprawdza tylko sesję, jednostkę sprawdza dopiero wybór (`:94`, `:103`). Po przywróceniu starego warunku test „N before the choice is on the screen: a unit or the city lost in that turn…” jest czerwony (53 przeszło, 1 błąd). |

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela parytetu: drogi zamknięcia, klawisze, osobno N i przycisk | `git show 07d2fbd72:gra/src/main.ts` i `grep` po `hideCityUnitPick`, `isCityUnitPickOpen` i wywołujących, porównane z `tabela-parytet.md`. Osobne wiersze: klawisz N (44026), przycisk myszą, przycisk Tab i Enter. Ustalenie: turę da się skończyć klawiszem N oraz Enterem na przycisku, myszą nie | spełnione |
| 2. Koniec tury jak w web, wybór na nowym stanie | Web: `advanceSeat` (43815) i `canPlayerInitiateEndTurn` (37966) nie zamykają okna i nie pytają o nie. Port: `node --test cityPick.test.mjs`, testy N z obu okien zielone; mutacja „N zamyka okno” daje 7 błędów, mutacja bez `unitInCity` 4 błędy. Rust: `an_end_of_turn_leaves_the_city_pick_open` zielony. Przycisku końca tury w main nie ma (niżej) | spełnione dla N z obu okien |
| 3. Spacja z okna 3D: ten sam kafel, jeden skutek | `node pomiar-chromium.mjs`: układy ze Spacją zgodne z web, w tym po strzałkach i 3 układy, w których fokus przechodzi do main. Mutacja bez `tile.click()`: 2 błędy | spełnione |
| 4. Pozostałe klawisze z obu okien | Ten sam pomiar: 26 z 26 układów zgodnych. Różnice z powodem w tabeli: Tab, klawisze przed pokazaniem okna, czas zadziałania Spacji. Mutacje bez kopii strzałki (4 błędy) i bez Entera (2 błędy) | spełnione |
| 5. `state-changed` nie zamyka; wczytanie i nowa sesja zamykają | Pełny `node --test`, w tym `main.mapState.test.mjs`, zielony. Usunięcie `cityPick.close` przy wczytaniu: 1 błąd; przy nowej sesji (`main.ts:596`): 6 błędów | spełnione |
| 6. Komentarze i testy zgodne, nic nie usunięte bez następcy | `git diff 33fa75ce51 HEAD -- '*.test.mjs'`: każdy zmieniony test ma następcę; zmiany oczekiwań uzasadnione wierszami web w tabeli raportu Operatora. Testów frontu 441 → 454. W Rust żaden `#[test]` nie ubył, jeden doszedł | spełnione |
| 7a. Testy od zdarzenia DOM, czerwone po cofnięciu | Trasa `input.js` → `map-keys.json` → prawdziwy `main.ts`; ten sam plik sprawdza Rust (`map_window_keys_reach_main_as_in_the_fixture`). Nowe testy na starym kodzie `cityPick.ts`, `mapWindowKeys.ts`, `main.ts` i `public/`: 24 błędy z 54 | spełnione |
| 7b. Porównanie w Chromium z pinem web | `pomiar-chromium.mjs`: kod 0, 26 z 26, brak błędów strony, wynik identyczny bajt w bajt z `chromium-po.json`. Zapis `chromium-przed.json`: 6 z 26 (odczytany, nie powtórzony) | spełnione |
| 7c. Bramki zielone | Sekcja TESTY | spełnione |
| Izolacja: próbne scalenie | `git merge-tree --write-tree` z `claude-wip/d2-bitwa-f` (bd60bdf74e) i `claude-wip/d2-wyciek-resize` (ea0006de4f): bez konfliktów | spełnione |

Kryteria, których nie da się zmierzyć:

- **Kryterium 2, przycisk końca tury:** nie istnieje w main portu (BRAK ŹRÓDŁA). Tabela opisuje, jak ma działać, gdy powstanie; w web zmierzony w Chromium.
- **Kryterium 3, prawdziwe przejście fokusu między oknami systemu:** NIE_ZMIERZONO, dispatch zabrania uruchamiania natywnej aplikacji. Zastępuje je pomiar na dwóch stronach Chromium z podstawionym Rust.

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 191 przeszło, 0 błędów, 4 pominięte (pomiary na żądanie) |
| `cargo clippy --features gpu3d` i `cargo clippy` | kod 0, 0 ostrzeżeń w obu; bez `--all-targets` |
| `cargo fmt --check` | kod 0 |
| `node --test`, wszystkie pliki frontu | 453 przeszło, 0 błędów, 1 pominięty; baza: 440 przeszło, 0 błędów |
| `npx tsc --noEmit`, `npm run check` | kod 0 |
| `git diff --check` | czysto |

Liczby „przed” dla Rust (190) Final Control nie powtarzał; z diffu wynika jeden nowy test.

## Uwagi (bez poprawki przed integracją)

1. Kafel „Miasto” tylko zamyka okno, bo panelu miasta w main nie ma (D2-35). Opisane w tabeli.
2. Jednostka, która wyszła z miasta, w web zostaje zaznaczona, w porcie nie. Tak nakazuje kryterium 2.
3. Słuchacz Escape, Spacji i N strony web jest w skrypcie Chromium odtworzony, nie uruchomiony z pinu. Okno wyboru i dolny pasek pochodzą z pinu. Odtworzenie zgadza się z `main.ts` 43934-43941 i 44026-44035 w zakresie pomiaru.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push gałęzi -fc i integracja przez orkiestratora, po D2-30
DEPLOY/PUSH: NIE WYKONANO
