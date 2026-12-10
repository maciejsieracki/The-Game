STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-AUTOBATCH-ENGAGED-TARGET-PRIORITY-FIX-Q1
GOAL: w bitwie AUTO cios jednostki zwartej idzie w pierwszego wiazacego (Z7/Q100=A), bez psucia wyjatkow Z9/Z10/D2
ZMIANY/COMMIT: kandydat d12fdc95e (baza ed46bfefe). Allowlista OK: gra/src/battle/battleScene.ts (+4/-1, tylko _resolveAutoBatchAttack), gra/tools/battle-autobatch-engaged-target-priority-test.cjs (nowy), runs/.../10-operator-claude.md. Brak zmian poza zakresem, brak oslabionych testow (zadnych modyfikacji istniejacych testow).
TESTY (wlasne, surowe wyjscie):
- tsc --noEmit: jedyny blad src/ui/eventViewport.ts(38,24) TS2488 (znany, poza zakresem).
- logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6; units-battle-rules-data-test 76/0 (w repo nie ma units-battle-rules-test.cjs, istnieje tylko wariant -data-); vite build --outDir poza repo i /tmp: OK (15 s).
- Test tematu na kandydacie: 16/16 ziaren wrongTarget=0, "OK ... (16 ziaren S4b, wrongTarget 0)"; rundy 14-19.
- Baza (BEL_BASE_SRC = battleScene.ts z ed46bfefe): FAIL 6, ziarna 2,4,8,10,11,14 wrongTarget=1, pozostale 0 (zgodnie z dispatchem). Rundy baza/kand: s2 15/14, s4 16/14, s8 19/19, s10 16/16, s11 16/15, s14 17/18; zwyciezca zawsze atak (alive atk 4, def 0) w obu.
- Mutacja wlasna (podmiana zrodla na wersje bazowa, plik nietkniety): test czerwony 6/16, czyli test dowodowy jest skuteczny.
- Regresja: battle-engagement-lock-test OK (12 scen., 3 bitwy, wrongTarget 0, violations 0); battle-cavalry-melee-exception-test OK (7 bitew, cavStrikes=42 cavHops=8 chariotStrikes=28 chariotHops=2); battle-hybrid-salvo-test OK (3 bitwy); battle-natural-chariot-r5-test: brak asercji pass/fail, przebieg baza vs kand zblizony (trace R5 508 vs 517), bez regresji.
- Analiza kodu: _liveEngagers zwraca tylko realnie zwiazanych; _engageMelee nie wiaze wyjatkow (rzymski, konnica CAV_EXEMPT, machiny, lucznik na murze), wiec Z9/Z10 nie sa dotkniete poprawka.
BLOKADY: brak
RUNDY: ocena Evaluatora r1/5
NASTEPNY KROK: Obrona / Final Control
DEPLOY/PUSH: NIE WYKONANO
ZARZUTY: brak blokujacych.
UWAGI-DLA-ORKIESTRATORA (nie zarzuty):
1. Test pokrywa tylko S4b (Rydwan egipski vs Wojownik tyrrenski, Rownina); inne sklady/tereny, S1-S4a, S3 i bitwa reczna NIE ZMIERZONO (poprawka jest w sciezce auto-batch, reczna nietknieta z konstrukcji).
2. Poprawka nie ustawia lockStruckRound jak _engagedLockStep; ewentualny podwojny cios zwartej jednostki w jednej rundzie (zamrozony plan + zywa aktywacja) nie wystapil w 16 ziarnach, ale nie jest zbadany (przedistniejace).
3. Dispatch wymienia units-battle-rules-test, ktory nie istnieje; uzyto -data-test.
