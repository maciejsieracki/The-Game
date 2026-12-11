STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-INTEG-BATTLE-WAVE-B7D-Q1
GOAL: obrona kandydata 768836927 (operator r1) po zarzutach Evaluatora z commita 90748c641: domknąć pokrycie testów battle-*-browser, udokumentować osłabienie asercji DEFSURVASSERT wynikiem mutacji, wyjaśnić nadpisywanie artefaktów przez testy i potwierdzić mechanicznie zestaw plików integracji. Kod gry bez zmian względem kandydata 170c54adb.
ZMIANY/COMMIT: kod gry i dane BEZ ZMIAN (merge 170c54adb zostaje). Jedyny zacommitowany plik: dyspozycje/autobot/runs/R-WEB-INTEG-BATTLE-WAVE-B7D-Q1/30-obrona-claude.md. Artefakty testów przeglądarkowych (dwa pliki w runs/R-BITWA-DEAD-UNIT-DISAPPEARS-Q2/evidence i dwa w runs/R-WEB-BATTLE-LINE-ADVANCE-UNIFORM-Q1/evidence) nadpisane przez uruchomienia testów zostały PRZYWRÓCONE git checkout i NIE są w commicie. Tymczasowy plik mutanta gra/tools/zz-mut-defsurv-strict-tmp.cjs usunięty.

ODPOWIEDZI NA ZARZUTY:
- Zarzut 1 (pokrycie battle-*-browser): PRZYJĘTY, poprawiony. Lista B7C nie istnieje w origin (gałąź autobot-wip/INTEG-B7C-r1 nieobecna, nie znaleziono 10-operator/50-final-control B7C), więc przyjęto jako listę kompletną wszystkie pliki battle-*-browser-test.cjs w gra/tools (glob `battle-.*browser` daje 6 testów). Uruchomiono wszystkie 4 pozostałe (wynik poniżej). Pozycja „lista B7C nie odnaleziona” pozostaje NIE ZMIERZONO co do samej listy historycznej.
- Zarzut 2 (DEFSURVASSERT osłabia asercję ziarna 1): PRZYJĘTY I ZMIERZONY. Wykonano mutację: w kopii testu (plik tymczasowy, usunięty) asercja zeroSurvOk wymagała ponownie `loserSurvivorsExported > 0` (oryginalna forma sprzed zmiany). Wynik: `FAIL case { siege: false, mode: 'skip', seed: 1, zeroSurvOk: true }` / `BROWSER FAIL 1`, exit 1. Wniosek: osłabienie zmienia wynik dokładnie dla ziarna 1 (na bazie ocaleli = 0, więc sztywna forma czerwieni test bez regresji), a sama asercja zeroSurvOk (zgodność liczb na mapie, 0 martwych, odległość 2) pozostaje żywa. Niezmierzona pozostaje mutacja przeciwna (przegrany zostaje na mapie jako martwy); nie wykonano jej, bo wymagałaby zmiany kodu gry.
- Zarzut 3 (testy nadpisują śledzone artefakty): PRZYJĘTY. Potwierdzone: uruchomienia battle-manual-melee-browser-test, battle-dead-unit-disappearance-browser-test, battle-line-advance-uniform-browser-test nadpisują pliki w katalogach evidence przy każdym przebiegu. Działanie: git checkout przywrócił pliki, nic nie weszło do commita (git status czysty przed zapisem raportu). Uwaga dla orkiestratora (poza zakresem tematu): testy powinny zapisywać do katalogu tymczasowego, nie do śledzonych evidence.
- Zarzut 4 (brak mechanicznego porównania listy plików): ODRZUCONY Z DOWODEM. Porównano zbiory:
  - oczekiwane = suma `git diff --name-only <merge-base(5de46826e, składnik)> <składnik>` dla składników efa1e235f (mb d12fdc95e), 8c4f80fcb (mb ce03de1b3), 8490ea96e (mb 886a4736a): 30 plików;
  - wynik = `git diff --name-only 5de46826e 170c54adb`: 30 plików, `git diff --shortstat` 30 files, +1561/−211;
  - `comm -13` (wynik, nie oczekiwane) = pusty; `comm -23` (oczekiwane, nie wynik) = pusty. Zbiory identyczne.
  - Commit raportu 768836927 dokłada wyłącznie 10-operator-claude.md (poza gra/).
  - Ancestry: efa1e235f, 8c4f80fcb, 8490ea96e i 5de46826e są przodkami 768836927 (`merge-base --is-ancestor`, wszystkie OK).
  Uwaga pomocnicza: pierwsza próba porównania używała `diff 5de46826e 8490ea96e`, co daje zbiór zawierający całą historię main od rozgałęzienia i nie jest miarodajna; właściwą miarą jest powyższa (merge-base składnika).

TESTY (obrona, kandydat 768836927 = kod 170c54adb; wszystkie na czystym worktree, npm ci --ignore-scripts exit 0):
- battle-dead-unit-disappearance-browser-test.cjs (Chromium): exit 0, errors [] we wszystkich przypadkach (skip/manualskip/midskip/siege).
- battle-dead-unit-e2e-browser-test.cjs (Chromium): exit 0; violations 0 we wszystkich trybach; errors [].
- battle-line-advance-uniform-browser-test.cjs (Chromium): exit 0; errors []; UWAGA: przypadek „before” zgłasza `NIE ZMIERZONO` (brak src/battle/battleScene.orig-before.ts, to test porównawczy wymagający pliku bazy, nie błąd kandydata). Strona „after” (Las, seed 1) zwraca wiersze pomiaru bez błędów.
- battle-retreat-limit-browser-test.cjs (Chromium): exit 0; `BROWSER PASS`; przypadki retreat=2 i retreat=3 bez błędów.
- battle-defeat-survivor-retreat-browser-test.cjs (Chromium): exit 0 w ponownym przebiegu obrony, `BROWSER PASS`.
- battle-defeat-survivor-retreat-browser-test.cjs MUTANT (asercja zeroSurvOk z `ocalali > 0`): exit 1, `FAIL seed 1`, zob. zarzut 2.
- battle-manual-melee-browser-test.cjs: NIE PONOWIONO w obronie (wynik r1: exit 0, errors []); jego uruchomienie nadpisuje evidence (zarzut 3).
- Pozostałe bramki r1 (tsc, logic, tech-tree, research, unit-replace, combat, unit-power, units-battle-rules-data, unit-descriptions-hybrid, wiki-rules-text-guard, battle-*-test, zelazo-gate, q90) NIE POWTARZANE w obronie; wyniki z 10-operator-claude.md bez zmiany kodu (ten sam SHA kodu 170c54adb).
- Znane czerwone przedistniejące (ids-leak-audit, entity-card-contract .webp): NIE URUCHAMIANO (poza listą dispatchu, bez zmian).
- Zmiany w kodzie: brak; nie było czego poprawiać w gra/.

BLOKADY: brak blokad technicznych. Zarzut 1 w części „lista B7C” pozostaje NIE ZMIERZONO (historyczna lista niedostępna). Czas przebiegu tymczasowego gra/tools testu mutanta ~95 s.

RUNDY: 1/5 (obrona w rundzie 1 operatora; FC i Evaluator nie zmieniają numeru rundy)

NASTĘPNY KROK: Evaluator (SONNET) weryfikuje ten raport i commit obrony; decyzja orkiestratora o integracji 170c54adb wg Final Control. Przed integracją: zarzut 3 wymaga decyzji orkiestratora, czy przenieść zapis evidence testów do katalogu tymczasowego (osobny temat dług testowy, nie w tym kandydacie).

DEPLOY/PUSH: NIE WYKONANO
