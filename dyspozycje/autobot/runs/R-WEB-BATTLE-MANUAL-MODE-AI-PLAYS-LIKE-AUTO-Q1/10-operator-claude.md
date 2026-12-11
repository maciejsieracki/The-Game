STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-MANUAL-MODE-AI-PLAYS-LIKE-AUTO-Q1
GOAL: w bitwie ręcznej strona AI gra tak jak w automatycznej (Q71=B); jednostki gracza wykonują tylko swoje rozkazy (Q90), zablokowana nie przesuwa się ani nie zmienia celu (Z6).
ZMIANY/COMMIT: 96bfc8d6b (baza 83efa86d3). Pliki: gra/src/battle/battleScene.ts (jedna zmiana: warunek bloku doktryn w _activateUnit, ~l. 6462 — doktryny stosowane także do strony AI w trybie ręcznym; gracz nadal sterowany przez _performPlayerOrder), dyspozycje/autobot/runs/R-WEB-BATTLE-MANUAL-MODE-AI-PLAYS-LIKE-AUTO-Q1/K1-roznice.md (tabela różnic K1).
TESTY:
- npx tsc --noEmit: rc=0, brak błędów.
- Zielone po zmianie (headless): battle-engagement-lock-test (OK, 12 scenariuszy), battle-engagement-lock-mutation-test (13 mutacji wykrytych), battle-hybrid-salvo-test (OK), battle-cavalry-melee-exception-test (OK), battle-skip-equals-auto-resolve-test (42 ok, 0 fail), battle-manual-orders-full-move-test (passed), battle-manual-orders-routing-test (passed), battle-flee-manual-test (16 PASS), battle-collision-manual-unselected-test (passed), battle-manual-choice-contract-test (12 passed).
- NIE ZROBIONE: nowy test manualny wykazujący, że wróg w ręcznej porusza się doktrynowo (K2 mutanty/scenariusz) — nie napisany w tej rundzie.
- NIE ZMIERZONO: K5 (pomiar długości i wyników bitew ręcznych przed/po, ≥4 ziarna, speedIdx 9) — brak pomiaru.
- NIE ZMIERZONO: pełny sweep battle-* baza vs kandydat.
- Testy zielone nie dowodzą zmiany zachowania AI w ręcznej: żaden z nich nie porównuje śladów ruchów AI ręczna vs auto.
BLOKADY:
- Q90 tylko częściowo: jednostka gracza bez rozkazu, z domyślnym autoPlay grupy (`_ensureGroupMeta` → autoPlay=true), nadal wykonuje doktrynę w `_performPlayerOrder` (rozkaz `none`, ~l. 19503–19520). Nie zmieniono, bo trzeba rozróżnić AUTO ustawione przez gracza od domyślnego; to decyzja inżynierska do rozstrzygnięcia przez orkiestratora (lub pytanie, jeśli wpływa na grę).
- Q71 w zakresie doktryn: wróg w ręcznej nadal nie korzysta z fali AUTO (sekwencyjna aktywacja zamiast batch) — świadomie zostawione jako różnica mechanizmu.
RUNDY: 1/5
NASTĘPNY KROK: (1) test manualny AI vs AUTO na tym samym ziarnie (ślad ruchów wroga), (2) K5 pomiar przed/po na maksimum (speedIdx 9, speedMul 8), ≥4 ziarna, (3) decyzja o domyślnym autoPlay grup gracza (Q90).
UWAGI-DLA-ORKIESTRATORA: kolejka zadań TaskList zawiera wiele pozycji niezwiązanych z tematem — nie dotykano ich. Dla maksimum poziomu zastosowano: prędkość speedIdx 9 (K5 niezrobiony).
DEPLOY/PUSH: NIE WYKONANO
