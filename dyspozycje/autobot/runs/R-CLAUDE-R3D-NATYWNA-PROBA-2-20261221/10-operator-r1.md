STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-NATYWNA-PROBA-2-20261221
GOAL: po naprawie df06fe283 natywnie sprawdzić 4 punkty próby #1 (okno map3d/przełącznik, wejście przez przezroczysty webview, GpuCopy/Readback, gpu3d_input z pustą capability)
ZMIANY/COMMIT: bez zmian kodu gry i harnessu. Dowody w runs/<ID>/proba/: log.txt, wynik.json, app-stderr.txt, xvfb.txt, 00-przed.png, 01-po-3d.png. Baza c8ed224c0 (zawiera df06fe283 - sprawdzone merge-base --is-ancestor).
TESTY:
- PRZED: frontend-v2 `npm run build` OK (dist/map3d obecne); `cargo build --release --locked --features gpu3d,tauri/custom-protocol` OK (pierwsze wywołanie przerwane limitem czasu narzędzia przy civ-client, wznowione: Finished 3m46s). CARGO_TARGET_DIR=<wt>/.target usunięty po próbie.
- JEDYNY przebieg natywny (Xvfb :97, tauri-driver+WebKitWebDriver, 2026-12-21 23:09:48Z, run-gpu3d-proba.sh). stderr aplikacji (app-stderr.txt md5 bca6902f40ebf318469c06f552e07d2d - identyczny bajtowo z próbą #1):
    libEGL warning: DRI3 error: Could not get DRI3 device
    gpu3d: disabled: create_surface(map3d): the underlying handle is not available
- create_session z contractVersion: OK (poprawka harnessu działa).
- get_map_view = {available:false, view:"2d", stored:null}; przycisk disabled "3D view" po każdym kliku; okno X11 map3d istnieje (1280x800) ale mapped=false; po WM_DELETE okno znika, brak zdarzeń map-view://changed. 00-przed.png = 01-po-3d.png md5 a6d0119372ae3170fb4ff1e1e2a73f19. Skrypt przerwany przy przełączeniu na uchwyt map3d ("no such window") po zamknięciu okna.
- Punkt 1: FAIL (3D niedostępne, przełącznik zablokowany).
- Punkt 2: NIE_ZMIERZONO (pętla 3D nie wystartowała).
- Punkt 3: NIE_ZMIERZONO (brak linii "surface: ... path=").
- Punkt 4: NIE_ZMIERZONO (krok nieosiągnięty).
- Przyczyna (analiza kodu, bez dodatkowego uruchomienia): naprawa df06fe283 woła window.show() przed create_surface (src-tauri/src/gpu3d/mod.rs:342-348), ale w tao 0.35.3 show() tylko wysyła WindowRequest::Visible kanałem do pętli zdarzeń (tao src/platform_impl/linux/window.rs:561). try_setup wykonuje się synchronicznie w setup() na wątku pętli, więc żądanie nie jest jeszcze obsłużone, GdkWindow nie istnieje i raw_window_handle_rwh_06 zwraca HandleError::Unavailable (tamże :931-951, gałąź `self.window.window()` == None). Naprawa nie może zadziałać w tym miejscu; okno zostaje potem zrealizowane (stąd okno X11 w stanie) i ukryte w ścieżce błędu (mod.rs:349-350). Test needs_realize_before_surface sprawdza tylko predykat, nie realizację.
BLOKADY: wada kodu poza allowlistą (zmiana zachowania); limit 1 przebiegu natywnego wykorzystany.
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator - temat naprawczy R3D (Opus): tworzyć powierzchnię dopiero po realizacji okna, np. (a) odroczone try_setup przez app.run_on_main_thread / po zdarzeniu WindowEvent (pierwszy Resized/Focused) okna map3d, albo (b) na Linuksie jawnie zrealizować GtkWindow (gtk_window().realize() przez WebviewWindow::gtk_window() na wątku głównym) przed create_surface, albo (c) leniwe tworzenie powierzchni przy pierwszym apply_view(3D); test integracyjny niezależny od predykatu. Potem nowe ABC o próbę #3 tym samym harnessem (harness poprawny: create_session OK).
DEPLOY/PUSH: NIE WYKONANO
