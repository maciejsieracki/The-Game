STATUS: PASS
DOMAIN: GAME (dane jednostek; zachowanie bitwy bez zmian)
TEMAT: R-WEB-DATA-FLANK-PENALTY-SIX-UNITS-EXPLICIT-Q1
GOAL: jawny wpis 50 w polu "Kara obrony z flanki (%)" dla 6 jednostek (Zwiadowca, Galera, Taran, Taran okuty, Katapulta, Wieża oblężnicza) w gra/data/units.json, bez zmiany zachowania combat.ts.
ZMIANY/COMMIT: kandydat 8038beef45612e100c2e23e2164dee1ae271929e (potomek bazy 1b739050f: merge-base --is-ancestor OK). diff --stat: units.json (6 linii "—" -> 50), nowy gra/tools/flank-penalty-explicit-six-units-test.cjs, 10-operator-claude.md. Allowlista zachowana (brak zmian w gra/src, wikiBundle.json, WERSJE.md).
TESTY (własne, na kandydacie, npm ci --ignore-scripts):
- tsc --noEmit: exit 0
- flank-penalty-explicit-six-units-test: 6 pass / 0 fail; na danych bazy (units.json z 1b739050f) test CZERWONY (exit 1) = nie jest pusty
- logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6/0; wiki-rules-text-guard-test 18 PASS / 0 FAIL
- Niezależny diff JSON baza vs kandydat: 75=75 jednostek, dokładnie 6 różnic, wszystkie w tym polu, "—" -> 50 (liczba); zero pól nieliczbowych w tym polu. fieldPower i inne pola bez zmian (unit-power-test zielony).
- wikiBundle.json nie zawiera tego pola (0 trafień) -> regeneracja nie dotyczy.
- Test sprawdza też mutację na kopii i równość flankRearDefensePenalty (0.5) przed/po dla 6 jednostek (część testu tematu, zielone). Maksymalny poziom ustawień: nie dotyczy (zmiana danych, testy deterministyczne bez suwaków).
Zarzuty Evaluatora: brak. Obrona: brak.
BLOKADY: brak. Uwaga: plik 00-dispatch-DODATEK-claude.md nie istnieje na gałęzi dispatchu; oparłem się na 00-dispatch.md (założenie).
RUNDY: 1/5 (Final Control)
NASTĘPNY KROK: integracja orkiestratora, READY_FOR_DEPLOY po jego bramkach.
DEPLOY/PUSH: NIE WYKONANO
