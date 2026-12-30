STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-T1 (test S2 scalenia, dopisek 2 dispatchu)
GOAL: S2 testu memory-unit-static-merge-test.cjs sprawdza draw calle B względem poziomu main @ 0eca8e685 (4248), zamiast progu B < 40% A; reszta asercji bez zmian.
ZMIANY/COMMIT: aa6b7a1a9 (baza 3a2168454, gałąź wip-gk-int, worktree /tmp/claude-0/s/652261097068/gk-int). Allowlista: gra/tools/memory-unit-static-merge-test.cjs (+5/-2). Brak innych zmian. Nie użyto git add -A. Nic nie wypchnięto.
TESTY:
- PRZED (gałąź 3a2168454, stary S2 = B < 40% A): 8 pass, 1 fail. S2 FAIL: A=8774, B=3664 (3664 >= 0,4*8774=3509,6). S1, S3-S8 OK.
- MAIN 0eca8e685 (git archive gra/, test z nową asercją, poza repo): 9 pass, 0 fail. S2 OK: A=12640, B=4248, limit=4248. S1 OK (B 3313 < 40% A 11705).
- GAŁĄŹ po zmianie (aa6b7a1a9): 9 pass, 0 fail. S2 OK: A=8774, B=3664 <= 4248. S1 OK (B 2729 < 40% A 7839), S3 idle 5 px / march 0 / attack 0 (limit 120), S4 picking zgodny 170/170, S3b 0 px, S5 OK, S6 LOD OK (schowane części B == A), S7 pule puste, S8 0 błędów strony.
- Wynik zgodny z dispatchem: B na gałęzi (3664) jest poniżej poziomu main (4248).
- Komenda: cd gra && node tools/memory-unit-static-merge-test.cjs (z symlinkiem gra/node_modules do zależności w scratchpadzie, usunięty po teście).
- Logi: /tmp/claude-0/s/652261097068/scratchpad/gk-branch-run1.log (przed), gk-main-run.log (main), gk-branch-run2.log (po).
BLOKADY: brak. Uwaga: zależności (three 0.169, esbuild 0.28, playwright) zainstalowane w /tmp/claude-0/s/652261097068/scratchpad/gk-deps poza repo; Chromium z /opt/pw-browsers/chromium.
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator: Final Control dla aa6b7a1a9 (test-only, bez zmiany gry), potem integracja po sprawdzeniu merge-base i git diff --stat.
DEPLOY/PUSH: NIE WYKONANO
