STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ENDTURN-HEAL-STUCK-PREBATTLE-FLUSH-NOT-CLEAR-Q1
GOAL: healStuck... nie kasuje zaleglej kolejki bitew bez wczesniejszego pokazania; atak nie znika po cichu.
ZMIANY-COMMIT: oceniony kandydat 97d5302bec46f535b123bdb2155f30bf1f0d35ea (baza 7b6d0abd0d0e105ce507f4edff687d90a8fcfdc2). Allowlista OK: diff = gra/src/main.ts (tylko healStuck...), gra/tools/endturn-heal-flush-not-clear-q1-test.cjs, 10-operator-claude.md. Brak zmian preBattle.ts, battleScene.ts, gra/data. Logika zmieniona wylacznie w ciele healStuck (+3 guardy return, komentarze).
TESTY (wlasny przebieg, kandydat): tsc --noEmit: 1 blad src/ui/eventViewport.ts:38 TS2488 (identyczny jak baza, przedistniejacy); logic-test 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21; combat OK (wszystkie EXIT=0); test tematu 12/0 (baza: pass=7 fail=5); endturn-battle-deadlock 38/0; deadlock-exec 80/0; heal-stale-blockers 23/0; koniec-tury-f1-f4-runda3 39/0; koniec-tury-g1-g2-runda4 41/0; load-game-blockers-exec-test exit 1 TAK SAMO na bazie (przedistniejacy).
Mutacje wlasne na main.ts kandydata: A (usuniety flush) 8/4 CZERWONY; B (usuniety guard hasPending po flushu) 11/1 CZERWONY; D (clear przed flushem) 9/3 CZERWONY; C (odwrocony warunek flushu !endTurnInProgress -> endTurnInProgress) 12/0 ZIELONY (niewykryta).
BLOKADY: brak
RUNDY: 1/5 (ocena Evaluatora)
NASTEPNY KROK: Obrona, Final Control.
DEPLOY-PUSH: NIE WYKONANO

ZARZUTY (notki, zadna blokujaca):
1. Test tematu to pin tekstowy, nie behawioralny; dispatch wymagal scenariusza stanu (kolejka niepusta, preBattle zamkniety, wiek >8 s -> bitwa pokazana). Dowod: mutacja C przechodzi 12/0. Pokrycie behawioralne czesciowe przez endturn-battle-deadlock-exec-test (80/0), bez przypadku endTurnInProgress + wiek >8 s bez clear.
2. Przesłanka dispatchu czesciowo nieprawdziwa: flush przed clear juz byl w bazie poza endTurnInProgress; realna luka = galaz endTurnInProgress (clear bez flushu) i brak battleUiResolving. Kandydat rozwiazuje to zasadnie (odstepstwo zglosil operator). Nowy skutek: w endTurnInProgress kolejka nie jest czyszczona, polegamy na flushu w finally endActiveHumanTurn - NIE zmierzono na zywo.
