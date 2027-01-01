STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PPM-MAPA-20270101
GOAL: Odpowiedzieć na zarzuty Evaluatora rundy 4 i naprawić te, które są trafne (test prawego przycisku w input.js, opis trybu budowy w tabeli, zdublowana asercja PL).
ZMIANY/COMMIT: 6d3c6a612f5b11785a52c91829d5682336b4821d (gałąź claude-wip/d2-ppm, baza 5ae2f6e3ac). Allowlista: src-tauri/frontend-v2/src/map3d/map3dInput.test.mjs, src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PPM-MAPA-20270101/tabela.md. Pliki gra/ nietknięte. Kod Rust nietknięty. Pliki runs nieśledzone (14-23) nie są dodawane do commita.
TESTY:
- node --test src/map3d/map3dInput.test.mjs: 12/12 PASS (w tym nowy test "the right button release sends the fixture payloads").
- node --test src/i18n/perf-report-pl-en.test.mjs: 4/4 PASS.
- git diff --check: czysto.
- Cargo nie uruchamiany: zmiana nie dotyka Rust.
ODPOWIEDZI:
1. PRZYJMUJĘ — Brak testu dla przycisku 2 w map3dInput.test.mjs dodany (linie 184-196, test "the right button release sends the fixture payloads"). Korekta oczekiwania z zarzutu: mouseup przycisku 2 z buttons 0 NIE wysyła nic. Dowód: public/map3d/input.js:142-145 (case 'mouseup'/'mousedown' w toWindowInput) oraz otherButtonsHeld (otherButtonsHeld: `(e.buttons & ~2) !== 0` jest fałszem przy buttons 0, więc toWindowInput zwraca null, a send(null) nie wywołuje invoke). Fixture src/gpu3d/testdata/mouse-buttons.json, krok "map: +R -R -R": dom [pointerup 2 0, mouseup 2 0] -> sent tylko [mouseRelease button 2]. Test sprawdza: pointerup button 2 -> [mouseRelease button 2, x 610, y 410]; mouseup button 2 z buttons 1 (lewy trzymany) -> [buttonUp button 2, x 640, y 400]. Wynik: 12/12 PASS.
2. PRZYJMUJĘ — tabela.md, wiersz "PPM w trybie budowy" (linia 8) doprecyzowany: stan istnieje (controller/bridgeTypes.ts:58 buildModeOpen; controller/mapUiState.ts:8-11 MapBuildMode off/open/city, pole buildMode, start off w :50; czytany przez gpu3d/build_ghost.rs), nigdy nie wychodzi poza off (mapUiState.ts:27 "There is no build panel yet, so main never calls setBuildMode"; setBuildMode poza testami nie jest wywoływany, grep po frontend-v2/src). Status BRAK bez zmian, odwołanie do D2-9.
3. PRZYJMUJĘ — Usunięto zdublowaną linię 74 perf-report-pl-en.test.mjs (`assert.ok(text.includes(new Date().toLocaleDateString('pl-PL')))`); zostaje asercja z prefiksem "Data: " (linia 73). Test 4/4 PASS.
4. ODRZUCAM — Zarzut zakłada, że zwolnienie prawego przycisku wysyła dwa zdarzenia trafiające do MapMouse::Dismiss. Dowód z wytworu: public/map3d/input.js:142-145 (mouseup -> toWindowInput) wysyła tylko przy trzymanych innych przyciskach; przy pojedynczym zwolnieniu buttons=0 mouseup nie wysyła nic. Fixture mouse-buttons.json: "map: +R -R -R" -> tylko mouseRelease (pointerup); "map: +L+R -R-L -R" -> tylko buttonUp (mouseup, bez pointerup, bo przeglądarka daje pointermove przy zwolnieniu nie-ostatniego przycisku). W żadnym kroku fixture jeden gest nie daje dwóch zdarzeń Dismiss. Nie zmieniono kodu ani tabeli dla tego punktu.
NOTATKA: obie ścieżki (pointerup i mouseup) są potrzebne, bo pointerup niesie zwolnienie lewego klika (mouseRelease button 0), a mouseup zwolnienie przy trzymanym innym przycisku (buttonUp); to, że każde zwolnienie daje dokładnie jedno zdarzenie, jest pilnowane fixture'em.
BLOKADY: brak. Nie uruchamiano natywnej aplikacji Tauri. Worktree tematu nie usunięte. Nie pushowano, nie mergowano, nie tworzono PR.
RUNDY: 4/10 (obrona rundy 4)
NASTĘPNY KROK: Evaluator rundy 5 (ponowna weryfikacja commita 6d3c6a612f), następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO
