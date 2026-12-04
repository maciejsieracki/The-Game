STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1
GOAL: ustalić przyczynę rozjazdu AI po wczytaniu (egipt s4242 T25, skarb AI właścicieli 4 i 7 od t27) potwierdzoną mutacją; naprawa tylko po potwierdzeniu.
ZMIANY/COMMIT: kandydat 3795da882293cfc6ca482730fdbcda9b2c57d0a1; git merge-base --is-ancestor b6ace4dd5 3795da882 = TAK. git diff --stat b6ace4dd5..3795da882: 12 plików, +327, wszystkie pod dyspozycje/autobot/runs/R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1/ (allowlista OK); git diff --stat -- gra = pusty (gra/src i gra/data bez zmian).
TESTY: bramki gry NIE uruchomione przeze mnie (brak gra/node_modules w worktree; kod gry identyczny z bazą, więc wynik bazy nie może się zmienić). Wyniki obrony (tsc 0; logic 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0; save-block 26/0; battle-save 8/0) nie zweryfikowane niezależnie. Dowody potwierdzone czytaniem evidence: r2-treasury (t25/t26 skarb równy; t27 owner4 936 vs 1010, owner7 260 vs 332; t28-t31 narasta), r4/r5 wg raportu.
OCENA ZARZUTÓW (bez etykiet ról):
 1 SŁUSZNY: kryterium binarne (przyczyna potwierdzona mutacją + naprawa czerwony->zielony) niespełnione; M1,M3,M4,M5,M8 nie znoszą rozjazdu; obrona przyjęła. -> FAIL.
 2 SŁUSZNY: wejścia refreshTradeRoutes w t27 nie zrzucone (tradeParams/IncomeParams z _menuDifficulty, prevTradeRoutes, isAtWar, hasTradeTreaty, kolejność cities); obrona przyjęła, odłożone do r3.
 3 SŁUSZNY: eliminacja wejść tylko dla t25/t26, rozjazd tras w t27.
 4 SŁUSZNY: patchy M1,M3,M4,M5 nie ma w repo (jest tylko M8 i hooki); nieodtwarzalne - w r3 odtworzyć albo jawnie oznaczyć.
 5 SŁUSZNY, sprostowany w 30-obrona (evidence potwierdza różnice cities/cache już w t25/t26 przy równych skarbach).
 6 CZĘŚCIOWO: obrona zgłasza bramki zielone; kod gry bez zmian, więc nie jest to blokada tej rundy; przy zmianie gry w r3 komplet bramek obowiązkowy, uruchomiony przez FC na własnym drzewie.
WARTOŚĆ RUNDY: zawężono pierwszy różniący się składnik do pieniadzZTras (lista tras w tiku t26->t27; t26 lista identyczna 88/88, t27 różna 79/90), wykluczono cache'e tury (M8). Kandydat H-DIFF (_menuDifficulty nie w zapisie, ustawiany tylko przy starcie nowej gry) jest hipotezą statyczną, niezmierzoną.
BLOKADY: brak potwierdzonej przyczyny i naprawy; brak zrzutu wejść refreshTradeRoutes.
RUNDY: 3/5 zużyte w sensie obrony (operator r2 + obrona); pozostają rundy 4-5.
NASTĘPNY KROK (runda następna, TEN SAM ID, Haiku): (a) zrzut wejść refreshTradeRoutes t26->t27 kontrola vs zapis (_menuDifficulty/params, prevTradeRoutes, hasContact/hasTradeTech/isAtWar/hasTradeTreaty, kolejność cities); (b) mutacja H-DIFF i/lub pola, które się różni; (c) po potwierdzeniu naprawa + test czerwony->zielony (skarb AI t27 = 936/260), pełne bramki, ustawienia maksymalne; (d) patche M1,M3,M4,M5 odtworzyć lub oznaczyć nieodtwarzalne. Przy kolejnym niepowodzeniu zbliża się limit 5 rund - przygotować DECISION_REQUIRED.
UWAGI-DLA-ORKIESTRATORA: bez nowych wątków poza opisanymi w 10-operator (K1 SEED1ND; normalizator wczytania materializuje pola - osobny przegląd).
DEPLOY/PUSH: NIE WYKONANO
