STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1
GOAL: zatrzymana przy wrogu jednostka wrecz pokazuje "Cios w następnej turze" do pierwszego ciosu/zatrzasku; tylko warstwa wyświetlania; zrzut z żywej przeglądarki i tabela IDENTYCZNE.
ZMIANY/COMMIT: kandydat 08d15066b; merge-base --is-ancestor 208e3dc38 08d15066b = TAK; diff 4 pliki (+191/-1): battleScene.ts, battle-first-strike-stop-hint-test.cjs, 10-operator, 30-obrona. Allowlista OK; gra/data bez zmian.
TESTY (własne, surowe wyjście): tsc tylko eventViewport.ts:38 (znany); logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; battle-skip-equals-auto-resolve 42 ok/0 fail; battle-first-strike-stop-hint 8 pass/0 fail.
OCENA ZARZUTOW: 1 (brak testu) NAPRAWIONE; 3 (4 ścieżki hooka) NAPRAWIONE; 4 (znacznik trwały do zatrzasku) NAPRAWIONE; 2 (brak zrzutów Chromium) PODTRZYMANY - kryterium twarde dispatchu, "bez tego temat wizualny NIE jest zamknięty"; 5 (tabela IDENTYCZNE niepełna: instant, manual, losowe, 12 testów battle-*) PODTRZYMANY; 6 (symetria gracz/AI, tryb ręczny) PODTRZYMANY; 7 (BLOCK operatora) PODTRZYMANY - obrona sama potwierdza blokady (1)-(3).
UWAGA MERYTORYCZNA: hook _noteStrikeNextTurn wołany po każdym false z _strikeOnArrival, także gdy przyczyną jest ru.struckRound===roundNo lub brak celu / reguła nieaktywna, a nie reguła pierwszego zbliżenia; test nie pokrywa tych przypadków (ryzyko fałszywego komunikatu). Dodatkowo log.push dodaje wpis do logu bitwy - brak dowodu, że żadna bramka/porównanie logów nie zależy od jego długości poza zmierzonym skip=auto.
BLOKADY: brak zrzutów PRZED/PO; niepełna tabela IDENTYCZNE; brak pomiaru symetrii i trybu ręcznego.
RUNDY: 2/5 ; werdykt FAIL.
NASTĘPNY KROK: runda 3 Operatora na 08d15066b: zrzuty Chromium 1920x1080 dpr 2; pełna tabela IDENTYCZNE (instant/manual/losowe N>=20, 12 testów battle-*); doprecyzowanie warunku hooka (tylko zatrzymanie z powodu reguły pierwszego zbliżenia) z testem; symetria AI/gracz; potem Evaluator i FC.
DEPLOY/PUSH: NIE WYKONANO
