# OBRONA — R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1 (runda 3, obrona po Evaluatorze bd52f017b)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1
GOAL: odpowiedzieć na zarzuty 1-6 Evaluatora (przyjąć albo odrzucić z dowodem), uzupełnić brakujące bramki i mutację częściowego zamrożenia.
ZMIANY-COMMIT: kandydat 37a63d28d (checkout --detach). Zmiana w tej rundzie: tylko komentarz w gra/tools/battle-siege-archers-advance-when-infantry-frozen-test.cjs (zarzut 3). Kod gry (battleScene.ts) NIETKNIĘTY. Raport: ten plik. Czubek pracy: patrz pole sha w odpowiedzi orkiestratora (commit tej rundy).

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ (jako odchylenie od allowlisty, decyzja orkiestratora/FC). Pliki gra/tools/battle-siege-archers-advance-when-infantry-frozen-preset-entry.ts i .html są nowe. Dispatch r2 dopuszczał literalnie tylko battle-siege-archers-advance-when-infantry-frozen-entry.ts/.html. Preset-entry jest wymagany przez dispatch r3 punkt (A) (pełna bitwa presetu r3), bez niego nie ma asercji na pełnej bitwie. Nie usuwam go. Prośba do orkiestratora: zaakceptować rozszerzenie allowlisty o ten plik albo wskazać inne miejsce dla harnessu presetu.
2. ODRZUCAM z dowodem. Sonda static=1 jest straznikiem (zgodnie z opisem w nagłówku testu), a nie dowodem poprawki. Asercja POZYTYWNA jest w sondzie sc=siege-archers-advance-frozen (test: `archerShots > 0` i `archerCols >= 37`) oraz w asercjach pełnych bitew presetu (ziarna 2-5 i K4: wygrana atakującego i 0 żywych obrońców; ziarno 1: remis po 150 rundach z żywymi obrońcami). Wyniki kandydata 37a63d28d: sonda advance-frozen ax=28 archerShots 15, archerCols [38,38,39]; presety w sekcji TESTY.
3. PRZYJMUJĘ. Fixture sc=siege-full daje identyczny wynik dla ziaren 1-5 (36 strzałów, remis 150, defAlive 1), więc nie jest dowodem na seed. Dodano komentarz w teście, że dowodem na pełnej bitwie są PRESET_QS. Asercje fixture nie zostały usunięte (nie osłabiam testu).
4. ODRZUCAM jako zarzut kryterium, PRZYJMUJĘ jako uwagę. Tempo K4 (oblężenie_machiny) to 41/42/44 rundy dla ziaren 1/3/5 na kandydacie wobec 62/62/62 na bazie (pomiary-r3/tabela-r3.json, wiersze k4base/k4cand). Dispatch wymaga wygranej atakującego, a ta jest zachowana. Zmiana tempa nie jest kryterium tego tematu. Zapisane w UWAGI-DLA-ORKIESTRATORA.
5. ODRZUCAM z dowodem (kod silnika). Rozbici (routed) są liczeni jako wyeliminowani: battleScene.ts:2113 (komentarz pola `routed`: „counts as OUT for victory”) oraz _checkEnd (battleScene.ts ok. l. 11151-11160: `aliveD = def.some(u => !u.dead && !u.fadingOut && !u.routed)`). Dispatch r3 też tak określa („obrońcy rozbici lub martwi”). Pomiar rozdziela oba stany (tabela-r3.json, cand ziarno 3: obroncy zywi 0, rozbici 25, martwi 3; ziarno 1: zywi 21, rozbici 4, martwi 3). Ryzyko interpretacji „padną wszystkie jednostki” (Q130=A) jest po stronie właściciela: jeśli miał na myśli wyłącznie zabitych, to wymaga potwierdzenia i zmiany reguły, czego ten temat nie robi.
6. PRZYJMUJĘ w części dotyczącej regresji i mutacji (wykonane niżej). Pozostaje NIE ZMIERZONO: bitwa ręczna, inne układy muru, tryb AUTO w czasie rzeczywistym, regresje battle-* na BAZIE (patrz TESTY).

## TESTY (surowe wyniki z wyjścia konsoli; kandydat 37a63d28d + komentarz)
- `npm ci --ignore-scripts` w gra/: wykonane (node_modules utworzone w worktree).
- Test główny na kandydacie: `node tools/battle-siege-archers-advance-when-infantry-frozen-test.cjs` → `PASS battle-siege-archers-advance-when-infantry-frozen (10 sond/fixture, 8 pelnych bitew presetu)`, EXIT=0.
  - SONDA advance-frozen ax=28: archerCols [38,38,39], archerShots 15; ax=27: archerShots 14.
  - SONDA static=1 ax=28 i ax=30: maxExcess 0, archerShots 0, lineCol 33.
  - PRESET (mode=skip siege=1 atkhp=1 defhp=0.04): seed1 remis 150 rund, defendersAlive 21 (defOnMap 25); seed2 atakujacy 33 rundy, 0 żywych; seed3 atakujacy 27, 0; seed4 atakujacy 30, 0; seed5 atakujacy 27, 0.
  - K4 oblezenie_machiny: seed1 atakujacy 41 rund, seed3 42, seed5 44; 0 żywych obrońców we wszystkich.
- Mutacja MA (dokładnie `return progress(candidateCol) <= meleeLaneProgress + 8;`, zalecana przez Evaluatora dla zarzutu 5): `SIEGE_MUT=MA` → FAIL, EXIT=1. Sonda static=1 ax=28 i ax=30: maxExcess 4 (luzowanie wykryte); sonda FAIL: „lucznik wyszedl przed niezamrozona linie (o 4 kol.)”. Wniosek: część częściowego zamrożenia jest chroniona testem.
- Czerwony na BAZIE: `BEL_BASE_SRC=<battleScene.ts z d12fdc95e>` (git show d12fdc95e:gra/src/battle/battleScene.ts) → FAIL, EXIT=1. Sonda advance-frozen: archerShots 0, archerCols [36,36,36] (łucznicy nie wychodzą); presety na bazie (PRESET, mode=skip siege=1 atkhp=1 defhp=0.04): seed 1-5 remis 150 rund, 27 obrońców żywych (defOnMap 27) → asercje wygranej na seed 2-5 FAIL; K4 oblezenie_machiny seed 1/3/5: atakujący wygrywa po 62 rundach (zgodnie z tabela-r3.json). Asercje presetu i sondy wykrywają regresję.
- tsc --noEmit: jedyny błąd znany eventViewport.ts:38 TS2488, bez nowych.
- Regresje battle-* i bramki na KANDYDACIE (wszystkie EXIT=0): battle-siege-machines-walls-test, battle-cavalry-melee-exception-test, battle-engagement-lock-test, battle-autobatch-engaged-target-priority-test, battle-siege-nearby-units-join-test, logic-test, tech-tree-test, research-test, unit-replace-test, combat-test, units-battle-rules-data-test.
- NIE ZMIERZONO: regresje battle-* na BAZIE d12fdc95e (zarzut 6); vite build poza repo (nie uruchamiano w tej rundzie); mutacje M1/M2 nie powtórzone w tej rundzie (wcześniej w poprzednich rundach).
- Pomiary: nie wykonywano nowych pomiarów presetu r3 (zgodnie z dispatchem, użyto pomiary-r3/tabela-r3.json z Operatora rundy 3). Pomiar rozdziela rozbitych od martwych (zarzut 6 w części pomiaru: PRZYJMUJĘ dane).

## BLOKADY
- Brak blokad wykonania. Otwarte: allowlista preset-entry (zarzut 1, decyzja orkiestratora), regresje battle-* na bazie NIE ZMIERZONO.

## RUNDY
3/5. Ostatni werdykt Evaluatora: FAIL (zarzuty 1-6). Decyzja wymagana: tak, tylko w sprawie allowlisty (zarzut 1) i ewentualnie interpretacji „rozbici” (zarzut 5, do właściciela, jeśli ma to być zmienione).

## NASTĘPNY KROK
Evaluator (ponowna ocena) na commit tej rundy; następnie Final Control. Dla FC: wykonać regresje battle-* na bazie d12fdc95e (NIE ZMIERZONO) i ocenić allowlistę preset-entry.

## DEPLOY/PUSH: NIE WYKONANO

## UWAGI-DLA-ORKIESTRATORA
- Zarzut 4 (tempo K4 41–44 vs 62): fakt zmierzony, poza kryteriami tematu; wymaga oceny FC lub właściciela (nie zmieniano).
- Zarzut 5 (rozbici jako wyeliminowani): zgodne z kodem i dispatchem; to pytanie o znaczenie Q130=A do właściciela, jeśli ma być rozstrzygnięte inaczej.
- Allowlista: plik preset-entry.ts/.html poza literalną allowlistą r2 (zarzut 1).
