STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-CIV3-MAPA-R4-A-20261220
GOAL: po „Nowa gra” mapa z render_session (ta sama sessionGeneration) widoczna jako SVG, 1× CreateSession; frontendDist → frontend-v2/dist.
ZMIANY/COMMIT: oceniono 51077083a → 57d5c1227 → 4b94464c6 (claude-wip/mapa-r4-a). Evaluator nic nie zmieniał; worktree eval-m-wt usunięty.
TESTY: tsc 0; node --test 37/37 pass; vite build rc=0; npm run check = tylko repin-ui3 niezgodnych=2 (rc=1 jak baza); cargo build --locked (bez TAURI_CONFIG) rc=0; Chromium: ok polygon=40, rivers polygon=40+polyline=1, broken brak SVG + komunikat, stale brak mapy; createSession×1, render_session×1 w każdym wariancie.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona niepotrzebna (brak FAIL) → Final Control; opcjonalnie uwagi 2b/3b.
DEPLOY/PUSH: NIE WYKONANO

Ustalenia
1. OK — 57d5c1227 = patch. SHA-256 patcha d91c5d67…787e zgodny; `git diff 51077083a 57d5c1227` ma identyczny zbiór linii +/- jak patch (main.ts +35/−2, visibleMap.ts 116, visibleMap.test.mjs 44). 4b94464c6 dotyka tylko: main.ts, visibleMap.ts, visibleMap.test.mjs, src-tauri/tauri.conf.json — wszystko z allowlisty (brak gra/, rust-port/, src/, Cargo.*).
2. OK (+ uwagi) — Kod:
 a) Bramka: `attempt !== latestStartAttempt` return + `shouldPresentRenderResult(attempt, latest, sessionGeneration, rendered)` przed rysowaniem; między bramką a projectVisibleMap/rysowaniem/app.replaceChildren brak `await` (synchronicznie) → OK. Generacja z create_session = żądana w render_session = sprawdzana. Stale (999≠1) w Chromium: brak mapy, 0 polygon.
 b) UWAGA (drobna): po wejściu w gałąź „Nie można narysować mapy” `app.replaceChildren(result)` omija sekcję `unsupportedFeatures` — akceptowalne (to ścieżka błędu).
 c) Brak innerHTML z danymi Rust: tylko createElementNS+setAttribute (points/fill z liczb i stałej palety; data-terrain przez setAttribute), tekst przez textContent. `usesInnerHtmlMarkers:false`.
 d) projectVisibleMap waliduje: width/height safe int>0, hexes.length==w*h, tablice rivers/riverRenderPaths równej długości, coord całkowite w zakresie, brak duplikatów; hex null → throw (hex?.coord). Błędy w trasach rzek (null coord) → TypeError, ale łapany przez try w main.ts → komunikat. terrainFill: hasOwnProperty, '__proto__'/'constructor' → #8b9694 (test dodany, zielony); terrain: String().
 e) Komunikat „Nie można narysować mapy: …” wyświetlany (potwierdzone Chromium broken: sesja utworzona, brak SVG, brak mylącego „CreateSession nie potwierdził”).
 f) 1× CreateSession: patch nie dodaje żadnego IPC (jedyne wywołania: create_session i render_session jak dotąd); w Chromium createSessionCount=1, renderCalls=[{sessionGeneration:1}].
 UWAGA (znana, nieblokująca): rysowanie SVG w main.ts bez testu jednostkowego (gate testowany wycinkiem źródła; pokrycie rysowania tylko skryptem Chromium w scratchpadzie).
3. OK z UWAGĄ — frontendDist = "frontend-v2/dist" (jedyna zmiana w tauri.conf.json). Brak `beforeBuildCommand`/`devUrl` w konfiguracji. Grep po repo (poza dyspozycje/, gra/): żaden skrypt, CI (.github), build.rs, src-tauri/src, README ani test nie zakłada `src-tauri/frontend` jako natywnego frontendu. Katalog `src-tauri/frontend/` (index.html, main.js) nadal istnieje w gicie, ale nic go nie używa poza historycznymi dokumentami w dyspozycje/ (D-UI-8 „zostaje jako smoke”, P5-1, Q1 evidence). UWAGA: `frontend-v2/dist/` jest w .gitignore (`dist/`) i `cargo build` wymaga istniejącego dist (Operator: dowód negatywny) → przed natywnym buildem/CI trzeba `npx vite build`; tauri.conf.json nie ma `beforeBuildCommand`, więc to krok ręczny — do odnotowania w części B. Cargo build na czystym worktree przeszedł, bo dist zbudowano wcześniej (vite build).
4. OK — pomiary własne (worktree 4b94464c6, node_modules symlink): tsc=0; node --test controller/*.test.mjs + main.session-render + visibleMap: 37 pass/0 fail; vite build rc=0; npm run check: jedyne niezgodności verify-repin-ui3 niezgodnych=2 (baza); cargo build --locked bez TAURI_CONFIG, CARGO_TARGET_DIR=civ3-target, CARGO_INCREMENTAL=0: rc=0. Skrypt Operatora (run.mjs, ścieżka dist podmieniona; wyniki w /tmp/claude-0/s/652261097068/scratchpad/eval-out/): ok → polygon=40, polyline=0, h1 „Sesja utworzona przez Rust”, createSession=1; rivers → 40+1; broken → 0 SVG + „Nie można narysować mapy”; stale → „CreateSession nie potwierdził…innej lub nieoznaczonej generacji”, 0 polygon; logs puste. mapa-ok.png obejrzany: 8×5 heksów (morze/równina/wzgórza), poprawny układ, mapa widoczna.
Zastrzeżenie: weryfikacja = Chromium z podstawionym IPC (odpowiedzi z nagranego ipc.json), nie natywny webview.
