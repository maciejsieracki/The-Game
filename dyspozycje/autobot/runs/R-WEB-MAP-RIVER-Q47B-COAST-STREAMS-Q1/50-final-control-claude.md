# 50-final-control-claude — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: wariant B (krótkie rzeki do morza na lądach), hierarchia 1:4:16 bez zmian, limit ujść 7 nie osłabiany
ZMIANY/COMMIT: kandydat 8063aa973 (baza 4aadd3f01 jest przodkiem: `git merge-base --is-ancestor` = OK). Diff 18 plików, +2842/-11: gra/src/map/{gen-helpers,generator,riverGenSwitch}.ts, gra/tools/river-*.cjs, raporty runu. Wszystko w allowliście; brak zmian w gra/data, WERSJE.md, gra-robocza/, rust-port/.
TESTY (własne, na 8063aa973, gra/ z npm ci --ignore-scripts):
- tsc --noEmit: exit 0
- logic-test: LOGIC OK (213/213) (regresja 212/213 z kandydatu 00a04e200 naprawiona)
- tech-tree 20/20; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0; mgla-sciezka-inwariant 42/0; map-field-battle 24 ok/0 fail
- entity-card-contract-test: NIE_ZMIERZONO (brak WebGL/canvas w środowisku; exit 0 bez licznika asercji)
- river-tree-proportion --quick: 68 pass / 0 fail (w tym mutacja tryb-drzewa-OFF czerwona)
- river-coast-streams-q47b: 8 pass / 0 fail (A-F; determinizm E zielony; F bez wariantu B = 0 dodatkowych rzek)
- river-mouth-gap-enforce (168x120): 2 pass / 2 fail; kontynenty s42 worst 13 (2 lądy: 2005 pól odstęp 8, 1011 pól odstęp 13), pangea s7 worst 13 (7056 pól). Baza: 11 lądów, najgorszy 112, czyli poprawa, ale limit 7 NIE osiągnięty. Test nie osłabiony.
- map-gen-regression-test, pomiar czasu: NIE_ZMIERZONO (wolny; wyniki czasu operatora zmienne co do znaku, nie traktuję ich jako dowodu).
- Poziom: gęstość tieru rivers=high w pomiarach operatora, medium w teście bramki (test bazowy); maksymalnej gęstości w teście bramki nie mierzono.

OCENA ZARZUTÓW:
1 (regresja logic 212/213): NAPRAWIONE w 8063aa973, potwierdzone własnym przebiegiem 213/213.
2 (limit 7 nieosiągnięty): ZASADNY, ODDAJ jako uwaga. Dispatch jawnie dopuszcza czerwony test i wymaga liczb zamiast osłabiania; przyczyna residualnych luk (8-13) niezbadana, wariant bez halo nie mierzony.
3 (zakres szerszy niż 57+): ODRZUCONY. ECHO w dispatchu: wyjątek rozszerzony na wszystkie lądy od 8 pól; zmiana kontraktu short 8-56 -> 8+ jest tym objęta. Etykieta testu "short 8-56" jest przestarzała (higiena).
4 (mutacje częściowe): ODDAJ jako uwaga. A, C pokryte mutacją; B, D, E bez osobnych mutacji; jedna mapa s42.
5 (opis commita pusty): ODDAJ, higiena.
6 (czas): NIE_ZMIERZONO, ODDAJ.

BLOKADY: brak blokujących integrację. Otwarte: limit 7 na dużych lądach (odstęp 13), strażnik "koniec na morzu po przycięciu" nieprzetestowany osobno.
RUNDY: FC 1/5 (łącznie runda tematu 1)
NASTĘPNY KROK: integracja orkiestratora; decyzja właściciela, czy przyjąć residualne odstępy 8-13 (próg 7 nie osiągnięty) czy prowadzić wariant bez halo / dalszą rundę; pomiar czasu generowania po integracji.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- river-mouth-gap-enforce-test pozostaje czerwony po integracji; zarejestrować jako dług (#167) z liczbami powyżej.
- Zmiana wpływa na czas generowania map (zmienny, niezmierzony stabilnie); zmierzyć przed deployem na ROBOCZĄ.
