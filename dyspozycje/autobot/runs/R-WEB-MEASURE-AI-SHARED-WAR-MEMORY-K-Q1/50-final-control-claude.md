STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar, bez zmian gra/)
TEMAT: R-WEB-MEASURE-AI-SHARED-WAR-MEMORY-K-Q1
GOAL: pomiar K dla pamięci wspólnej wojny (ALLY2) i koalicji (ALLY3): baza f9d97307d vs kandydat ca94c35bf, ziarno 4242, t100, maksimum ustawień. Spełniony CZĘŚCIOWO (punkt 1); punkty 2, 3 i koalicja NIE ZMIERZONO.

ZMIANY/COMMIT: kandydat 57f04cf4b; `git merge-base --is-ancestor ca94c35bf 57f04cf4b` = TAK. `git diff --name-only ca94c35bf 57f04cf4b`: 12 plików, wszystkie w runs/R-WEB-MEASURE-AI-SHARED-WAR-MEMORY-K-Q1/ (raporty 10 i 30, dane gz/json, 3 skrypty pomiarowe i ana-obrona-r2.py). Zero plików poza allowlistą, zero zmian w gra/.

TESTY (własne, surowe wyjście; worktree na 57f04cf4b, npm ci --ignore-scripts):
- logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0 (zgodne z wartościami referencyjnymi z R-PROC-AUTOBOT §6).
- tsc --noEmit (5.9.3): 1 błąd, src/ui/eventViewport.ts(38,24) TS2488 (NodeListOf bez iteratora). Kandydat nie zmienia nic w gra/, więc błąd istnieje także w bazie ca94c35bf; referencja "0 błędów" nie odtworzona w tym środowisku. NIE ZMIERZONO, czy to kwestia środowiska (lib/DOM) czy stanu main.
- Własna reanaliza danych (python, niezależnie od ana-obrona-r2.py): 99 tur w obu wersjach; pola wars/dipl/owners identyczne w 99 z 99 tur (0 różnic); wars.aiAi>8 w turach 52,53,54,55,56,66,68 w obu wersjach; po zawężeniu do 7 AI (1,4,7,10,13,16,19) maks. 7 par w obu wersjach, 0 tur >8; wallSec base 2063, cand 1967; w rekordach 0 wystąpień "oalition".

OCENA ZARZUTÓW (bez etykiet ról):
1 diag.sojusze: zasadny; obrona wyjaśniła częściowo. Różnica jest mierzalna (zaufanie, gotowość, relacja; para 13->1 +20 w t71 zgodnie z premią pamięci). Mechanizm spadków -2/-3 (para 16->10) nadal NIE ZIDENTYFIKOWANY: ODDAL (uwaga), bo nie zmienia wojen ani sojuszy w tym przebiegu, ale to jedyny możliwy sygnał regresji z pomiaru i warto go zbadać.
2 próg >8: zasadny, potwierdzony; wniosek skorygowany w obronie (czysty zbiór 7 AI: max 7). ODDAL, poprawne.
3 wallSec: zasadny, poprawione w obronie.
4 7 AI zamiast 8: zasadny, przyjęte jako założenie (gracz + 7 AI; civTypes=8 liczy gracza).
5 jedno ziarno: zasadny; wniosek "pamięć nie zmienia sojuszy ani wojen" wolno cytować wyłącznie jako obserwację z jednego przebiegu (brak mocy statystycznej). Ziarna 7 i 123: NIE ZMIERZONO.
6 niewykonane GOAL 2, 3, koalicja: zasadny i NIEnaprawiony (brak hooka); wymaga osobnego tematu. To nie jest FAIL, bo dispatch nakazuje zrobić część i uczciwie oznaczyć resztę, ale temat NIE jest zamknięty co do GOAL.
7 dowód patcha: zasadny; dowód pośredni wystarczający (unikalna kotwica + readback diplomacyWarLevel=trudna w obu summary).
Żaden zarzut nie wymaga NAPRAW (FAIL); wszystkie ODDAL jako uwagi i ograniczenia.

OGRANICZENIA WNIOSKU: 10-operator-claude.md zawiera błędy (wall base, "oba przekraczają próg >8", "8 AI", diag.sojusze "NIE ZIDENTYFIKOWANA"); poprawne wartości są tylko w 30-obrona-claude.md, to z niego cytować. Wniosek roboczy: w jednym przebiegu (seed 4242, t100, Trudny, dyplomacja Trudna, koszt wysoki) kandydat ca94c35bf nie zmienił wojen AI<->AI, sojuszy (2/2) ani właścicieli; brak dowodu kaskady wojen; działanie pamięci widoczne jako jednorazowe +20 zaufania w parze 13->1 (t71) i zanik w tempie bazy.

BLOKADY: brak instrumentacji wspólnych wojen, pamięci i koalicji (ALLY3) w rekordzie tury i bundlu; round-trip zapisu sharedWarMemory, para gracz<->AI, koalicja przeciw graczowi (liczba, atak, warianty pasywny/z umowami, readback Normalny/Trudny), ziarna 7/123: NIE ZMIERZONO. tsc 1 błąd (patrz wyżej).
RUNDY: FC po rundzie 2/5.
NASTĘPNY KROK: orkiestrator może zintegrować dane i raporty jako dokumentację pomiaru z zastrzeżeniami; osobny temat: instrumentacja rekordu tury (wspólne wojny, pamięć, koalicja z powodami), hook round-trip i scenariusz gracz<->AI, ziarna 7 i 123; sprawdzić tsc TS2488 na czystym main.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: katalogi /home/user/vb-meas-base i /home/user/vb-meas-cand (bundle operatora) do skasowania po akceptacji; nie dotykałem ich. Worktree FC zawiera gra/node_modules (do sprzątnięcia).
