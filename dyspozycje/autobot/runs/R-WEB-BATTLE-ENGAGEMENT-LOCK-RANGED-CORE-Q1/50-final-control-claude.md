STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-ENGAGEMENT-LOCK-RANGED-CORE-Q1
GOAL: niezalezny werdykt dla kandydata 17743c20eed82fbe6e6f8ecc4b4e6ce0c2f863fd (baza 41c6783c21c04c5c73bb1b5082b5a7d026423172), runda 3/5, po obronie.
ZMIANY/COMMIT: kandydat 17743c20e; `git merge-base --is-ancestor 41c6783c2 17743c20e` = tak. diff --stat 41c6783c2..17743c20e: 15 plikow, +942/-44; wszystko w allowlicie (gra/src/battle/battleScene.ts, gra/tools/battle-*, runs/<ID>/). Brak zmian gra/data, units.json, WERSJE.md, rust-port. Ten raport = jedyna zmiana FC.

TESTY (surowe, wlasne uruchomienie na detached 17743c20e, npm ci --ignore-scripts):
- tsc --noEmit rc=0 (0 bledow); logic-test 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21; combat 6/6 (all sanity checks passed); unit-power 6 pass 0 fail. Wszystkie rc=0.
- battle-engagement-lock-test rc=0: 12 scenariuszy + 3 bitwy AUTO OK.
- battle-engagement-lock-mutation-test rc=0: 13 mutacji wykrytych (w tym PRUNE, ENGAGED_RESET, ROUTBUDGET z zarzutu 2).
- battle-pursuit-move-behavior-test rc=0: 15/15 pass, mutacje 6/6 (w tym RANGED_BFS_FALLBACK) - zarzut 1 zamkniety.
- battle-routed-pursued-destroyed-test rc=0: 39 PASS 0 FAIL.
- battle-after-strike-test rc=0 (OK; towardNextNoGain 0 atk i def).
Ustawienia: harnessy bitew uzywaja maksymalnej szybkosci i wspolczynnika trudnosci 1.05 (jedyny dostepny w sondach).

OCENA ZARZUTOW:
1 pursuit czerwony: ZAMKNIETY - kandydat rc0, mutacje 6/6. Uwaga: wykrycie RANGED_BFS_FALLBACK opiera sie na ziarnie 4 w osobnym zakresie BPM_MUT_SEEDS; nie udowodniono porownania z baza na ziarnie 4 (obrona to przyznaje). To rozszerzenie zasiegu mutacji, nie oslabienie asercji.
2 luki mutacji: ZAMKNIETE - trzy nowe mutacje wykrywane, nowe sondy zielone.
3 komunikat grupowy / ruch zblokowanej przy rozkazie grupowym: CZESCIOWO - komunikat dla rozkazu mieszanego poprawiony i przetestowany (manual-group-order-mixed); ciche ignorowanie ruchu zblokowanej w rozkazie grupowym zostaje jako decyzja wlasciciela (B). Nie blokuje.
4 poluzowane testy: CZESCIOWO - sonda kata poprawiona (ucieczka po zalamaniu nie liczona), after-strike zielony wlasnym przebiegiem; asercja routed-pursued dostosowana, opisana, plus dodany scisly przypadek ziarna 4. Pomiary przed/po tylko z raportu operatora (NIE ZMIERZONO przeze mnie); pelny zestaw battle-*-test baza vs kandydat NIE powtorzony przeze mnie (wg operatora: 63 oba zielone, 4 przedistniejace czerwone na obu).

BLOKADY: brak technicznych. Do wlasciciela (DECISION_REQUIRED, nie blokuja FC): (A) uciekinierzy po zwarciu sa dzis prawie zawsze dobijani - zostawic czy dac szanse ucieczki; (B) rozkaz ruchu zblokowanej jednostki w rozkazie grupowym (cicho ignorowany vs komunikat); (C) konnica atakujaca nie robi juz "uderz i odskocz" - zmiana rownowagi (zwyciezca z mieszanego na obronce 3/3 w zestawie konnica).
RUNDY: 3/5 (FC r3: PASS-WITH-NOTES).
NASTEPNY KROK: integracja orkiestratora (B2) z pelnym zestawem battle-* baza vs main po merge; pytania A/B/C do wlasciciela wg zasad ABC.
DEPLOY/PUSH: NIE WYKONANO
