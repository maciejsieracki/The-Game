STATUS: INFRA
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-CHARIOT-HIT-AND-RUN-EXCEPTION-Q1 (B2c), runda obrony 1
GOAL: rydwany w wyjatku "uderz i odskocz" jak konnica zwarciowa (B2b); zdolnosc strzelania bez zmian.
BAZA/KANDYDAT: ea1a53a55cc2f53753a29bcb28b41d99a7910a63 (detached, zgodnie z zarzutami).
ZMIANY/COMMIT: commit obrony z plikami: gra/tools/battle-engagement-lock-asserts.cjs (checkMounted: dla FxChariotArcher oczekiwanie "nie zwiazany po ataku wrecz" zamiast "zblokowany: nie strzela/nie rusza/bije wrecz bez pociskow"; jawna galaz nm === 'FxChariotArcher'), gra/tools/battle-engagement-lock-entry.ts (tylko komentarz S7), ten raport. Kod gry (battleScene.ts) NIE zmieniony.

ODPOWIEDZI NA ZARZUTY:
- Zarzut 1 (battle-engagement-lock-test czerwony, FAIL 5 dla FxChariotArcher): PRZYJMUJE. Asercje S7 w checkMounted zakladaly zblokowanie rydwanu; po B2c rydwan nie jest wiazany (link() w _engageMelee zwraca wczesnie dla isMeleeCavalryExempt), wiec engagedWith rydwanu jest puste. Asercje dla rydwanu przepisano na nowa regule. Konnica lucznicza (FxCavArcher) nadal sprawdzana w pelnym zakresie. NIE ZMIERZONO: uruchomienie testu na kandydacie po poprawce (patrz zarzut 2 / INFRA).
- Zarzut 2 (nie wykonano K5/K6/K7): PRZYJMUJE. Powod: brak node_modules w worktree (gra/node_modules nie istnieje, brak vite; w glownym checkout tez brak). Instalacja (npm ci --ignore-scripts) jest na liscie zakazow dispatchu, a wolne miejsce na / wynosi 2,2 GB (wymog >= 3 GB). Nie uruchomiono zadnej bramki w tej rundzie.
- Zarzut 3 (brak pomiaru AUTO na maksimum): PRZYJMUJE. NIE ZMIERZONO. Maksimum ustawien dla tego pomiaru nie zostalo ustawione (wymaga harnessu z zainstalowanym gra/).
- Zarzut 4 (interpretacja: rydwan z dystansem i strzelanie): CZESCIOWO ODRZUCAM z dowodem z kodu, reszta do potwierdzenia.
  Dowod: battleScene.ts:1615-1622 isMeleeCavalryExempt zwraca true dla kazdego rydwanu (takze Rydwan egipski z atakiem dystansowym) przed sprawdzeniem attackRange; battleScene.ts:9451 (link) i :9517 (postStrikeBlocked) traktuja go jak konnice zwarciowa. Zmiana NIE dotyka sciezki strzelania (brak zmian w kodzie ataku dystansowego). Czy po ciosie wrecz rydwan strzela w tej samej rundzie i czy odskok zuzywa pociski: NIE ZMIERZONO (wymaga uruchomienia testu).

TESTY: NIE ZMIERZONO. Wykonano tylko: node --check tools/battle-engagement-lock-asserts.cjs -> SYNTAX_OK.
BLOKADY: brak node_modules (vite, typescript w gra/); npm ci zakazany dispatchem; df / = 2,2 GB < 3 GB. Do wykonania przez orkiestratora/FC: node ./node_modules/typescript/bin/tsc --noEmit; node tools/battle-engagement-lock-test.cjs; mutacje engagement-lock; bramki K5/K6/K7 z dispatchu.
RUNDY: 1/5 (obrona)
NASTEPNY KROK: uruchomic bramki na zainstalowanych zaleznosciach (K5 + battle-engagement-lock-test) przed Final Control; ewentualnie zmienic S7 dla rydwanu, jesli test pokaze inny wynik niz "nie zwiazany".
UWAGI-DLA-ORKIESTRATORA: wczesniejszy raport 10-operator-claude.md zostaje; ten plik jest odpowiedzia na zarzuty. Rydwany nadal sa liczone w chariotStrikes/chariotHops (battle-engagement-lock-entry.ts) bez zmian.
DEPLOY/PUSH: NIE WYKONANO
