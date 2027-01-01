STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17)
GOAL: Od startu sesji w widoku 3D do pierwszej prezentowanej klatki tej sesji gracz widzi planszę ładowania „Tworzenie świata” / „Wczytywanie zapisu” w GŁÓWNYM oknie gry (decyzja właściciela A, runda 3); martwa nakładka w public/map3d/index.html usunięta; sygnał pierwszej klatki z pętli renderu do main; zabezpieczenia przed wiecznym ładowaniem (2D, awaria 3D, limit czasu).
ZMIANY/COMMIT: 9c6e3ee32d46a1457c30e4c869b1de6fada25af7 na gałęzi claude-wip/d2-ladowanie (nad fc1c3a68be). Allowlista zachowana (gpu3d/**, frontend-v2/src/**, frontend-v2/public/map3d/**, locales/** nietknięte, dyspozycje/.../runs/**). Pliki:
- src-tauri/src/gpu3d/runtime.rs: pole on_first_frame to Arc<dyn Fn()+Send+Sync>; after_present(outcome, scene_generation, announced, hook) -> bool odpala haczyk tylko dla PresentOutcome::Presented przy scenie i raz na generację sceny (nowa lub wczytana sesja dostaje własną pierwszą klatkę). notify_first_frame usunięte (jego test zastąpiony testem per generacja). Wywołanie w thread_main z announced_generation.
- src-tauri/src/gpu3d/mod.rs: stała FIRST_FRAME_EVENT = "map3d://first-frame"; notify_first_frame(app) emituje zdarzenie do okna main (zamiast window.eval w oknie map3d; hide_loading_panel usunięte).
- src-tauri/frontend-v2/public/map3d/index.html: usunięte CSS, markup i skrypt martwej nakładki (43 linie). Zostaje tylko tło i input.js.
- src-tauri/frontend-v2/src/controller/mapView.ts: EVENT_MAP3D_FIRST_FRAME.
- src-tauri/frontend-v2/src/main.ts: plansza w main (showMapLoadingOverlay z ui/mapLoadingOverlay.ts, bez zmian w tym module): beginMap3dBoard przy starcie nowej gry (mode create) i przy wczytaniu (mode load); showMap3dBoard wołane przez onChange przełącznika widoku; słuchacz EVENT_MAP3D_FIRST_FRAME zdejmuje planszę; hideMap3dBoard przy widoku 2D; limit MAP3D_BOARD_TIMEOUT_MS = 90 000 ms.
- src-tauri/frontend-v2/src/main.map3dBoard.test.mjs (nowy): 5 testów przez prawdziwy main.ts w jsdom (ta sama uprząż co main.mapView.test.mjs).
- src-tauri/frontend-v2/src/main.mapView.test.mjs: w boot() usunięcie osieroconych plansz z poprzedniego uruchomienia (test-only; asercje bez zmian).
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/tabela.md: sekcja „Stan po rundzie 3” (tabela 12 wierszy, PRZED/PO, statusy).
- 18-operator-r3.md: ten raport, niezacommitowany (artefakt, jak poprzednie rundy).

TESTY (wszystkie wyniki z tego worktree, bez natywnej aplikacji Tauri):
- cargo test --features gpu3d --lib first_frame (RUSTUP_TOOLCHAIN=1.100.1, flock, timeout 900): 4 passed, 0 failed (test-r3.log).
- cargo test --features gpu3d --lib (pełny): 402 passed, 0 failed, 14 ignored (test-lib-r3.log).
- cargo clippy --features gpu3d --lib --tests -- -D warnings: EXIT 0 (clippy-r3.log).
- cargo clippy --lib --tests -- -D warnings (bez cechy): EXIT 0 (clippy-nofeat-r3.log).
- cargo fmt --check (src-tauri, toolchain 1.100.1): EXIT 0; cargo fmt zastosowany tylko w hunkach nowych testów i kodu tematu.
- git diff --check (worktree i commit): EXIT 0.
- node --test src/main.*.test.mjs src/viewRefresh.test.mjs: tests 176, pass 175, fail 0 (node-main.log).
- node --test src/main.map3dBoard.test.mjs: 5/5 pass. MUTACJA: słuchacz EVENT_MAP3D_FIRST_FRAME zamieniony na inny kanał -> 5/5 fail (czerwieni po cofnięciu).
- node --test src/main.mapView.test.mjs: 8/8 pass (baseline w tym samym worktree też 8/8; po dodaniu planszy bez czyszczenia 5 fail, przyczyna: osierocone plansze w DOM między uruchomieniami, nie błąd produkcyjny).
- tsc --noEmit (frontend-v2): EXIT 0.
- npm run check: EXIT 0 (verify-pin-copies: pin=edb8fb56 plików=423 niezgodnych=0; check-no-logic-imports; verify-port-completeness).
- node src/i18n/i18n.test.mjs: EXIT 0.
- npm run harness:i18n: PASS. npm run typecheck:harness: EXIT 0. npm run harness:i18n:mutate: EXIT 0 (mutanty czerwone zgodnie z oczekiwaniem).
- node tools/i18n/check-new-code-en.mjs --base aaf2a4626157f954a0d7cc0e1433c4363a0e5d79 --head HEAD: 0 trafień, 446 linii w 6 plikach, EXIT 0.
- node tools/bramki-przed-push.mjs (flock, timeout 1500): EXIT 0; zielone: git-diff-check, i18n-kod-en, frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy. NIEURUCHOMIONE (skrypt: tylko CI): cargo check na windows-latest (pliki gpu3d/mod.rs i runtime.rs; lokalnie niedostępne), bridge_contract (lib.rs nie zmieniany, więc poza zakresem), testy długie.
- Sprzątanie: katalog .target w worktree usunięty po bramkach; worktree nie usunięto.

KRYTERIA KOŃCA:
1. tabela.md: element ekranu web plik:linia -> port przed/po -> status (ZROBIONE / RÓŻNICA / BRAK W PORCIE / NIE_ZMIERZONO). Zrobione.
2. Test przez prawdziwy main.ts (main.map3dBoard.test.mjs), czerwieniejący po cofnięciu słuchacza: SPEŁNIONE. Pętla renderu w teście Rust: tylko kontrakt tekstowy (first_frame_hook_is_called_from_the_render_loop) i test decyzji after_present na prawdziwym PresentOutcome; pętla GPU nie jest uruchamiana, bo wymaga GPU (dispatch dopuszcza „albo prawdziwy main.ts”).
3. Istniejące testy nie usunięte ani nie osłabione: SPEŁNIONE (testy first_frame zachowane pod tymi samymi nazwami, zmieniona jest tylko sygnatura i zakres asercji na per-generację; dopisek w mapView harness to czyszczenie DOM). Bramki zielone poza pozycjami wymienionymi wyżej jako CI-only.

BLOKADY:
- Widoczność planszy NAD natywnym oknem 3D: NIE_ZMIERZONO (zakaz uruchamiania aplikacji Tauri). Plansza jest w oknie main, a okno map3d jest osobnym oknem; czy gracz widzi obie naraz, zależy od układu okien, którego nie zmierzono.
- Minimalizacja okna 3D: NIE_ZMIERZONO. Ochroną jest limit 90 s w main.ts (wartość przyjęta przez operatora, nie z web; do akceptacji).
- Typ mapy w linii meta: BRAK w sesji (DTO nie niesie etykiety typu). Plansza pokazuje tylko rozmiar, a separator „ · ” zostaje po nim (np. „4×6 · ”). Poprawka wymaga zmiany mapLoadingOverlay.ts, a ten plik jest przypięty w tools/repin-ui3-manifest.json (sha256), więc to osobny repin, nie robiony tutaj.
- Pasek postępu i faza: BRAK źródła postępu w main (0 %, stała faza „Przygotowanie…”). Podłączenie do D2-33 (gałąź claude-d2-gen-ekran, map_gen_progress.rs) — NIE scalano, zostawiono do decyzji integracji.
- Stan błędu „Spróbuj ponownie” (poz. 11): BRAK W PORCIE, poz. 18/86 (osobne tematy).
- Tryb load: kod istnieje (beginMap3dBoard('load')), ale test trybu load nie został napisany.
- Ponowne otwarcie 3D bez nowej sesji nie pokazuje planszy, jeśli pierwsza klatka tej sesji już była. Zgodne z „do pierwszej klatki sesji”, ale to świadome ograniczenie.
- Przełączenie 2D->3D przed pierwszą klatką sesji startowanej w 2D: plansza pokazuje się dopiero przy przełączeniu (testowane).
- Commit: stopka Co-Authored-By dla Haiku 5.5 zgodnie z atrybucją sesji (system), a nie „Co-Authored-By: Claude <noreply@anthropic.com>” z dispatchu; ta sama decyzja co w rundzie 2. Claude-Session bez zmian.

RUNDY: 3/10 (runda 1: FAIL Evaluatora; runda 2: DECISION_REQUIRED; decyzja A właściciela; runda 3: ta operacja)
NASTĘPNY KROK: Evaluator r3 (sprawdzenie tabeli, mutacji słuchacza, kontraktu tekstowego w Rust i decyzji o limicie 90 s). Final Control po Evaluatorze. Przed READY_FOR_DEPLOY: test trybu load oraz zdjęcie widoczności nad oknem 3D (NIE_ZMIERZONO) przez właściciela lub osobny temat zgody na natywną weryfikację.
DEPLOY/PUSH: NIE WYKONANO
