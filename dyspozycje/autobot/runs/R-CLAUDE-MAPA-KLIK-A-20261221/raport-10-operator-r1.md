STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPA-KLIK-A-20261221
GOAL: klik w mapę SVG -> heks (q,r) odwrotną projekcją, obrys zaznaczenia, zdarzenie hexSelected
ZMIANY/COMMIT: src/rendering/hexPick.ts (nowy), src/controller/hexSelection.ts (nowy), src/rendering/hexPick.test.mjs (nowy), visibleMap.ts (export HEX_SIZE, center), main.ts (podpięcie + linia „Wybrany heks”), tools/dom-harness/run-mapa-duza.mjs (klik). Układ webu: axial pointy-top (picker.ts worldToAxial, pin 07d2fbd72), zgodny z center() SVG; współrzędne to {q,r} z DTO.
TESTY: PRZED: tsc 0, 87 testów .mjs OK, harness:mapa-duza rc=0, check rc=0. PO: tsc 0, 91/91 .mjs OK, harness:mapa-duza rc=0 (1062 kliknięć 168x120 w Chromium, 0 niezgodności, poza mapą brak zdarzenia, 8 <path> bez zmian; czas klik śr. 1,47 ms, łącznie 1565 ms), --mutate rc=1, check rc=0, git diff --check 0. Test jednostkowy: 8x5 wszystkie 40 kafli i 168x120 ≥600 kafli (brzegi, nieparzyste wiersze, 6 punktów wewnątrz każdego heksa, letterbox), punkty poza mapą -> null.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
