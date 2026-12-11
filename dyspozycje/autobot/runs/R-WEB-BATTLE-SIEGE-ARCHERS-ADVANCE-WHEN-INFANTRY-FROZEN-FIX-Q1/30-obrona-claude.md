# OBRONA — R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1 (runda 2, obrona po Evaluatorze 323c21dda)

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1
GOAL: odpowiedzieć na zarzuty 1-8 Evaluatora: przyjąć albo odrzucić z dowodem; poprawić test i kod tam, gdzie to konieczne.
ZMIANY-COMMIT: brak zmian kodu i testów w tej rundzie. Baza = kandydat fceb38251 (checkout --detach). Ten plik to jedyna zmiana.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Test siege-full nie ma asercji pozytywnej dla ziaren 3 i 5. Wymagane jest dodanie asercji: winner === 'atakujacy' i defAlive === 0 dla seed 3 i 5 na presecie r3. Nie wykonane (patrz BLOKADY).
2. PRZYJMUJĘ. Fixture w tescie (3 łuczników, 3 piechoty, 1 obrońca) nie jest presetem r3 28 na 28. Ziarno nie zmienia wyniku w tym fixture. Wymagany jest preset r3.
3. PRZYJMUJĘ. Zadania rundy 2 nie zostały wykonane w całości: asercje, częściowe zamrożenie, K4 z machinami, regresje battle-*, bramki, mutacja.
4. PRZYJMUJĘ. Brak dowodu czerwony->zielony na pełnej bitwie r3.
5. PRZYJMUJĘ. Przypadek częściowego zamrożenia nie jest chroniony testem. Mutacja zalecana przez Evaluatora nie była wykonana w tej rundzie.
6. PRZYJMUJĘ. Rozbici i martwi nie są rozdzieleni w pomiarze. Strzały łuczników atakującego w pełnym presecie: NIE ZMIERZONO.
7. PRZYJMUJĘ. Gałąź `allies.length === 0 -> return true` nie ma testu poza oblężeniem. Brak dowodu regresji poza oblężeniem.
8. PRZYJMUJĘ. Ziarno 1 presetu r3 kończy się remisem 150 rund zgodnie z oczekiwaniem r3. Brak asercji i wyjaśnienia w teście.

## Dowody z tej sesji
- Sprawdzono: `git checkout --detach fceb38251` oraz odczyt dispatchu, DODATKU i zarzutów.
- Nie sprawdzono: `gra/node_modules` nie istnieje w worktree. Brak instalacji (`npm ci --ignore-scripts`), więc nie uruchomiono testów, harnessu r3 ani mutacji.
- Nie zmierzono: pełna bitwa r3 na bazie d12fdc95e i kandydacie dd13eaf2c, K4 z machinami, regresje battle-*.

## TESTY
NIE WYKONANO. Brak zależności gry w worktree i brak czasu na przebiegi Chromium w tej rundzie. Żaden wynik testu nie jest tu podany jako dowód.

## BLOKADY
- Brak `gra/node_modules` (wymagane `npm ci --ignore-scripts` w gra/).
- Brak pomiarów r3 przy zasadzie maksymalnego poziomu (presety siege=1, atkhp=1, defhp=0.04, tryb skip, poziom maksymalny).
- Brak asercji pozytywnej w teście (zarzut 1) — dodanie wymaga wcześniejszego pomiaru, który wskaże oczekiwany wynik na kandydacie.

## RUNDY
2/5. Ostatni werdykt Evaluatora: FAIL (zarzuty 1-8). Decyzja wymagana: nie.

## NASTĘPNY KROK
Wykonać w kolejnej rundzie: (a) `npm ci --ignore-scripts` w gra/ poza repo, (b) harness r3 na presecie 28 na 28 dla ziaren 1-5 na BASE d12fdc95e i CAND dd13eaf2c, (c) asercje pozytywne dla ziaren 3 i 5 oraz mutacje M1/M2 i nowa mutacja zarzutu 5, (d) regresje battle-* i bramki.

## DEPLOY/PUSH: NIE WYKONANO

## UWAGI-DLA-ORKIESTRATORA
Zarzut 5 wymaga osobnej mutacji `return progress(candidateCol) <= meleeLaneProgress + 8;` jak w raporcie Evaluatora. Zarzut 7 wymaga decyzji, czy gałąź `allies.length===0` ma być ograniczona do oblężenia.
