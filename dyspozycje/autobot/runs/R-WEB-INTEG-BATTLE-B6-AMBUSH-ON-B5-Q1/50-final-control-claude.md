STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-INTEG-BATTLE-B6-AMBUSH-ON-B5-Q1
GOAL: integracja B6 (6c6eace6d) + zasadzka Q98 (3ec4bf23c) na B7+B5 (baza ce03de1b3), bez nowych zmian logiki
ZMIANY/COMMIT: kandydat ed46bfefe = potomek ce03de1b3 (merge-base --is-ancestor OK); 2 merge --no-ff (98b4e5426, 7a94d772f) + raport operatora; 33 plikow, +664/-27; poza allowlista: brak (gra/src, gra/data, gra/tools, docs, runs/**); git diff --check czysty. Zarzuty Evaluatora: [] ; obrona: brak.
TESTY (wlasne, na ed46bfefe, poziom maksymalny gdzie dotyczy; liczby z surowego wyjscia):
- npm ci --ignore-scripts rc=0; tsc --noEmit: JEDYNY blad eventViewport.ts(38,24) TS2488 (znany, identyczny jak na bazie)
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21 + 5 pokrewnych (51, 36, 40, 25, 32 wpisy) zielone; combat 6/6; unit-power 6/0 + sort 13/0
- units-battle-rules-data 76/0; unit-descriptions-hybrid 98/0; wiki-rules-text-guard 28 PASS/6 PASS/0 FAIL; wiki-no-dev-keys 3 wzorce bez trafien
- battle-ambush-c-shape-deploy 50/0; battle-manual-q90-player-no-doctrine passed; zelazo-super 92/0
- testy zasadzki (14 plikow nie-przegladarkowych) rc=0; ambush-deploy-identity z AMBUSH_BASE_GRA=baza ce03de1b3: PASS (1776 pozycji identycznych); ambush-live (przegladarkowy): NIE URUCHOMIONO
- sweep 54 headless battle-*-test: kandydat vs baza (ekstrakt ce03de1b3). Kandydat: wszystkie rc=0 oprocz 2 mutacyjnych (124 timeout pod rownoleglym obciazeniem + rc=1 przy rownoleglym przebiegu) i battle-pace-equal-line-live (124). Powtorzone pojedynczo: cavalry-melee-exception-mutation OK (5 mutacji), engagement-lock-mutation OK (13 mutacji), oba rc=0. pace-equal-line-live: 124 takze na bazie = taki sam stan. Baza: rc=0 dla wiekszosci; ambush-c-shape i large-mixed-doctrine-matrix czerwone na bazie (nowe/zmienione testy), na kandydacie zielone. Brak nowych czerwieni.
- Znane czerwone battle-defeat-survivor-retreat-browser i battle-manual-melee-browser: NIE URUCHOMIONO (przegladarkowe; zadne battle-*browser* nie dotyka ambush/deploy/hybrid) -> stan wzgledem bazy NIE ZMIERZONO
- vite build poza repo (/home/user/fc-build-b6): rc=0, built in 19.66 s; katalog usuniety
BLOKADY: brak
UWAGI-DLA-ORKIESTRATORA: (1) rownolegle sweepy mutacyjne daja falszywe czerwone - uruchamiac szeregowo; (2) test bazowy wymaga pelnego ekstraktu (vite.config.ts) - uzylem git archive; (3) testy zmodyfikowaly tracked plik runs/R-BITWA-BTF-MIXED-ARMY-DOCTRINES-Q1/01-matrix.json (przywrocony, nie commitowany).
RUNDY: 1/5 (FC)
NASTEPNY KROK: integracja orkiestratora -> READY_FOR_DEPLOY (wymaga osobnej zgody)
DEPLOY/PUSH: NIE WYKONANO
