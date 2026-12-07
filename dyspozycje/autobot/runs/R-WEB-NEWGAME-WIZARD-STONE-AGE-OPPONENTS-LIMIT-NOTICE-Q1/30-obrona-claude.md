# R-WEB-NEWGAME-WIZARD-STONE-AGE-OPPONENTS-LIMIT-NOTICE-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-NEWGAME-WIZARD-STONE-AGE-OPPONENTS-LIMIT-NOTICE-Q1
GOAL: napis w kreatorze o limicie rywali w Epoce Kamienia (N z danych, M = N-1), bez zmiany liczby rywali (Q104=C). Runda obrony: zamknięcie zarzutów Evaluatora z 20-evaluator-claude.md (c34dfde29).
ZMIANY-COMMIT: poprawka tylko w `gra/tools/newgame-stone-age-opponents-notice-test.cjs` (allowlista OK). `gra/src/ui/newGameFlow.ts` bez zmian względem kandydata 308c37edd.
BAZA: kandydat 308c37edd (refs/keep/GROWTHAI-r2-cand = 1624c14c7 jako baza kandydata).

## Odpowiedzi na zarzuty Evaluatora

1. ZARZUT 1 (test nie chroni podpięcia w UI) — PRZYJĘTE i naprawione.
   Dodano pkt 5 w teście: `renderSettStep` (newGameFlow.ts) musi zawierać `const stoneNotice = stoneAgeRivalsLimitNotice(` oraz `if (stoneNotice) host.appendChild(el('div', 'sett-note stone-opp-notice', stoneNotice));`.
   Dowód (mutacja na pliku, po przywróceniu identyczny z kandydatem, `cmp` OK):
   - mutacja C `if (false && stoneNotice) host.appendChild` → test CZERWONY: `AssertionError: renderSettStep nie dołącza napisu o limicie rywali do hosta kreatora` (EXIT 1).
   - Poprzednio ta sama mutacja przechodziła na zielono (zarzut potwierdzony, teraz zamknięty).

2. ZARZUT 2 (Kamień/Standardowy bez napisu) — ODRZUCONE z DOWODEM.
   Dispatch GOAL pkt (1) wprost wymaga: „w kreatorze po wybraniu Epoki Kamienia (i tylko wtedy, gdy maksimum rywali wynika z liczby cywilizacji epoki, nie z rozmiaru mapy)”. Przy Standardowym maksimum rywali (6) wynika z mapy (limit mapy 7 < pula 8), więc napis nie ma być pokazany. Implementacja realizuje ten warunek literalnie; test pkt 2 to pinuje.
   UWAGA DLA ORKIESTRATORA (nie rozstrzygam sam): w dispatchu jest sprzeczny przykład zrzutu Playwright „(kreator, Kamień, Standardowy)”, który wskazuje wariant, w którym napis jest ukryty. Jeśli właściciel chce napis także przy Standardowym, to decyzja produktowa: zmiana warunku `mapMax < epochN` w `stoneAgeRivalsLimitNotice` oraz pkt 2 testu. Nie zmieniano.

3. ZARZUT 3 (kruchość ekstrakcji źródła) — PRZYJĘTE częściowo: dodano asercję, że wyciągnięte źródło zawiera `maxCivTypesForStartEpoch(` i `civTypesTripleForMapLabel(` (zmiana formatu pliku daje czytelny komunikat zamiast cichego błędu). Pełna odporność na formatowanie nie była celem; pozostaje świadomie jako drobne.

4. ZARZUT 4 (brak zrzutu w przeglądarce) — NIE ZMIERZONO. Zrzut wymagałby uruchomienia aplikacji (build/dev w gra/ jest zakazany dispatchem). Wygląd: istniejąca klasa `.sett-note` i ponowny render() przy zmianie map_size, bez nowego CSS. Do weryfikacji wizualnej przez właściciela / osobny temat.

## Testy (surowe wyjścia, worktree wf_4a97cb53-be1-3, po `npm ci --ignore-scripts`)

- `node tools/newgame-stone-age-opponents-notice-test.cjs` → `newgame-stone-age-opponents-notice-test: OK (N=8, M=7, 5 grup asercji)` EXIT 0
- Mutacja B (`mapMax < epochN` → `mapMax < 0`) na pliku, przywrócenie z kopii: test CZERWONY (AssertionError) — wykryta.
- Mutacja C (wyłączenie podpięcia w renderSettStep): test CZERWONY — wykryta.
- Po przywróceniu: test OK, EXIT 0.
- `npx tsc --noEmit` → EXIT 0.
- Pozostałe bramki z dispatchu (logic-test, tech-tree, research, unit-replace, combat, wiki-rules-text-guard, difficulty-desc): nie uruchamiane ponownie — zmiana dotyka wyłącznie pliku testu, `newGameFlow.ts` identyczny z kandydatem, na którym Operator i Evaluator zanotowali wyniki (zielone).
- `newgame-ai-opponents-count-honored-test`: nie istnieje na bazie (tylko refs/keep/AICOUNT-r1-fc) — NIE URUCHOMIONO.
- Zrzut w przeglądarce: NIE ZMIERZONO.

## Dyscyplina i granice

- Liczba rywali, rooster, civs.json, ui-params.json, wikiBundle.json, WERSJE.md, gra-robocza/, rust-port/: nietknięte.
- Nie wywoływano narzędzi tworzących sesje/zadania, nie pushowano, nie deployowano.
- Commit tylko wymienionych ścieżek (`git add <ścieżka>`), bez `-A`.

RUNDY: 2/5
BLOKADY: brak techniczny. Otwarte do decyzji orkiestratora: (a) czy napis ma być także przy Standardowym (sprzeczność dispatchu, pkt 2 testu); (b) zrzut wizualny NIE ZMIERZONO.
NASTĘPNY KROK: Final Control (Sonnet) na czubku tej obrony; wynik zależy od rozstrzygnięcia (a).
DEPLOY/PUSH: NIE WYKONANO
