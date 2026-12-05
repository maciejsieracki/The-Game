# OBRONA — runda 2/5 (ta sama runda Operatora, obrona po Evaluatorze)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-NEWGAME-WIZARD-REMEMBER-SETTINGS-NOTICE-RESET-Q1
GOAL: Domknąć lukę testową zgłoszoną przez Evaluatora (commit b5f92e9ab): test ma wykrywać złamanie strażnika `prefsFromStorage` w `paintNewGameNotice`, czyli napis „Ustawienia z ostatniej gry” nie może pojawić się bez zapisu (świeża instalacja lub po „Przywróć domyślne”) przy ręcznej zmianie ustawienia.
KANDYDAT: f88c49fc2d143671552d6e64ff2af1be01b22bc7 (checkout --detach)

## Odpowiedź na zarzut nr 1
PRZYJMUJĘ. Test nie miał asercji „bez zapisu ręczna zmiana nie pokazuje napisu”. Dowód luki: mutacja `prefsFromStorage && n > 0` → `n > 0` przechodziła z 0 FAIL.

Poprawka (tylko `gra/tools/newgame-prefs-notice-reset-test.cjs`, kod gry bez zmian):
- nowy helper `manualBarbariansOffStandard(page)`: ręczna zmiana Barbarzyńców z Normalnego (strzałka w głównej siatce kroku 4), zwraca liczbę oznaczeń;
- scenariusz 1 (świeża instalacja): po ręcznej zmianie — oznaczenie pojawia się (sprawdzenie, że odchylenie zaszło) ORAZ `.np-title` nie istnieje;
- scenariusz 3 (po „Przywróć domyślne”): to samo, po resecie, przed kolejnym zapisem.

## Wynik na kandydacie (poprawiony test, gra bez zmian)
Komenda: `cd gra && PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome node tools/newgame-prefs-notice-reset-test.cjs`
Wynik surowy: `WYNIK: 38 OK, 0 FAIL`.
Nowe asercje w surowym wyjściu:
- `świeża instalacja + ręczna zmiana Barbarzyńców: oznaczenie pojawia się (zmierzone: 1)` OK
- `świeża instalacja + ręczna zmiana: napis „Ustawienia z ostatniej gry” NIE pojawia się` OK
- `po resecie + ręczna zmiana Barbarzyńców: oznaczenie pojawia się (zmierzone: 1)` OK
- `po resecie + ręczna zmiana: napis „Ustawienia z ostatniej gry” NIE pojawia się` OK

## Mutacja (dowód, że test wykrywa lukę)
Kopia `gra/src` i `gra/data` w scratchpadzie (`GAME_ROOT`), w `newGameFlow.ts` zamiana `if (prefsFromStorage && n > 0) info` na `if (n > 0) info`.
Wynik surowy: `WYNIK: 36 OK, 2 FAIL`, FAIL:
- `świeża instalacja + ręczna zmiana: napis „Ustawienia z ostatniej gry” NIE pojawia się [zmierzone: 1]`
- `po resecie + ręczna zmiana: napis „Ustawienia z ostatniej gry” NIE pojawia się [zmierzone: 1]`
Luka z zarzutu jest zamknięta.

## Pozostałe bramki
- Zmiana obejmuje wyłącznie plik testu (`newgame-prefs-notice-reset-test.cjs`). Kod `newGameFlow.ts` nie zmieniony względem kandydata.
- NIE ZMIERZONO w tej rundzie: `tsc`, 5 bramek referencyjnych + unit-power, `newgame-defaults` 62/0, `adv-apply-btn` 87/0, `settings-layout-reposition`. Powód: zmiana dotyczy tylko testu, a dispatch pozwala na pełne bramki po zmianie kodu gry. Jeśli orkiestrator wymaga ich przy FC, trzeba je uruchomić przed integracją.
- Test w tym worktree wymagał `gra/node_modules`; podłączono dowiązanie symboliczne do `wf_278a25eb-151-3/gra/node_modules` (nie commitowane).

## Uwagi dla orkiestratora
- Test uruchamia się na `/usr/bin/google-chrome` (przez `PLAYWRIGHT_CHROMIUM_EXECUTABLE`); w tym środowisku nie ma `~/.cache/ms-playwright`.
- Zrzuty z uruchomienia trafiły do `dyspozycje/.../evidence/` w worktree i nie są commitowane (tylko plik testu i ten raport).

ZMIANY-COMMIT: patrz sekcja „SHA” w polu sha (commit obejmuje `gra/tools/newgame-prefs-notice-reset-test.cjs` i `dyspozycje/autobot/runs/R-WEB-NEWGAME-WIZARD-REMEMBER-SETTINGS-NOTICE-RESET-Q1/30-obrona-claude.md`)
TESTY: 38 OK, 0 FAIL na kandydacie; mutacja: 36 OK, 2 FAIL (wykryta)
BLOKADY: brak
RUNDY: 2/5 (obrona tej samej rundy)
NASTĘPNY KROK: Evaluator/Final Control na nowym commicie; bramki referencyjne przy FC, jeśli wymagane
DEPLOY/PUSH: NIE WYKONANO
