STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AUTO-RATIONS-AI-PARITY-Q1
GOAL: Niezależny końcowy werdykt dla kandydata ffe511300 (baza d6752ee5c): opcja „Korzystaj z zapasów” dla Auto-Żywienia, bez regresji T60.
ZMIANY/COMMIT: kandydat ffe511300 (potomek d6752ee5c; merge-base --is-ancestor = OK). git diff --stat: 9 plików (+226/-46), wszystkie w allowliście: gra/src/game/empire-food.ts, gra/src/main.ts, gra/src/ui/empireDetailPanel.ts, 4x gra/tools/*.cjs, 2 raporty runs/. Brak WERSJE.md, gra-robocza, rust-port. Ten raport = jedyny dodany plik FC.
TESTY (własne, surowe wyjście, node_modules z npm ci):
- git diff --check d6752ee5c ffe511300: puste, OK
- tsc --noEmit: exit 0
- logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6
- auto-wyzywienie: bilans-clamp 22/0; flow-balance 24/0; kosztarmii-kryterium 18/0; live-recalc 65/0; population-growth-live-recalc 42/0; rowny-wzrost 60/60; stan-przycisku 93/0
- T60: stone-war-turn-60 17/0; forced-war-stone 34/0; forced-war-stone-main-guard 15/0; wojna-wymuszona-prog-tury-gracz 15/0
Przegląd kodu: flaga autoRationsStockpileOwners jest czyszczona przy nowej grze, zapisywana w meta i wczytywana tylko dla foteli człowieka; ścieżka OFF zachowuje requireFlowBalance/requireProductionSurplus jak dotąd; ON luzuje je tylko dla właściciela z flagą i miast z autoWyzywienie.
Ocena zarzutów: (1) naprawiony w obronie (sonda H, mutacja usunięcia zapisu daje FAIL; stan-przycisku 93/0 potwierdzone). (2) naprawiony (C3b, flow-balance 24/0). (3) fakt bez wpływu na kod. (4) NIE_ZMIERZONO na maksymalnym poziomie — akceptowane jako notatka (hak startGame nie wystawia tych parametrów).
BLOKADY: brak.
NOTATKI: FC nie powtarzał żywego testu Chromium round-trip (OFF→ON→zapis t2→OFF→t3→wczytanie); polega na dowodzie Evaluatora (tura 2, checkbox ON, pageerrors []) oraz na testach statycznych zapisu/odczytu. Poziom maksymalny i hotseat>0 z flagą ON: NIE_ZMIERZONO.
RUNDY: FC 1/5.
NASTĘPNY KROK: integracja orkiestratora (FF/merge na main) i FALA 951 na ROBOCZĄ po osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO
