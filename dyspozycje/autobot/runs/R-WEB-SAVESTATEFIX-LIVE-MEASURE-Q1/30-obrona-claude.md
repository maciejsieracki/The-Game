# R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 — obrona Operatora (runda 1, odpowiedź na FAIL Evaluatora a9d0ff186)

STATUS: PASS-WITH-NOTES (pomiar live nadal NIE_ZMIERZONO; zarzuty rozpatrzone, dowody poniżej)
DOMAIN: GAME
TEMAT: R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1
GOAL: zmierzyć na żywo (A) licznik cudu AI po wczytaniu, (B) wznowienie tury AI po zapisie z okna przedbitewnego; albo kwalifikowane NIE_ZMIERZONO z realnym powodem.
ZMIANY/COMMIT: tylko ten plik raportu. Brak zmian w `gra/src`, `gra/data`, `gra/tools` (allowlista). Kandydat do obrony: b203faf83 (baza 554a62e45).
TESTY: NIE_ZMIERZONO (A) i NIE_ZMIERZONO (B). W tej rundzie NIE uruchamiano Chromium ani vite build: dla pomiaru kwalifikującego brakuje haka, który ustawia poziom maksymalny i sterowanie oknem przedbitewnym (szczegóły niżej, pkt 2 i 6). Nie wykonano pomiaru niekwalifikowanego, bo jego wynik nie mógłby być podany jako pomiar na poziomie maksymalnym. Brak JSON-ów i zrzutów (zgodnie z kryterium: nie podaję liczb spoza pomiaru).
BLOKADY: (1) Brak haka startu z ustawieniami maksymalnymi: `__cityStateStartUnitsTestDebug.startNewGame` (`gra/src/main.ts:32833`) przyjmuje tylko `csDifficulty`, `cityStatesCount`, `gameDifficulty`, `wzrostSurowcowZEpoka`; w ciele ma na sztywno `kosztJednostekPace: 'niski'`, `seed: 778899`, `cityLimitBase: 10`. Hak `__aiBuildingsTestDebug.startNewGame` (`main.ts:35347`) przyjmuje `seed` i `civTypes`, ale ma na sztywno `difficulty: 'Normalny'` i `kosztJednostekPace: 'niski'`. Żaden istniejący hak nie ustawia Trudnego ani kosztów x4 (wysokie). (2) Brak haka zewnętrznego do stanu wewnętrznego: `aiCmdResume` i `aiTurnAwaitingBattle` są zmiennymi domknięcia w `main.ts` (deklaracje ok. 14973-14974) i nie są eksponowane przez `dumpState` ani inny hak; dlatego runner nie może sam potwierdzić, czy `aiCmdResume` jest niepusty, a scenariusz (B) musi polegać na obserwacji skutków. (3) Scenariusz (B) wymaga okna przedbitewnego w turze AI, które nie jest wywoływane żadnym istniejącym hakiem; patrz pkt 5. (4) Scenariusz (A) wymaga, by licznik `aiWonderStuckTurnsByOwner` był > 0; naturalne wystąpienie nie jest zweryfikowane (pkt 4).
RUNDY: 1/5 (runda obrony tej samej rundy pomiarowej). Ostatni werdykt Evaluatora: FAIL. Decyzja wymagana: TAK, zob. NASTĘPNY KROK.
NASTĘPNY KROK: orkiestrator decyduje, czy zlecić temat z dopuszczonym hakiem (poza allowlistą tej rundy: zmiana `gra/src` w `?civTest=1`, np. parametry `difficulty`, `kosztJednostekPace`, `seed` i eksport `aiCmdResume`/`aiTurnAwaitingBattle` tylko przy `isCivTestEnabled`). Bez tego pomiar A i B pozostaje NIE_ZMIERZONO na poziomie maksymalnym.
DEPLOY/PUSH: NIE WYKONANO

## Rozpatrzenie zarzutów Evaluatora

### Zarzut 1 — brak jakiejkolwiek próby pomiaru
PRZYJMUJĘ. Poprawne stwierdzenie: w 10-operator-claude.md brak prób pomiaru, a powód „brak harnessu” był błędnie sformułowany, bo napisanie `savestate-live-*.cjs` jest w allowliście. Rzeczywisty powód braku kwalifikującej próby: pkt 2 i 6 (brak haka na poziom maksymalny i brak eksportu stanu AI). Nie uruchomiono Chromium w tej obronie, bo wynik na poziomie innym niż maksymalny nie byłby zgodny z ZASADĄ TESTOWANIA z dispatchu, a zmiana haka jest poza allowlistą.

### Zarzut 2 — fałszywa blokada: brak haka seeda
PRZYJMUJĘ część dotyczącą seeda: `civTestSeedOverride` istnieje (`gra/src/game/civ-test-hooks.ts:119`, parametr `?civTest=1&civSeed=<n>`, potwierdzone odczytem). Zapisane w raporcie zdanie „brak haka startu z kontrolowanym seedem” było nieprawdziwe. Jednocześnie ODRZUCAM twierdzenie, że seed jest w pełni sterowalny dla tego haka: `grep -rn civTestSeedOverride gra/src` daje cztery trafienia: definicja `civ-test-hooks.ts:119`, import `main.ts:199`, `main.ts:2159` (`const SEED = ... civTestSeedOverride(location.search) ?? Math.random...`) i `main.ts:52209` (`playtestRunSeed`). Hak `__cityStateStartUnitsTestDebug.startNewGame` (`main.ts:32833-32870`) wywołuje `doStartGame` z `seed: 778899` na sztywno, więc parametr URL nie zmienia seeda tego startu. Czy `main.ts:2159` nadpisuje seed startu, NIE ZWERYFIKOWANO (nie czytano ścieżki `doStartGame`). Dla haka `__aiBuildingsTestDebug` seed jest z `opts.seed ?? 778899`. Wzorce save/load w `gra/tools` (np. `saveload-praca-pool-live-test.cjs`, `ai-plus10-live-roundtrip-test.cjs`) są zbadane: używają tego samego haka `startNewGame` ze stałymi ustawieniami, więc nie dają poziomu maksymalnego.

### Zarzut 3 — fałszywe twierdzenie o braku KOLEJKA-PRZEJECIA-20261130.md
PRZYJMUJĘ. Plik istnieje na `origin/codex/auto-infra-roads-frontier-intake:dyspozycje/autobot/KOLEJKA-PRZEJECIA-20261130.md`. Odczytane wpisy SAVESTATEFIX: wiersz 8 (tabela, „Weryfikacja po SAVESTATEFIX”, WAITING, pomiar), wpisy ok. wierszy 260, 288, 298, 303, 310. Treść istotna dla pomiaru: „Brak odzyskanego commita nowszego wznowienia tury AI i naturalnego dowodu niepustego aiCmdResume” (wiersz 260); „Gra dopuszcza zapis z widocznego okna przedbitewnego w trakcie tury AI; snapshot nie zapisuje aiCmdResume” (wiersz 288); „Operator prowadzi próbę pary przez lokalny HTTP z przypiętym runnerem i hashem buildu” (wiersz 303). Odczytano też `runs/R-WEB-SAVESTATEFIX-AI-RESUME-RECOVERY-Q1/00-dispatch.md` z tej samej gałęzi: wymaga „logu przed zapisem, po wczytaniu i po wznowieniu” i kwalifikowanego testu z naturalnym `aiCmdResume`, a przy braku scenariusza — konkretnej blokady. Nie odzyskano commita runnera (wpis z wiersza 260 mówi, że go brak), więc tej ścieżki nie da się użyć jako gotowego narzędzia.

### Zarzut 4 — scenariusz (A) niepodjęty z błędnym uzasadnieniem
PRZYJMUJĘ. Uzasadnienie „wymuszanie licznika byłoby ustawianiem stanu” było błędne w tej części, że porównanie dwóch przebiegów (zapis/wczytanie vs kontrola na tym samym seedzie) nie wymaga ręcznego ustawiania licznika. Potwierdzone: `aiWonderStuckTurnsByOwner` jest zapisywany w `meta` (`gra/src/main.ts:43087`) i odtwarzany przy wczytaniu (`main.ts:53345-53348`). Pozostaje jednak nierozstrzygnięte, czy licznik osiąga wartość > 0 naturalnie w 6 turach na poziomie maksymalnym: brak pomiaru tej wartości (pkt 2 BLOKAD). Dlatego (A) nadal NIE_ZMIERZONO — z innym, poprawnym powodem niż w raporcie 10-operator.

### Zarzut 5 — scenariusz (B) niepodjęty; „hipoteza ma poparcie w kodzie” niedowiedziona
PRZYJMUJĘ. Faktycznie nie sprawdzono osiągalności okna przedbitewnego w turze AI z UI. Potwierdzone statycznie (`gra/src/main.ts:43230`): `isSaveBlockedByBattle()` zwraca `isBattleSceneOpen() || isPostBattleSummaryOpen()` i nie sprawdza `aiTurnAwaitingBattle` ani `aiCmdResume`. Czy okno „bitwa zaplanowana, scena zamknięta” jest osiągalne z UI i czy zapis w nim przechodzi, NIE ZBADANO. Sformułowanie „hipoteza ma poparcie w kodzie” zostaje wycofane do poziomu: „odczyt kodu nie wykazał blokady zapisu w tym oknie; osiągalność niezweryfikowana”.

### Zarzut 6 — brak ustawień maksymalnych i jawnego opisu
PRZYJMUJĘ. Maksimum zadane w dispatchu (Trudny, koszty x4 „Wysoki”, kultura trudna, dyplomacja trudna, barbarzyńcy Trudny, rivers=9, civTypesCount=14) NIE jest osiągalne przez istniejące haki: `startNewGame` (`main.ts:32833`) ma stałe `kosztJednostekPace: 'niski'` i `difficulty` zależne od parametru tylko dla `gameDifficulty`; `__aiBuildingsTestDebug` (`main.ts:35347`) ma stałe `difficulty: 'Normalny'`. Ustawienia `rivers`, `civTypesCount` są w `__aiBuildingsTestDebug` na stałe (`rivers: 'Normalnie'`, `civTypesCount: opts.civTypes ?? 4`). Maksimum wskazane w dispatchu = Trudny + koszty „Wysoki” + rivers „Wysoki/9” nie jest ustawiane przez żaden hak; najwyższa dostępna wartość dla kosztów w haku to `niski` (stały). Maksymalny poziom uznałem za zgodny z dispatchem; nie mierzono go, bo brak haka.

### Zarzut 7 — nit: błędny cytat linii 43451–43477
PRZYJMUJĘ. Potwierdzone: `gra/src/main.ts:43440-43452` to kod autozapisu (rotacja slotów `AUTOSAVE_ROT_IDX_KEY`, `autosaveInFlight`), a nie komentarz o `aiTurnAwaitingBattle`. Właściwe komentarze o oknie bitwy: ok. 43645-43671 (`healStaleEndTurnBlockers`, `hasPendingAutoPreBattle`) i ok. 14975-14995 (deklaracja `aiCmdResume`/`aiTurnAwaitingBattle`).

## Co jest poprawne (potwierdzone w tej obronie)
- Zmiana kandydata: tylko plik raportu w `runs/**` (allowlista zachowana).
- `resetEndTurnBlockers` (ok. 10541-10562): zeruje `aiCmdResume` i `aiTurnAwaitingBattle`, wywoływana z `prepareSessionForLoad` (ok. 10607) i `doStartGame` (ok. 51338). Ten wniosek z 10-operator pozostaje zgodny z kodem.
- Snapshot (`buildSaveGameSnapshot`, od ok. 42842) nie zawiera `aiCmdResume` ani `aiTurnAwaitingBattle` (sprawdzone grepem w zakresie).

## Uczciwy wynik rundy
Hipoteza (B) — zapis w trakcie tury AI gubi wznowienie — pozostaje NIEZBADANA na żywo. Hipoteza (A) — licznik cudu po wczytaniu — pozostaje NIEZBADANA na żywo. Nie podaję żadnych liczb z pomiaru. Nie ma tu błędu gry potwierdzonego pomiarem.

## UWAGI-DLA-ORKIESTRATORA
- Materiały Codexa są na `origin/codex/auto-infra-roads-frontier-intake`: `dyspozycje/autobot/KOLEJKA-PRZEJECIA-20261130.md`, `dyspozycje/analizy/ZAPIS-STAN-POPRAWKI-2026-11-28.md`, `dyspozycje/autobot/runs/R-WEB-SAVESTATEFIX-AI-RESUME-RECOVERY-Q1/00-dispatch.md`.
- Wymagany temat wyprzedzający (decyzja orkiestratora, poza tą rundą): dodać w `gra/src` pod `?civTest=1` parametry poziomu (difficulty, kosztJednostekPace, seed) do `startNewGame` oraz hak odczytu `aiCmdResume`/`aiTurnAwaitingBattle` (tylko odczyt, bez zmiany logiki). Bez tego pomiar na poziomie maksymalnym jest niemożliwy.
- Kandydat poprawki (NIE wdrażany): patrz 10-operator, UWAGI. Zmiana zachowania zapisu w oknie bitwy jest decyzją produktową (ABC do właściciela), nie inżynierską.
- Zakaz spawn_task/create_session nie był łamany; nie zgłaszam nowych tematów.
- Nie uruchomiono `npm run build`/`dev` w `gra/`; Chromium nie uruchamiano, nie ma procesów do zabicia ani katalogów `/tmp` do usunięcia.
