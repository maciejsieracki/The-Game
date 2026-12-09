STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-SHARED-ENEMY-ONGOING-WAR-RELIEF-PLAYER-AI-Q1
GOAL: ulga wymagań sojuszu dla pary walczącej z tą samą nie-barbarzyńską cywilizacją X, rosnąca co turę do sufitu, z dodatnimi minimami, znikająca po końcu wspólnej wojny; para gracz↔AI i AI↔AI.
ZMIANY/COMMIT: kandydat aa52390a241ba904a76b3169e2d3d4c7165a45e2; baza b2317acf574aae5a71c0527bb59efd19083965ab jest przodkiem (merge-base --is-ancestor = OK). 18 plików, +504/-11: nowy moduł diplomacy-shared-enemy-relief.ts + params JSON, wiring (allianceCoreMet 7. parametr, ai.ts, diplomacy-proposals.ts, diplomacy-shared-war-proposal.ts, ai-ai-*; main.ts tick licznika i 7 miejsc enemyRelief; save.ts pole opcjonalne), wiki wspolna-wojna.md + wikiBundle.json, testy. Poza literalną allowlistą dispatchu: diplomacy-shared-war-proposal.ts i ai-ai-alliance-proposal.ts (wspólne miejsca wiringu ALLY1A / ai-ai-*; zmiany minimalne, uznane za dopuszczalne).

OCENA ZARZUTÓW EVALUATORA (po obronie):
1 (brak wiringu) - OBALONY w r2: diff pokazuje wpięcie w allianceCoreMet, ai.ts, diplomacy-proposals.ts, ai-ai-*, main.ts.
2 (brak wiersza czynnika i podpowiedzi dla gracza) - PRAWDZIWY, nienaprawiony; element informacyjny, nie zmienia mechaniki. UWAGA.
3 (brak testów wykonawczych wiringu) - CZĘŚCIOWO: test ma R9-R13 + mutanty M1-M5 (5; dispatch żądał >=6, M4/M5 dotyczą modułu, nie diplomacy/ai). Kontrakty diplo-shared-war-engine-r4 zaktualizowane do 7 argumentów, regresje zielone. UWAGA.
4 (zapis/odtwarzanie licznika) - OBALONY w r2: sharedEnemyWarSince w save.ts (opcjonalne, wsteczna zgodność) + export/import w main.ts.
5 (wiki) - OBALONY: wspolna-wojna.md i wikiBundle.json zmienione, strażnik 0 FAIL.
6 (pomiar 40-60 tur) - PRAWDZIWY: NIE ZMIERZONO (uczciwie zgłoszone). UWAGA.
7 (drobne) - nit; minima > 0 egzekwowane clampem w kodzie i testem R13.

TESTY (własne uruchomienie na kandydacie, gra/ po npm ci --ignore-scripts):
- tsc --noEmit: tylko znany eventViewport.ts:38 (TS2488).
- bramki referencyjne: logic 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0.
- diplomacy-shared-enemy-relief-test: ALL GREEN.
- ai-test 297/0; ai-ai-alliance-tick 19/19 (mutanty 8/8); ai-ai-treaty-evaluate 21/0; city-state-alliance 74/0; diplo-shared-war-engine-r4 43/0; diplo-shared-war-engine 36/0; diplo-shared-war-proposal zielony; diplo-war-declare-zero-trust 45/0; diplomacy-zero-trust-unit 44/0; save-zero-trust-roundtrip 11/0; ai-ai-alliance-proposal-exec zielony; ai-ai-alliance-limit OK (mutanty 4/4 + wiring 4/4); ai-ai-alliance-surcharge ALL GREEN; wiki-rules-text-guard 18 fraz PASS, 0 FAIL.
- Testy live/dist NIE URUCHOMIONE (wymagają builda, zakaz).

BLOKADY: brak blokujących. NIE ZMIERZONO: skutek w partiach 40-60 tur (>=3 ziarna, Trudny) i determinizm x2; testy live.
UWAGI-DLA-ORKIESTRATORA: (a) wiersz czynnika "Wspólny wróg" w diplomacy-factors.ts i podpowiedź gracza przy wejściu w wojnę z X, z którą AI Y już walczy - osobny temat (np. razem z ALLY1C); (b) resetSharedEnemyWarSince istnieje, ale nie jest wywołany przy nowej grze w main.ts - ryzyko niskie (tick usuwa nieaktywne wpisy, tury ujemne ścinane do 0); (c) pomiar skutku do osobnego tematu przed deployem; (d) dopisać mutanty wiringu w diplomacy/ai (>=6); (e) ulga 3 pkt/turę do sufitu 30 (Zaufanie i Relacja) - wartości balansowe z JSON, do oceny pomiarem.
RUNDY: FC po 2/5 rundach operatora/obrony.
NASTĘPNY KROK: integracja orkiestratora (merge-tree, bramki) i decyzja o pomiarze/follow-upie; deploy tylko za zgodą właściciela.
DEPLOY/PUSH: NIE WYKONANO
