STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1
GOAL: szturm bez machin nie zastyga; lucznicy atakujacego ida pod mur i strzelaja; wygrana atakujacego tylko gdy obroncy wyeliminowani, inaczej remis po 150 rundach (Q130=A).
ZMIANY/COMMIT: kandydat 5de46826eb8e071af51771b0f3807bddc222ae93 (potomek bazy e219b9569, merge-base --is-ancestor OK). Diff e219b9569..5de46826e: raporty runy, pomiary-r3/tabela-r3.json, gra/tools/battle-siege-archers-advance-when-infantry-frozen-{test.cjs,entry.ts,preset-entry.ts,preset-entry.html}. battleScene.ts nietkniety w tym zakresie (poprawka bramki jest w e219b9569: _rangedFiringStepStaysBehindMelee pomija piechote zamrozona przez _siegeApproachRestricted; pusta linia => krok dozwolony; funkcja wywolywana tylko gdy meleeLine istnieje, wiec "pusta" = cala piechota zamrozona).
TESTY (wlasne, z konsoli):
- tsc --noEmit: tylko znany eventViewport.ts:38 TS2488.
- test tematu na kandydacie: PASS, EXIT=0 (10 sond/fixture, 8 pelnych bitew). Preset r3: seed1 remis 150 (21 zywych obroncow); seed2/3/4/5 atakujacy po 33/27/30/27 rundach, defOnMap 0, defendersAlive 0. K4 (oblezenie_machiny) seed1/3/5: atakujacy po 41/42/44 rundach. Sonda advance-frozen: archerShots 14-15, kolumny 38-39.
- ten sam test na BAZIE d12fdc95e (BEL_BASE_SRC): FAIL, EXIT=1; advance-frozen archerShots 0, kolumny 36; preset seed1 remis 150 z 27 zywymi; K4 seed1 62 rundy.
- regresje na kandydacie (EXIT=0): battle-siege-machines-walls (13 scen.), battle-cavalry-melee-exception, battle-engagement-lock, battle-autobatch-engaged-target-priority, battle-siege-nearby-units-join (14/0), logic 213/213, tech-tree 20/0, research, unit-replace 21/21, combat, units-battle-rules-data 76/0.
OCENA ZARZUTOW: 1 allowlista preset-entry: narzedzia tylko testowe, wymagane przez dispatch r3(A) - akceptuje rozszerzenie (decyzja orkiestratora). 2 sonda static=1 to straznik, pozytywna asercja w advance-frozen i presetach - nie wada. 3 ziarna fixture identyczne - tylko etykieta; dowodem presety, komentarz dodany. 4 szybsza wygrana K4 (41-44 vs 62) - skutek uboczny w tym samym kierunku (atakujacy nadal wygrywa), UWAGA do wiadomosci. 5 "rozbici" = wyeliminowani zgodnie z _checkEnd i Q130=A "padna" - ryzyko interpretacji u wlasciciela (UWAGA). 6 NIE ZMIERZONO: bitwa reczna, inne uklady muru, AUTO w czasie rzeczywistym, regresje battle-* na bazie, mutacja M1 nie powtorzona (obrona zgłosila mutacje MA FAIL, nie powtarzalem).
BLOKADY: brak
RUNDY: FC po rundzie 3/5
UWAGI-DLA-ORKIESTRATORA: (a) potwierdzic allowliste preset-entry; (b) tempo K4 +30% szybciej; (c) wygrana atakujacego przez rozbicie (25 rozbitych + 3 martwych) - potwierdzic z wlascicielem, ze to spelnia "padna wszystkie"; (d) seed1 pozostaje remisem (lucznicy muru), zgodnie z celem.
NASTEPNY KROK: integracja orkiestratora (merge 5de46826e), bramki, rejestr; deploy tylko za zgoda.
DEPLOY/PUSH: NIE WYKONANO
