# R-WEB-DEFEAT-SCREEN-RETURN-TO-MAP-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DEFEAT-SCREEN-RETURN-TO-MAP-Q1
GOAL: Ekran porażki (utrata jedynego miasta) ma przycisk „Wróć na mapę”, który zamyka overlay bez cofania porażki i bez wznawiania tur; mapa jest dostępna, a endTurn pozostaje zablokowany.
BAZA: origin/main 108246343613a9e4519b89226d21f4dd3304b286 (FALA 952), detached.

## Potwierdzenie defektu (przed poprawką)

- `gra/src/ui/victoryScreen.ts` (przed zmianą): ekran porażki (`.vsc-overlay.lose`, z-index 10150, pełny ekran `position:fixed; inset:0`) miał wyłącznie „Wczytaj grę” i „Rozpocznij od nowa”. Brak jakiejkolwiek ścieżki zamknięcia do mapy.
- `gra/src/main.ts` `pokazEkranPorazki`: wywołanie `showVictoryScreen` nie przekazywało żadnego callbacka powrotu.
- Zmierzone w Chromium na bazie: NIE ZMIERZONO bezpośrednio na bazie. Dowód czerwony wykonano mutacyjnie (patrz niżej): po usunięciu przycisku test R2 pada z listą przycisków `["Wczytaj grę","Rozpocznij od nowa"]`, a `#vsc-return-map` nie istnieje. Ta mutacja jest równoważna stanowi bazy w zakresie tego przycisku.

## Zmiana (commit: patrz sekcja ZMIANY-COMMIT)

1. `gra/src/ui/victoryScreen.ts`: nowy opcjonalny parametr `onReturnToMap` w `showVictoryScreen` / `buildOverlay`. Dla przegranej, gdy callback jest podany, dodawany jest przycisk `#vsc-return-map` „Wróć na mapę” (między „Wczytaj grę” a „Rozpocznij od nowa”). Klik chowa overlay (`hideVictoryScreen`) i woła callback. Zmiana tylko w UI; `checkDefeat` i reguły zwycięstwa nietknięte.
2. `gra/src/main.ts` (`pokazEkranPorazki`): przekazany callback no-op (komentarz: gameOver zostaje true, tury nie ruszają). Stan porażki nie jest cofany.
3. `gra/tools/defeat-screen-return-live-test.cjs` (nowy): realny Chromium, `?playtest=mapa`, bundle Vite zbudowany do katalogu tymczasowego (bez `npm run build`), trzy rozmiary okna.

## Wyniki bramek (surowe wyjście z ostatnich przebiegów)

- Build Vite bazy+poprawki (do katalogu tymczasowego, poza repo): `✓ built in 17.87s`, EXIT 0.
- `tsc --noEmit -p tsconfig.json`: EXIT 0, 0 linii `error TS`.
- `node tools/defeat-screen-return-live-test.cjs <scratch>`: EXIT 0, `WYNIK: pass=28 fail=0`. Rozmiary 1280x720, 1366x768, 1920x1080: każdy z R1 (realna porażka po endTurn), R2 (przycisk obecny, klikalny, `scrollHeight <= clientHeight`, w viewport), R3 (overlay usunięty, gameOver=true), R4 (endTurn zablokowany, tura bez zmian), R5 (środek ekranu nie trafia w overlay), C (zero pageerror/console.error).
- Mutacja (przycisk wyłączony przez `(false && onReturnToMap)`): test EXIT 2, `FAIL ... R2 przycisk „Wróć na mapę” jest na ekranie porażki -- ["Wczytaj grę","Rozpocznij od nowa"]` oraz `FAIL ... R2 przycisk widoczny ... -- null`. Plik po mutacji przywrócony z kopii i sprawdzony `git diff --stat`.
- `node tools/defeat-screen-summary-test.cjs`: EXIT 0, `passed=25 failed=0`.
- `node tools/victory-screen-test.cjs`: EXIT 0, `11 passed, 0 failed`.
- `node tools/defeat-last-city-test.cjs`: EXIT 0, `14 passed, 0 failed`.

## Zmierzone szczegóły na żywo (3 rozmiary, identyczne)

- Przyciski ekranu porażki po poprawce: `["Wczytaj grę","Wróć na mapę","Rozpocznij od nowa"]`.
- Ekran mieści się bez przewijania i przycisk jest w viewport na każdym z trzech rozmiarów.
- Po kliknięciu: `overlayCount=0`, `gameOver=true`, `turn=2` (tura porażki bez zmian po powrocie), `centerHitOverlay=false`.

## Poziom pomiarowy (zasada MAKSYMALNEGO poziomu)

- Test wykonany na domyślnym ustawieniu hooka `?playtest=mapa` (bez przestawiania suwaków w formularzu nowej gry). NIE ZMIERZONO na poziomie Trudny / Koszty x4 / kultura, dyplomacja, barbarzyńcy Trudny / rivers=9 / civTypesCount=14. Powód: hak `__defeatTestDebug` nie ustawia tych parametrów, a zmiana przez formularz nie była wykonana w tej rundzie. Ta poprawka dotyczy wyłącznie wyglądu i obsługi przycisku overlay; nie zależy od poziomu trudności, więc wynik nie zmienia się w sposób przewidywalny z suwakami. Do domknięcia przez Evaluator/FC, jeśli wymagane.
- Menu (Zapisz/Wczytaj/Nowa gra) po powrocie: NIE ZMIERZONO kliknięciem w przycisk menu HUD. Potwierdzone jedynie, że overlay nie przykrywa ekranu (centerHitOverlay=false) i że gra nie blokuje interakcji overlayem.

## Odchylenie od allowlisty (do decyzji orkiestratora)

- `gra/tools/defeat-screen-summary-live-test.cjs`: zmieniona asercja „dokładnie dwa przyciski” na „trzy przyciski z Wróć na mapę” (5 linii). Plik spoza allowlisty; bez tej zmiany test żywy czerwieniałby po poprawce z powodu oczekiwania dwóch przycisków. Test jednostkowy `defeat-screen-summary-test.cjs` nie wymagał zmiany (nie przekazuje callbacka, więc nadal dwa przyciski).

## Ryzyka i uwagi

- Po powrocie na mapę gra jest w stanie `gameOver=true`: endTurn blokowany (potwierdzone R4). Zgodne z dispatchem („gra pozostaje w stanie porażki”). Gracz może oglądać mapę; ponowne wejście w „Wczytaj/Nowa gra” nadal przez inne przyciski HUD, których nie zmierzono.
- Overlay porażki nie pojawia się ponownie po zamknięciu; to celowe (bez zmian w logice porażki).
- Brak zmian w `checkDefeat`, `checkVictory`, `gra/data`, zapisie.

## ZMIANY-COMMIT

Commit kodu i raportu: patrz SHA w polu `sha` odpowiedzi StructuredOutput (czubek gałęzi detached). Pliki: `gra/src/ui/victoryScreen.ts`, `gra/src/main.ts`, `gra/tools/defeat-screen-return-live-test.cjs` (nowy), `gra/tools/defeat-screen-summary-live-test.cjs` (poza allowlistą, patrz wyżej), `dyspozycje/autobot/runs/R-WEB-DEFEAT-SCREEN-RETURN-TO-MAP-Q1/10-operator-claude.md`.

## TESTY (podsumowanie)

- Live Chromium 3 rozmiary: pass=28 fail=0.
- Mutacja: czerwona (potwierdzona).
- Unit: defeat-screen-summary 25/0, victory-screen 11/0, defeat-last-city 14/0.
- tsc: 0 błędów. Build: OK.

## BLOKADY

- Brak twardych blokad. Odchylenie od allowlisty (test żywy summary) wymaga akceptacji orkiestratora.
- NIE ZMIERZONO: poziom maksymalny ustawień (patrz wyżej), klik w menu HUD.

## RUNDY

1/5. Ostatni werdykt: brak (Operator). Decyzja wymagana: brak twardej; do zatwierdzenia odchylenie allowlisty.

## UWAGI-DLA-ORKIESTRATORA

- Gałąź bazowa dispatchu nie zawiera katalogu `dyspozycje/autobot/runs/R-WEB-DEFEAT-SCREEN-RETURN-TO-MAP-Q1/` na `main`; raport utworzono w tej worktree.
- Zadanie #257 (DEFEATMAP) i #234 (kandydat 1) dotyczą tej samej naprawy.

NASTĘPNY KROK: Evaluator (SONNET) — weryfikacja diffu, mutacji i odchylenia allowlisty; potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
