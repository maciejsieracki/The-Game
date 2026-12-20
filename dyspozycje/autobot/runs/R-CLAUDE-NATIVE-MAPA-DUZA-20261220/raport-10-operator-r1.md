STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-NATIVE-MAPA-DUZA-20261220
GOAL: jedna próba natywna Tauri (Linux/WebKitGTK/Xvfb) z mapą Standardowy 168×120 przez harness w repo; pomiary
ZMIANY/COMMIT: allowlista: src-tauri/frontend-v2/tools/native-harness/run-newgame.mjs (pomiar: czasy, liczba <path>, błędy konsoli; kryterium PASS akceptuje kafle scalone w <path>) + runs/R-CLAUDE-NATIVE-MAPA-DUZA-20261220/** (run.log, svg.json, page.txt, console-errors.json, ipc.json uciety, screen.png, logi). Commit: patrz odpowiedź strukturalna. Bez zmian kodu gry/Rust.
TESTY:
- PRZED (dowód wcześniejszej próby 078e6c5f, przed MAPGEN-A): mapa 8×5, 40 <polygon>, 1× create_session.
- PO (31e19e7a9, build: vite build + cargo build --locked --features tauri/custom-protocol, 2 m 28 s): WERDYKT PASS, rc=0.
  - create_session: dokładnie 1× (200, bez error), sessionGeneration=1 w odpowiedzi, argumencie i render_session.
  - wymiary mapy w odpowiedzi: 168×120 (20160 kafli); ramka tury 1.
  - czas klik "Utwórz sesję w Rust" -> pierwsza klatka z mapą: 876 ms (próbkowanie 50 ms, czyli ±50 ms); klik->start create_session 5 ms; create_session->start render_session 366 ms; odpowiedź render_session 4 944 357 B.
  - SVG mapy: 3 <path> (jeden na teren), 0 <polygon>, aria "Mapa 168 × 120, sessionGeneration 1", 830×380 px.
  - błędy konsoli/okna: 0 (console.error, error, unhandledrejection zbierane od startu).
  - zrzut: screen.png pokazuje mapę 168×120 (4 wyspy + kontynent, teren morze/równiny/wzgórza); w tej próbie zrzut był aktualny.
  - Jedna próba, bez powtórek (infrastruktura nie padła). Pojedynczy pomiar czasu, bez średniej (NIE_ZMIERZONO rozrzut).
  - node --check run-newgame.mjs, bash -n run.sh: OK. Frontendowych testów jednostkowych nie uruchamiano (zmiana tylko w narzędziu).
BLOKADY: brak. Uwaga: panel ustawień nadal pokazuje wszystkie ustawienia jako NOT_IMPLEMENTED (zrzut) — znane, poza zakresem.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
