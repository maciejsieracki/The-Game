STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TILE-YIELD-B-20261222
GOAL: panel kafla we froncie frontend-v2 jak web (hexContextTooltip, pin 07d2fbd72) zasilany GetTileYield; wartości z mostu, nie ze stałych RIVER_BONUS/FOREST_BONUS.

ZMIANY/COMMIT: abed3baf51926fb75b54589211a9c628217252cf (claude-wip/tile-yield-b). merge-base z origin/rust-port-wip/civ3-claude-20261220 = e84ec2d56 = czubek gałęzi (ls-remote); 1 commit; 12 plików +869/-20; merge-tree rc=0. Allowlista: frontend-v2/src/**, locales pl/en; dodatkowo tools/dom-harness/run-tile-yield.mjs (uznany za "harness Chromium" z dispatchu). Bez Rust, gra/, package.json. FC nie zmieniał kodu i nie commitował.

TESTY (świeży worktree --detach na abed3baf5, usunięty po pracy):
- git diff --check rc=0; typecheck rc=0; test:i18n 6/6; node --test src/**/*.test.mjs 137/137; npm run check rc=0 (niezgodnych=0); vite build rc=0; harness:mapa-duza rc=0; run-tile-yield.mjs rc=0 (6 wierszy, 13 ikon 16px, 0 błędów), --mutate rc=1.
- cargo test w rust-port/i18n (crate wbudowuje zmienione common.ftl; poprzednie etapy tego nie raportują): rc=0, 6/6; .target usunięty.
- Klucze pl/en identyczne (53 klucze tile-* w każdym); 22/22 nazw ulepszeń PL = gra/data/terrain-improvements.json z pinu.
- Mutacje własne wywracają testy: nieaktualny wybór, mgła, suma z linii, surowce bez miasta, kontrola heksa, isCurrent w main.ts, odcięcie Mocy pola.
- Potwierdzone dwie przeżywające mutacje Evaluatora (137/137): improvementKeys -> [] w ui/hexInfoPanel.ts; usunięcie 'get_tile_yield' z COMMANDS_WITHOUT_STATE_EVENT.
- Przegląd kodu: controller.send -> transport.invoke zwraca odpowiedź bez obcinania pól; most dla GetTileYield nie emituje zdarzeń (bridge.rs), więc wpis w COMMANDS_WITHOUT_STATE_EVENT jest poprawny.
- NIE powtarzane przez FC: test drutu z silnikiem (40/40 Operator, 60/60 Evaluator) i porównanie tekstowe z oryginalnym buildHexContextTooltipHtml (6/6, 2016/2304); FC porównał układ i teksty przeglądem kodu pinu.
- Aplikacja natywna Tauri: NIE_ZMIERZONO.

UWAGI (nie blokują, nie wymagają Obrony):
1. Luka testów: brak przypadku z ulepszeniem bez plonu i produkcji (np. hexState.ulepszenia=['fort']). Kod dziś poprawny. Dobry kandydat do przyszłego tematu testowego.
2. Druga przeżywająca mutacja dotyczy tylko mapy żądań w sessionEvents (bez widocznego skutku w testach).
3. Legacy 'pastwisko': front nie normalizuje surowych warstw (web normalizuje do 'bydlo'), mógłby dać dwa wpisy. Z lektury kodu; nie znaleziono w porcie zapisu tego klucza.
4. Drobna nieścisłość w raporcie Operatora (odstępstwo 3): wiersz "Hodowla / złoże aktywne" w pinie jest martwy (implicitKeys = improvementKeysForHex minus ten sam zbiór = zawsze pusty), więc jego brak nie jest odstępstwem.
5. "Surowce z terenu" tylko dla centrum miasta: potwierdzone ograniczenie (RENDER_FRAME_GAPS: overlays.workerFields = [], brak wejść obrabianych pól w stanie).
6. Testy .mjs tematu i run-tile-yield.mjs nie są w CI (stan zastany; frontend-v2.yml: test:i18n, typecheck, harness:mapa-duza). Komunikaty harnessu po polsku. Starsze etykiety panelu na sztywno po polsku (panel dwujęzyczny przy języku nie-PL).

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
