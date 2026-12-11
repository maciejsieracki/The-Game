STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1
GOAL: lucznicy atakujacego w szturmie bez machin ida pod mur i strzelaja, gdy piechota jest zamrozona (Q130=A); koniec bitwy bez zmian (wygrana atakujacego tylko gdy padna wszyscy obroncy, inaczej remis po 150 rundach)
ZMIANY/COMMIT: kandydat dd13eaf2c (potomek bazy d12fdc95e, merge-base OK). Kod gry: tylko gra/src/battle/battleScene.ts (+7/-2, _rangedFiringStepStaysBehindMelee: filtr !_siegeApproachRestricted, brak linii -> true). Reszta: nowe gra/tools/battle-siege-archers-advance-when-infantry-frozen-{entry.ts,entry.html,test.cjs} + raporty. battle-engagement-lock-entry.ts przywrocony do bazy (zarzut 5 usuniety). Plan limitu 150 rund / _roundCapVerdict nietkniete.
TESTY (wlasne przebiegi FC na dd13eaf2c):
- tsc --noEmit: tylko znany eventViewport.ts:38 TS2488.
- test tematu: PASS (8 zapytan): sonda zasiegu kol. 38,38,39, strzaly 15/14; straznik galezi mieszanej maxExcess -2; pelna bitwa ziarna 1-5: remis, 150 rund, 36 strzalow lucznikow, 1 zywy obronca (spojne z regula Q130=A).
- baza d12fdc95e (BEL_BASE_SRC): FAIL (kol. 36,36,36, 0 strzalow). Mutant M1 FAIL, M2 FAIL.
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; units-battle-rules-data 76/0; vite build poza repo OK.
- regresja: battle-engagement-lock OK; battle-cavalry-melee-exception OK; battle-autobatch-engaged-target-priority OK; battle-siege-machines-walls OK (13 scen., K4 machiny: atakujacy nadal wygrywa w tym ttescie nie jest wprost mierzony); battle-siege-nearby-units-join 14/0; battle-ranged-mounted-doctrine 10/10; battle-ranged-approach-regression wykonal sie (wynik w JSON, zmodyfikowal tracked evidence JSON - cofniete, nie commitowane).
OCENA ZARZUTOW: (1) harness r3 nieobecny w repo i na SIEGESTALL-r3 (sprawdzone) -> pelna tabela PRZED/PO na presecie r3 i ziarnach 3/5 wygranej atakujacego NIE ZMIERZONO; zastapiona pelna bitwa na fixturze (ODDAL jako uwaga, nie blokuje: kod = P1 w zakresie bramki lucznikow, brak zmiany reguly konca). (2) asercja konca bitwy dodana - przyjete. (3) pelne mutation-testy siege-machines/cavalry/lock nie uruchomione, ale wersje nie-mutacyjne zielone - uwaga. (4) seed nie zmienia wyniku fixture'a - uwaga. (5) naprawione. (6) straznik galezi mieszanej dodany; czesciowe zamrozenie bez gwarancji (przechodzi tez na bazie).
BLOKADY: brak blokujacych. NIE ZMIERZONO: preset r3 (siege=1, atkhp=1, defhp=0.04), K4 z machinami na presecie, wygrana atakujacego po wybiciu obroncow; fixture konczy remisem z 1 zywym obronca mimo 36 strzalow (zgodne z Q130=A, ale nieudowodnione ze szturm realnie wygrywa).
RUNDY: FC 1 / 5 (obrona r2)
NASTEPNY KROK: integracja orkiestratora (FF kodu gry z dd13eaf2c), ewentualny pomiar r3 jako osobny temat
DEPLOY/PUSH: NIE WYKONANO
