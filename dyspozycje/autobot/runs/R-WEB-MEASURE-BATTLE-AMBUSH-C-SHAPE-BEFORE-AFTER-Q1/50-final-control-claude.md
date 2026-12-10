STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-AMBUSH-C-SHAPE-BEFORE-AFTER-Q1
GOAL: zmierzyc wplyw strefy C zastawiajacego na bitwe z zasadzki (baza 1a571aee1 vs kandydat ed46bfefe)
ZMIANY/COMMIT: kandydat 68cb2a3ea; ed46bfefe jest przodkiem (is-ancestor OK); git diff --stat ed46bfefe..68cb2a3ea = 11 plikow, wylacznie w runs/<ID>/ (+13088); gra/ nietknięte (diff pusty). Allowlista zachowana.
TESTY: tsc i 5 bramek referencyjnych NIE URUCHOMIONE: brak zmian w gra/ (diff pusty, kod identyczny z ed46bfefe), w worktree brak node_modules. Wlasny przelicz agg-ambush.cjs na surowych JSON: 32+32 wpisy, 64/64 finished, 0 pageErrors, start[] identyczne 32/32; liczby zgodne z K4 obrony (A amb=def: baza 6/2, kand 8/0, med. rund 17 vs 15,5; B 8/0 w obu).
OCENA ZARZUTOW: 1 (brak bazy), 2 (15/32), 3 (blokada czasowa), 6 (brak K1/K4/wniosku) - NAPRAWIONE (dane i pliki istnieja). 4 (para nieizolowana) i 5 (C niezweryfikowane) - ODDANE jako uwaga, ujawnione w obronie.
BLOKADY / UWAGI:
 1. Wniosek o ksztalcie C jest NIEDOWIEDZIONY. Sonda (ambush-measure-entry.ts l.32-38) ustawia deploy:true i od razu wola _endDeployPhase(); zastawiajacy nie przechodzi przez faze rozstawiania ze strefa C (domyslne pozycje, np. kolumna atk q=31), wiec start[] jest identyczny baza/kandydat. Harness najpewniej w ogole nie cwiczy strefy C. Roznice wynikow (A: 8/8 vs 6/8, Fisher p~0,47) to szum + 11 innych plikow (battleScene.ts +474), nie dowod dzialania C.
 2. Brak kontroli baza+sama strefa C i weryfikacji kratek wzgledem ambushCShapeAllowed.
 3. amb=none to bitwa bez fazy deploy, nie kontrola tej samej mechaniki.
 Wartosc: porownanie bitew zasadzki miedzy drzewami - rzetelne; atrybucja do C - NIE.
 Poziom maksymalny: AUTO, predkosc idx 9, trudnosc AI x1,05 symetrycznie; seedy 1-8.
RUNDY: 3/5 (FC po operator r1 + obrona r2)
NASTEPNY KROK: przyjac jako pomiar informacyjny bez wniosku o C; osobny temat: harness z realnym rozstawieniem zastawiajacego przez strefe C (AI-deploy) i para izolowana. Kopie /home/user/vb-amb-base i /home/user/vb-amb-cand do posprzatania przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
