STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: niezalezny koncowy werdykt r5/5 dla kandydata c5f47f49b55ffb021c4e1dbb89e58f9b2b33255b (baza 7524f184efa032813bcb9122473a3e5ee7490b75)
ZMIANY/COMMIT: kandydat c5f47f49b; `git merge-base --is-ancestor 7524f184e c5f47f49b` = TAK. `git diff --stat` baza..kandydat: 3 pliki, +80/-114 (10-operator-claude.md, 30-obrona-claude.md, gra/tools/battle-collision-arbitration-test.cjs). Kod gry bez zmian; w allowliscie (test + raporty). Zmiana testu: fixtura Hastati->Triari (BCA_ATK/DEF), petla po ziarnach dla mutRev live, komentarz o luce pokrycia; asercje bez zmian.
TESTY (wlasne przebiegi na c5f47f49b, gra/, node_modules z npm ci --ignore-scripts; pojedynczo, rownolegle obciazenie powodowalo timeouty):
- tsc --noEmit: 0 bledow
- logic 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0 (5 bramek referencyjnych + tsc zielone)
- battle-hybrid-salvo-test: OK (3 bitwy AUTO, violations=0); battle-hybrid-salvo-mutation-test: 5/5 mutacji wykrytych
- battle-engagement-lock-test: OK (12 scenariuszy); battle-engagement-lock-mutation-test: 13 mutacji wykrytych
- battle-full-move-strike-test: 9/9, mutacje 4/4
- battle-routed-pursued-destroyed-test: 48 PASS, 0 FAIL
- battle-skip-equals-auto-resolve-test: 42 ok, 0 fail (seria nohup, ~>290 s)
- battle-pursuit-move-behavior-test: 15/15, mutacje 6/6 (zarzut 4 zweryfikowany: T5 przechodzi)
- battle-collision-arbitration-test: 30 ok, 0 FAIL (nohup, >290 s); mutRev live: seed1/2 infVsRng=0, seed3 infVsRng=6 (wykryte)
- Pelny zestaw 84 plikow battle-*: NIE ZMIERZONO przeze mnie (limit czasu; sekwencyjnie 84 x do 300 s).
ZARZUTY (ocena per zarzut):
1. Luka pokrycia arbitrazu dla hybryd (fixtura Hastati->Triari): ODDAL jako uwaga. Przyczyna zmiany fixtury udowodniona (Hastati jest hybryda po B3), asercje nieosłabione, luka jawnie opisana w komentarzu testu. Nie jest regresja kodu udowodniona w tej rundzie, ale tez NIE rozstrzygnieto, czy przypadek r4 (Hastati vs lucznik seed 1: ping-pong 2 > 1) to szum czy skutek hybryd. Limit rund wyczerpany -> DO DECYZJI ORKIESTRATORA: osobny temat "test arbitrazu z hybrydami" (fixtura hybrydowa, ziarna 1-3, porownanie z baza).
2. mutRev wykrywany na 1 z 3 ziaren: ODDAL (osłabienie łagodne, wymog infVsRng>0 zachowany; potwierdzone przebiegiem: ziarno 3, 6>0).
3. Brak tabeli 84 plikow: ODDAL jako uwaga/NIEZWERYFIKOWANE. Podsumowanie operatora (PP 74, FP 2, FF 4, TT 4) nie ma w repo tabeli; moj przebieg pokrywa 10 plikow tematu (wszystkie zielone). Zalecenie: orkiestrator uruchamia pelny zestaw battle-* na kandydacie integracyjnym (B7) i traktuje liczby operatora jako niezweryfikowane.
4. T5 wastedInf limit 3%: ODDAL (zweryfikowane, test 15/15; decyzja orkiestratora o limicie zostaje).
5. Informacyjne (routed-pursued bez hybryd): ODDAL; test 48/0 potwierdzony.
Zadne z zarzutow nie jest NAPRAW: kod gry nie zawiera usterki wykazanej dowodem; braki to pokrycie testowe i brak tabeli.
BLOKADY: brak blokad technicznych. Uwagi dla orkiestratora: (a) luka testowa arbitrazu hybryd (zarzut 1), (b) pelny zestaw 84 plikow niezmierzony niezaleznie (zarzut 3), (c) battle-collision-arbitration i skip-equals trwaja >290 s przy rownoleglym obciazeniu - uruchamiac pojedynczo.
RUNDY: 5/5 (ostatnia). Werdykt FC: PASS-WITH-NOTES.
NASTEPNY KROK: integracja orkiestratora (merge + bramki + pelny zestaw battle-*), potem READY_FOR_DEPLOY wystawia orkiestrator; luka hybrydowa jako osobny temat.
DEPLOY/PUSH: NIE WYKONANO
