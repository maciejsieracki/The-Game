STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-BUILD-PORZADKI-B-20261220
GOAL: npm run check rc=0 bez ukrywania różnic względem pinu web; mapa SVG pokryta testem.
ZMIANY/COMMIT: ddf2f7a37 — diff vs 2f55fabe5 = dokładnie 4 pliki allowlisty (manifest repin-ui3, main.ts, rendering/visibleMapSvg.ts, visibleMapSvg.test.mjs). Autor Claude <noreply@anthropic.com>, ostatnia linia Claude-Session.
TESTY (własny świeży worktree): npm run check rc=0 (no-logic-imports 0, pin-copies 0, ui2 0, ui3 niezgodnych=0); tsc 0; node --test 42/42; vite build rc=0; harness:newgame 1194/1194 js/console errors 0 (bez wzrostu); Chromium ok polygons=40 svgRect, stale polygons=0/brak mapy.
Manifest: web delta 86d510c66→9b019a7d8 = 7 linii (autoBuildEnabled), WSZYSTKIE obecne w porcie (0 niedopasowań, zmierzone niezależnie); 0 kolizji onlyPort z liniami zmiany weba (onlyPort nie może więc maskować utraty zmiany weba); 281 wpisów (219 +, 62 −), exact-multiset. Generyczne: 24 (7 pustych, 11 "}", itd.) — zużywane po licznikach, ryzyko niskie.
Mutacje: dopisanie linii → DELTA fail rc=1; usunięcie linii portu → fail (martwy wpis onlyPort); usunięcie linii autoBuildEnabled (zmiana weba) → DELTA fail. Weryfikator niezmieniony.
BLOKADY: brak. Uwaga (nie wada): onlyPort nie wykrywa dryfu semantycznego wewnątrz opisanych linii — ograniczenie istniejącego mechanizmu.
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
