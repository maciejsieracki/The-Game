STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-NATYWNA-PROBA-20261221
GOAL: jedna natywna próba gpu3d pod Xvfb/llvmpipe zamykająca punkty 1-4 NIE_ZMIERZONO
ZMIANY/COMMIT: bez zmian kodu gry. Dodano harness próby src-tauri/frontend-v2/tools/native-harness/{run-gpu3d-proba.sh,run-gpu3d-proba.mjs,gpu3d-x11.py} (python-xlib: stan okien X11, WM_DELETE_WINDOW, XTest przeciągnięcie/kółko) oraz dowody w runs/<ID>/proba/ (log.txt, wynik.json, app-stderr.log, xvfb.log, 00-przed.png, 01-po-3d.png). SHA w worktree tematu (gałąź claude-wip/r3d-natywna).
TESTY:
- PRZED: build `cargo build --release --locked --features gpu3d,tauri/custom-protocol` (src-tauri, base 91f5d68ac) OK 14m16s; frontend-v2 `npm run build` OK (dist/map3d obecne).
- JEDYNY przebieg natywny (Xvfb :97 1600x1000x24, tauri-driver + WebKitWebDriver, 2026-12-21 21:20Z), stderr aplikacji (app-stderr.log = app-stderr.txt w repo, md5 bca6902f40ebf318469c06f552e07d2d):
    libEGL warning: DRI3 error: Could not get DRI3 device
    gpu3d: disabled: create_surface(map3d): the underlying handle is not available
- Skutek: get_map_view = {available:false, view:"2d", stored:null}; przycisk 2D/3D w main nieaktywny (disabled, "3D view"); okno X11 "Civ The Game - 3D map" nie istnieje (webview map3d istnieje w WebDriver, ale bez zrealizowanego okna X). Zrzuty 00-przed.png = 01-po-3d.png (md5 b45bca351224cc3545ea8ee27bd3b64c) - brak zmiany po klikach.
- Punkt 1 (pokaż/ukryj/fokus, zamknięcie -> 2D, map-view://changed): FAIL - okno 3D niedostępne, przełącznik zablokowany.
- Punkt 2 (wejście przez przezroczysty webview): NIE_ZMIERZONO (pętla 3D nie wystartowała; krok nieosiągnięty).
- Punkt 3 (GpuCopy/Readback): NIE_ZMIERZONO - powierzchnia nie powstała, linia "surface: ... path=" nie wystąpiła.
- Punkt 4 (gpu3d_input z capability map3d bez event): NIE_ZMIERZONO (krok nieosiągnięty).
- Przyczyna (analiza kodu, nie dodatkowe uruchomienie): src-tauri/src/gpu3d/mod.rs window_for() tworzy okno map3d z `.visible(false)`, a try_setup() od razu woła instance.create_surface(window) (mod.rs ~l.330). Na Linux/GTK niewidoczne okno nie jest zrealizowane (brak XID), więc raw-window-handle zwraca HandleError::Unavailable -> "the underlying handle is not available"; gpu3d wyłącza się (setup() loguje i gra działa w 2D). Autopilot z recepty OKNO-A by tego nie wykrył inaczej: też buduje okno ukryte. Spike R2 działał, bo powierzchnia była na widocznym oknie.
- Uwaga harnessu: moja próba create_session przez invoke odrzucona (brak contractVersion w kopercie) - bez wpływu na werdykt (3D wyłączone przed tym krokiem); do poprawy w harnessie przy kolejnej próbie.
BLOKADY: punkty 1-4 wymagają poprawki kodu (poza allowlistą tego tematu: zmiana zachowania, nie instrumentacja) i nowej zgody na kolejny przebieg natywny (limit 1 wykorzystany; awaria nastąpiła po starcie okna, więc powtórzenie nie przysługiwało).
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator - osobny temat R3D (Opus): w window_for/try_setup utworzyć powierzchnię na zrealizowanym oknie (np. show() -> create_surface -> hide() wg zapisanego widoku, albo opóźnione tworzenie powierzchni przy pierwszym apply_view(3D)), z testem; potem pytanie ABC o drugą próbę natywną harnessem run-gpu3d-proba.sh (poprawić kopertę create_session: contractVersion). CARGO_TARGET_DIR civ3-target jest współdzielony - nie usuwałem (decyzja orkiestratora).
DEPLOY/PUSH: NIE WYKONANO
