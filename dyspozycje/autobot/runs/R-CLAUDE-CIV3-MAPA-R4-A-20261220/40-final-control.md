STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-CIV3-MAPA-R4-A-20261220
GOAL: po „Nowa gra” mapa z render_session (ta sama sessionGeneration) widoczna jako SVG, 1× CreateSession; frontendDist → frontend-v2/dist.
ZMIANY/COMMIT: 4b94464c6 (baza 51077083a → 57d5c1227 patch → 4b94464c6 poprawki). Pliki: main.ts, rendering/visibleMap.ts, visibleMap.test.mjs, tauri.conf.json — tylko allowlista.
TESTY: tsc 0; node --test 37/37; vite build rc 0; npm run check tylko repin-ui3 niezgodnych=2 (jak baza); cargo build --locked bez TAURI_CONFIG rc 0; Chromium ok: createSession×1, render_session{gen 1}, polygon=40, polyline=0; stale: brak mapy, polygon=0.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (bez Obrony) → część B (natywna próba, wymaga zgody właściciela)
DEPLOY/PUSH: NIE WYKONANO

## Weryfikacja
1. 51077083a jest przodkiem 4b94464c6 (OK). 57d5c1227 vs patch: wszystkie 195 linii +/- identyczne (posortowane porównanie). diff --stat: 4 pliki, +214/−3, wyłącznie allowlista.
2. Kod: bramka shouldPresentRenderResult(attempt, latest, gen, rendered) jest PRZED projectVisibleMap/rysowaniem; po bramce brak await (jedyny await — create_session i render_session — przed nią). Brak innerHTML/insertAdjacentHTML/outerHTML w main.ts i visibleMap.ts; SVG przez createElementNS+setAttribute, tekst przez textContent. Brak nowych invoke/IPC (git diff: brak dodanych invoke/await). Poprawka Operatora: try/catch projekcji → osobny komunikat; terrainFill z hasOwnProperty (+1 test).
3. tauri.conf.json: frontendDist "frontend-v2/dist" (zbudowany vite). Grep poza dyspozycje/ i gra/ nie znalazł niczego zakładającego `src-tauri/frontend` ani `frontend/`.
4. Świeży worktree: wyniki jak wyżej. Skrypt Operatora (kopia z innym DIST/OUT: scratchpad/mapa-a/fc/run-fc.mjs, wyniki mapa-ok/stale.{json,png} w scratchpad/mapa-a/fc/): ok → polygon=40, aria „Mapa 8 × 5, sessionGeneration 1”; stale → „CreateSession nie potwierdził wyniku… innej lub nieoznaczonej generacji”, brak SVG.
5. Worktree usunięty.

## Uwagi otwarte
- Weryfikacja = Chromium z podstawionym IPC, nie natywny webview (część B).
- Kod rysowania SVG w main.ts bez testu jednostkowego (pokrycie tylko skryptem w scratchpadzie); bramka testowana wycinkiem źródła.
- Podgląd uproszczony: rzekaKrawedzie nieużywane; duże mapy niezweryfikowane (skalowanie width:100%/max-height:55vh).
- Przy braku mapy po udanym CreateSession komunikat „Nie można narysować mapy” nie ma pokrycia testem poza Chromium (wariant broken Operatora; nie powtarzany przez FC).
- Podbicie ab_glyph z R4 świadomie nieprzeniesione (decyzja orkiestratora).
