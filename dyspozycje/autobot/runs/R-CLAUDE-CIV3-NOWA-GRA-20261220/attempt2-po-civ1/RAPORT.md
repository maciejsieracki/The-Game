STATUS: PASS (druga, jedna próba natywna — zgoda właściciela z formularza 2026-12-20, odp. A)
DOMAIN: GAME
TEMAT: R-CLAUDE-CIV3-NOWA-GRA-20261220 · próba 2 po CIV1 A+B
GOAL: „Nowa gra” w natywnym Tauri = dokładnie jedno Rust CreateSession; ta sama instancja w odpowiedzi, mapie i pierwszej ramce.
KOD: a6ba0e0ac (kandydat 078e6c5f + epochId/lock + CIV1-A + CIV1-B, wszystkie po FC PASS-WITH-NOTES).
BUILD: `vite build` rc=0; `cargo build --locked` (dev, TAURI_CONFIG frontendDist=frontend-v2/dist) rc=0, 0 ostrzeżeń.
ŚRODOWISKO: jak próba 1 (Xvfb :99 1280×800, tauri-driver 2.2.0, WebKitWebDriver, WebKitGTK 4.1 2.52.6).
HARNESS: run-newgame3.mjs — klik WYŁĄCZNIE po widocznym textContent (próba 1 dopuszczała className, bo przycisk startu nie miał tekstu); wynik czekany po treści strony (naprawa błędu czasu h1 z próby 1).
WYNIK (ipc.json, sprawdzony też osobnym skryptem):
- 11 wywołań IPC: 9× get_new_game_catalog, 1× create_session (200, sessionId rzymianie-354913), 1× render_session (200).
- sessionGeneration = 1 w odpowiedzi CreateSession, w argumencie render_session i w snapshot render_session (mapa 8×5, ramka tury 1).
- Przycisk „Utwórz sesję w Rust” znaleziony po widocznym tekście → naprawa CIV1-A działa natywnie.
- page.txt: „Sesja utworzona przez Rust … RenderClient odebrał mapę 8 × 5 i pierwszą ramkę tury 1 dla sessionGeneration 1”. Auto-werdykt harnessu: PASS.
NIE_ZMIERZONO / ograniczenia: Windows/WebView2; scena 3D (prezentacja DTO); parytet z web (mapa 8×5, 15 ustawień NOT_IMPLEMENTED); screen.png pod Xvfb bez akceleracji — nie jest dowodem.
