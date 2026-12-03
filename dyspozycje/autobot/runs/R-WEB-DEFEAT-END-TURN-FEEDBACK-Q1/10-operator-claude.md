# R-WEB-DEFEAT-END-TURN-FEEDBACK-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DEFEAT-END-TURN-FEEDBACK-Q1
GOAL: Po porażce i „Wróć na mapę” kliknięcie „Zakończ turę” ma pokazać komunikat dla gracza i nie zmienia stanu gry.
BAZA: 81b6bbfae38f47b4dcc4f036317fcda60fb219fe (origin/main, detached).

## Potwierdzenie defektu (na żywo, baza 81b6bbfae)

- Założenie dispatchu („po cichu nic nie robi”) NIE POTWIERDZONE. Przycisk „Zakończ turę” po porażce ma klasę `is-disabled` i `aria-disabled="true"` (wizualnie wyszarzony), ale pozostaje klikalny myszą (klik trafia w `[data-end]`). Klik wywołuje `advanceSeat()` -> `canPlayerInitiateEndTurn()` = false (gameOver) -> `hintEndTurnBlocked()`, które pokazuje toast w `#civ-hint-toast`.
- Zmierzone na bazie (1280x720, probe): konsola `[EndTurn] blocked: gameOver`; DOM `#civ-hint-toast` = „Gra zakonczona. Kliknij \"Nowa gra\" by zagrac ponownie.”, opacity 1; zrzut obejrzany: toast widoczny u dołu ekranu. Tura i gameOver bez zmian (turn 2, gameOver true).
- Wada treści (poprawiona): tekst odsyła do „Nowa gra”, a na ekranie porażki ani w Menu pauzy nie ma takiego przycisku (Menu ma „Rozpocznij nową grę”); tekst pozbawiony polskich znaków. Przycisk wygląda na wyłączony, a daje komunikat — niespójność wizualna NIE ZMIENIANA (zmiana UX, do decyzji orkiestratora).

## Zmiana

1. `gra/src/main.ts` (`hintEndTurnBlocked`, gałąź `if (gameOver)`): tekst toastu zmieniony na „Gra zakończona — porażka. Otwórz Menu, aby zapisać grę lub rozpocząć nową.”, czas 3000 -> 3500 ms. Reguły gry, `checkDefeat`/`checkVictory`, zapis, `gra/data` nietknięte.
2. `gra/tools/defeat-end-turn-feedback-live-test.cjs` (nowy): realny Chromium, bundle Vite do katalogu tymczasowego, 3 rozmiary okna; asercje F0 (trafienie w przycisk), F1 (komunikat w DOM, widoczny, dokładna treść), F2 (tura i gameOver bez zmian), C (zero pageerror/console.error).

## Wyniki bramek (surowe wyjście)

- `node ./node_modules/typescript/bin/tsc --noEmit -p tsconfig.json`: EXIT 0, 0 linii `error TS`.
- Live po poprawce: `WYNIK: pass=19 fail=0`, EXIT 0 (dwa przebiegi, identyczny wynik).
- Mutacja (usunięte wywołanie toastu w gałęzi gameOver): `WYNIK: pass=16 fail=3`, EXIT 1; FAIL F1 na 1280x720, 1366x768, 1920x1080 (DOM pokazuje wtedy tylko stary tekst playtestu). `gra/src/main.ts` przywrócony do wersji poprawionej.
- Czerwony przed poprawką: na bazie toast ma tekst „Gra zakonczona. Kliknij \"Nowa gra\"…”, który nie spełnia asercji F1. Pełny przebieg testu na bazie NIE ZMIERZONO osobno (wykonano probe na bazie, bez asercji).
- Build do Chromium: vite do katalogu tymczasowego; `npm run build`/`dev` nie uruchamiano.

## Poziom pomiarowy (zasada MAKSYMALNEGO poziomu)

- Zmiana dotyczy wyłącznie tekstu toastu i czasu; suwaki/trudność nie wpływają na tę ścieżkę. Pomiar przy domyślnym ustawieniu hooka `?playtest=mapa`. NIE ZMIERZONO na poziomie Trudny / Koszty x4 / pozostałe suwaki — uznano je za nieistotne dla komunikatu w UI.

## Uwagi dla orkiestratora

- Allowlista zachowana: `gra/src/main.ts` (tylko gałąź gameOver), nowy plik testu w `gra/tools/`, raport w `runs/`.
- Do decyzji: spójność wizualna (przycisk wyszarzony, a daje komunikat).
- Dispatch zakładał brak komunikatu; komunikat istniał, poprawiona została jego treść.

## TESTY (podsumowanie)

- tsc: EXIT 0.
- Live 3 rozmiary: pass=19 fail=0.
- Mutacja: fail=3 (czerwona).

## BLOKADY

Brak.

## RUNDY

1/5 (Operator, Haiku).

## NASTĘPNY KROK

Evaluator: zweryfikować dowód (F1 czerwony na bazie vs zielony po poprawce, mutacja) i ocenić, czy zmiana treści spełnia cel tematu.

DEPLOY/PUSH: NIE WYKONANO
