STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GROWTH-DIFFICULTY-BONUS-AI-INVERSE-AND-DESC-Q1
GOAL: obrona r1: odpowiedź na zarzuty Evaluatora (62fb114ee) do kandydata e0ee67310; poprawka testu produkcyjnego AI; reszta zarzutów z dowodem lub jako otwarta luka.
BAZA: e0ee67310806ef15ac23f5d3e05cd6e39a4444dc (kandydat), worktree --detach.

ZMIANY-COMMIT:
- gra/tools/civ-matrix-difficulty-test.cjs: +9 linii; dwie nowe asercje na ścieżce produkcyjnej (applyPostCentralPopulationGrowth) dla listowanej cywilizacji AI (właściciel 8, humanOwnerIds [0], era 1), tempo maksymalne wysoki (x1,5): Normalny vs Łatwy = +1,5 p.p., Trudny vs Łatwy = +3 p.p. Nie osłabiono żadnej asercji.
- Dodatkowa lokalna praca: npm ci --ignore-scripts w gra/ (node_modules, ignorowane przez git).

ODPOWIEDZI NA ZARZUTY:
1. (pomiar skutku 2 ziarna x 40 tury, AI Łatwy/Normalny/Trudny) — PRZYJMUJĘ jako lukę otwartą. Brak zmierzonego przebiegu partii w tej rundzie: nie ma w repo gotowego headless runnera pod ten pomiar, a pełna partia 40-turowa x 2 ziarna x 3 poziomy nie mieści się w rundzie. NIE ZMIERZONO. Skutek potwierdzony wyłącznie testem produkcyjnym (punkt 3), nie partiami.
2. (etykieta „Trudność gracza” w panelu miasta dla miast AI) — PRZYJMUJĘ jako osobny drobny temat. gra/src/ui/cityPanel.ts (l. 5760, 5828) jest poza ALLOWLISTĄ tego tematu, więc nie zmieniałem go w tej rundzie (zmiana wymagałaby przekroczenia allowlisty = FAIL). Etykieta jest w tej chwili myląca dla miast AI z premią.
3. (brak testu produkcyjnego dla AI Normalny i Trudny) — PRZYJMUJĘ i NAPRAWIONE w tej rundzie (patrz ZMIANY-COMMIT). Wynik: PASS Normalny vs Łatwy (+1,5) i Trudny vs Łatwy (+3) — w `node tools/civ-matrix-difficulty-test.cjs`: 64 passed, 6 failed (6 FAIL to przedistniejące asercje ścieżki ludzkiej i hotseat, patrz TESTY).
4. (opis „AI +2% na turę” w kreatorze nie zastrzega cywilizacji tej samej co gracz ani barbarzyńców) — PRZYJMUJĘ jako pytanie do właściciela, bez zmiany tekstu w tej rundzie. Zmiana brzmienia opisu to decyzja o treści gry, nie poprawka kodu. Kod zgodny z założeniem (a) z raportu 10: civKey null / barbarzyńcy = 0 (turn-economy.ts growthCivMapForSameTypeRivals; population-growth-v85.ts populationGrowthDifficultyBonus).

TESTY:
- Wykonane: `cd gra && node tools/civ-matrix-difficulty-test.cjs` -> 64 passed, 6 failed (przed zmianą: 62 passed, 6 failed). Sześć FAIL: „production Easy/Normal/Hard”, „production Normal total equals pure consumer total”, „hotseat human owner 7”, „AI owner outside human seats”. Te linie NIE zostały zmienione przez e0ee67310 (diff HEAD~1 dotyka tylko linii AI w tym pliku, ścieżka człowieka nietknięta), a przyczyną jest stały tempo wysoki x1,5 w runPostCentral wobec oczekiwań liczonych dla x1,0 (got 17.25 vs want 11.5 itd.). Nie naprawiałem — poza zakresem tej rundy (dług testowy, osobny temat).
- Nowe asercje: PASS „production AI civ Normal adds +1 p.p. (x1.5 max pace)”, PASS „production AI civ Hard adds +2 p.p. (x1.5 max pace)”.
- Pomiar skutku partii: NIE ZMIERZONO (patrz zarzut 1).
- git diff --check: czysto.
- Nie uruchamiałem npm run build/dev w gra/ (zakaz).

BLOKADY:
- Brak 00-dispatch-DODATEK-claude.md w gałęzi origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 (sprawdzone przez git show; pracuję wg 00-dispatch.md).
- Luki otwarte (nie blokują tej rundy jako PASS-WITH-NOTES): zarzut 1 (pomiar partii), zarzut 2 (cityPanel poza allowlistą), zarzut 4 (treść opisu — pytanie do właściciela).

RUNDY: 2/5
NASTĘPNY KROK: Evaluator (SONNET) — weryfikacja nowych asercji i poprawnego zakresu zarzutów 2 i 4 jako uwag; po PASS Final Control.
DEPLOY/PUSH: NIE WYKONANO
