STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1
GOAL: niezależny werdykt końcowy dla kandydata 284d246d4e009736376d9366c0896d573998f484 (baza c468c040be062aaa80fab3e82056e19795a7c32c)
ZMIANY/COMMIT: kandydat 284d246d4 jest potomkiem bazy (merge-base --is-ancestor: tak). Diff 23 plików, +746/-37: kod gry tylko gra/src/main.ts (exceptY w podpowiedzi, podgląd oferty wspolna_wojna, etykieta karty), wikiBundle.json (regeneracja), wiki wspolna-wojna.md, 2 testy w gra/tools, raporty/pomiary/zrzuty w runs/<ID>. Brak zmian poza allowlistą.
TESTY (własne, surowe wyjście): logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0; ui-live-fixes 25 OK/0 FAIL; request-wiring 23/0 (mutacje 11/11); player-wiring-ast 13/0 (10/10); offer-wiring 10/0; engine-r4 43/0; player-channels 106/0; wiki-rules-text-guard GREEN (18 fraz); tsc: wyłącznie znany błąd eventViewport.ts:38. Własna mutacja accepted:true->false w podglądzie oferty: ui-live-fixes CZERWONY (F2b + M7, 23 OK/2 FAIL) - zarzut 1 naprawiony; main.ts przywrócony.
OCENA ZARZUTÓW: 1 PRZYJĘTY i naprawiony (mutant wykryty). 2 częściowo: zrzut f pokazuje pasek "Wspólny wróg: Egipt. Tę samą wojnę prowadzi też: Grecy — wspólna wojna ułatwia sojusz." (zweryfikowano wizualnie); b1 bez paska = NIE ZMIERZONO (nota). 3 naprawiony, tekst poprawny. 4 ograniczenie przyjęte (Ogromna mapa NIE ZMIERZONO; scenariusz live bledy_konsoli = []). 5 odrzucenie obrony uznane: lustrzana karta to generyczna ścieżka, poza zakresem.
BLOKADY: brak blokujących. Noty: b1 pasek niewidoczny; wydajność nie na mapie Ogromnej (mediana 22 ms, max 98,7 ms vs 52,6 ms bez wojen, 13 celów); odmowy gracz->AI na żywo tylko R1; kandydat UX: przycisk Usuń przy lustrzanej karcie oferty AI->gracz.
RUNDY: FC r4/5
NASTĘPNY KROK: integracja orkiestratora (merge 284d246d4 na main, bramki), potem READY_FOR_DEPLOY za osobną zgodą
DEPLOY/PUSH: NIE WYKONANO
