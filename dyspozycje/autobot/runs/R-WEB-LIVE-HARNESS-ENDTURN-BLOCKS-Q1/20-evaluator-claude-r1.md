# R-WEB-LIVE-HARNESS-ENDTURN-BLOCKS-Q1 — Evaluator (Sonnet), runda 1/5

STATUS: FAIL (bez werdyktu końcowego; zarzuty 1-4 to niespełnione kryteria dispatchu, 5-8 uwagi)
DOMAIN: PROCESS
TEMAT: R-WEB-LIVE-HARNESS-ENDTURN-BLOCKS-Q1
GOAL: wspólny pomocnik advanceTurn dla harnessu live; 60-turowe partie bez urywania na blokadach.
ZMIANY-COMMIT: kandydat e3ced2fb6 vs baza dc4149b70: 7 plików, allowlista OK (live-harness-endturn.cjs, ai-economy-measure-run.cjs, runs/<ID>/**). gra/src, gra/data: 0 zmian (git diff --stat puste). Brak osłabionych testów (żaden test nie był modyfikowany).
TESTY (odtworzone przez Evaluatora): `node gra/tools/live-harness-endturn.cjs --selftest` -> SELFTEST ZIELONY (6); `node --check ai-economy-measure-run.cjs` OK. Haki w main.ts istnieją (isEndTurnInProgress, nnsGateBlocked, grantPlayerFood, battleState, flushBattles, closeBattleSummary). Dane: seed4242/1337 summary `stop:null, endTurn:60`; logi: 4242 -> 2 blokady, 1337 -> 3 blokady. tsc/bramki gry pominięte: zero zmian w gra/src. Własna mutacja testów dowodowych: NIE WYKONANO (selftest to atrapa; patrz zarzut 3).

## ZARZUTY
1. (kryt. d) Przepięty tylko JEDEN harness (ai-economy-measure-run.cjs, flagą opt-in), dispatch wymagał dwóch. Runner saveload-matrix nie istnieje w bazie (brak saveload-matrix-q2-runner.cjs w gra/tools), ale nie przepięto żadnego innego ai-*.cjs (np. ai-ai-alliance-measure-run.cjs, ai-army-live-measure.cjs). Dowód: git diff --name-only.
2. (kryt. d) "Bez regresji" niewykazane: domyślnie flaga =0, więc stara ścieżka nietknięta, ale ścieżka helpera nie została porównana ze starą na tych samych ziarnach/turach; operator sam pisze NIE ZMIERZONO. Zmieniona kolejność obsługi (NNS ostatni w kodzie, operator pisze "najpierw") niezmierzona.
3. (kryt. b) Brak "czerwonego przed" na prawdziwej grze; czerwień tylko w selftescie z atrapą. Selftest nie pokrywa armyMerge ani techNotice (getElementById=null w atrapie), atrapa nns zdejmuje bramkę bezwarunkowo, a test C asertuje tylko reason!==null (słabe, nie 'limit-prob').
4. (zasada testowania) Poziom "Trudny" nie jest ustawiany: w ai-economy-measure-run.cjs brak jakiegokolwiek odniesienia do trudności (grep pusty); operator przyznaje NIE ZWERYFIKOWANO. Wymóg dispatchu niespełniony i nie zapisany jako założenie z uzasadnieniem.
5. (dowód c) Hash MAPY nie zapisany (tylko stateHash T2/T60 wg runnera); dispatch wymagał hasha mapy każdej partii.
6. (dowód c, jakość) Obie partie doszły do T60 z 2-3 blokadami (nns, battle, offer); nie wykazano, że bez helpera te same partie by się urwały (stara ścieżka też dosypywała NNS i odrzucała oferty). Wartość helpera na realnej grze nieudowodniona.
7. W trybie helpera `counters` w summary zostaje 0 (aiOffersRejected=0 mimo odrzucenia oferty T55 w 1337) — summary wprowadza w błąd; dane tylko w .events.txt.
8. Evaluator nie powtarzał partii 60 tur (~9 min/partię; jsonl poza repo): NIE ZMIERZONO przez Evaluatora, wyniki partii oparte na zacommitowanych summary/events.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona/Final Control; po FAIL runda 2: przepiąć drugi harness, porównać ścieżki na ziarnie, ustawić/uzasadnić Trudny, hash mapy, naprawić licznik w summary, dodać test dla armyMerge/techNotice.
DEPLOY-PUSH: NIE WYKONANO
