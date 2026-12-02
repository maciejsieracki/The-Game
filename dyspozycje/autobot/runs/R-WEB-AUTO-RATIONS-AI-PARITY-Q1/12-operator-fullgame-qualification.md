# Operator — kwalifikowana próba pełnej gry: Auto-Żywienie z zapasów

Data: 2026-12-02. WIP: `2c0a24602b9c208318e7dfed3528e663bcea7738`; raport lokalny commit `e7fce41f8` (odświeżony wynik w następnym commicie). Operator gpt-6-luna/high. Zakres kwalifikacji z `00-dispatch.md`, kontynuacja po raportach 10/11/20.

## Środowisko i izolacja

- Worktree `/dev/shm/ration-choice-wip`, gałąź `codex/auto-rations-stockpile-choice`.
- Przed pierwszym biegiem overlay `/` 100% (0 wolnego); `/dev/shm` miało 983 MB wolnego. Budowa Vite (106 MB), Chromium profiles i tymczasowe dane skierowano do `/dev/shm`.
- Przed uruchomieniem pierwszego Chromium i po finalnym biegu `ps` nie wykazał aktywnej cudzej instancji. Finalny Chromium zakończył się, slot zwolniony; nie wykonano push.

## Żywa rozgrywka — PASS z ograniczeniem scenariusza

Zbudowano produkcyjny Vite bundle z WIP i uruchomiono go w Chromium przez localhost. Istniejący hook `__nnsMeasureDebug.startGame()` wywołał rzeczywiste `doStartGame()`; seed `687221`, mała mapa, 4 typy cywilizacji, 1 miasto-państwo. Po zakończeniu nakładki generowania mapy hook `foundFirstCity()` założył miasto. Samochód harnessu nie zmieniał logiki gry.

- Start: tura 1, 8 miast ogółem, miasto gracza założone, świat gotowy.
- Rzeczywisty panel Spichlerza otwarto przez klik HUD. Checkbox „Korzystaj z zapasów” był off, następnie interakcja UI ustawiła go on.
- Wykonano produkcyjną ścieżkę tury przez `__eraTestDebug.endTurn()` (wywołuje `advanceSeat()`), tura przeszła 1→2.
- Zamknięto panel Spichlerza jego przyciskiem, następnie zapisano przez menu pauzy → „Zapisz grę” → dialog slotu i wczytano ten slot przez menu pauzy → „Wczytaj grę”. Indeks IndexedDB zawierał `thegame-saves` i `thegame-fsa`.
- Po wczytaniu gra pozostała w turze 2, checkbox w produkcyjnym panelu nadal był on. Wystąpiło 0 `pageerror`.
- Zrzut po wczytaniu: [12-live-stockpile-after-load.png](12-live-stockpile-after-load.png). Pełny JSON biegu: [12-live-stockpile-result.json](12-live-stockpile-result.json).

**Ograniczenie preview vs wynik:** przed pierwszą turą panel prawidłowo wyświetla „Podsumowanie tury pojawi się po zakończeniu pierwszej tury”, więc ten bieg nie ma prognozowanego wiersza przyrostu zapasów do porównania. Po turze 1 panel pokazuje „Przyrost zapasów 0”, a faktyczny zapas po turze wynosi 0 (zgodność, ale trywialna). Ten seed i początkowy stan nie utworzyły deficytu ani użycia dodatniego zapasu. Nie przedstawiam tego jako dowodu zachowania przy deficycie. Testy komponentowe i funkcji produkcyjnych nadal dowodzą scenariuszy deficytu.

## Rekwalifikacja względem aktualnego GitHub main

Po zakończeniu próby pobrano rzeczywisty `origin/main`: `0cdf93d0f` (FALA 950; aktualizacja T60 wojny epoki Kamienia). WIP pozostaje oparty na `a0639978` zgodnie z dispatch; bieżąca próba uruchomiła kandydata WIP.

Analiza diffów `a0639978..origin/main` i `a0639978..WIP`:

- zmiana T60 w `gra/src/main.ts` dotyczy progu wojny Kamienia: komentarze/wybór `playerPoolStartTurn` około linii 2.6k, 46.6k i 47.9k;
- zmiany Auto-Racji w tym samym pliku są w oddzielnych hunkach (około linii 23.4k–24.1k, 30.3k, 42.9k, 44.4k i 53.5k); `merge-tree` nie zgłosił konfliktu zawartości `main.ts`;
- T60 dodatkowo zmienia `forced-war-stone.ts`, `war-rules-params.json`, testy wojny i bundel ROBOCZA, bez dotykania plików produkcyjnych Auto-Racji;
- `merge-tree` wykazał konflikt dopisku tylko w `dyspozycje/REJESTR-PROSB-I-ZADAN.md` (oba tematy dopisują na końcu). Rejestr trzeba scalić przy późniejszej integracji. Nie scalano ani nie przebudowano nowego `main` w tej próbie.

Wniosek ograniczony do tej kwalifikacji: zmiana T60 nie dotyka logiki Auto-Racji ani użytych ścieżek tury/zapisu. Bieg sprawdza kod kandydata sprzed T60; nie zastępuje testu po integracji na aktualnym main.

## Testy uruchomione ponownie

- `npm run typecheck` — PASS.
- `auto-wyzywienie-flow-balance-test.cjs` — 22/22.
- `auto-wyzywienie-live-recalc-test.cjs` — 65/65.
- `auto-wyzywienie-kosztarmii-kryterium-test.cjs` — 18/18.
- `autowyzywienie-rowny-wzrost-test.cjs` — 60/60.
- `auto-wyzywienie-bilans-clamp-test.cjs` — 22/22.
- `default-food-ration-test.cjs` — 26/26.
- `pr141-saveload-mp-f05-g11-behavior-test.cjs` — PASS; ograniczona egzekucja źródłowa, nie pełna gra ani nowe pole Auto-Żywienia.
- Łącznie te bramki: 213 asercji. Test Chromium kontrolki 91/91 oraz pozostałe asercje składające się na 304/304 są udokumentowane jako odtworzone w `20-evaluator-stockpile-choice.md`.
- `git diff --check` — PASS.

## Werdykt Operatora

**PASS-WITH-NOTES dla ustawienia per fotel, produkcyjnej tury i zapisu/wczytania przez prawdziwe menu.** Po wczytaniu ustawienie pozostaje włączone. **Ograniczenie:** brak żywego niedoboru i niebanalnego porównania prognozy z wynikiem. Wartość 0 zgadza się po turze, ale nie kwalifikuje przelewania zapasu. Współczesny main T60 nie dotyka kodu Auto-Racji, choć przed późniejszą integracją trzeba zaktualizować bazę i scalić końcowy wpis rejestru.
