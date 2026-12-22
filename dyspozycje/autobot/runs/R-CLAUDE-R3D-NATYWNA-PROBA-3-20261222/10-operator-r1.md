STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-NATYWNA-PROBA-3-20261222
GOAL: po naprawie SURFACE-UKRYTE-OKNO-B (7222a8cfa) natywnie sprawdzić 4 punkty prób #1/#2 + zrzut okna 3D z mapą sesji
ZMIANY/COMMIT: (1) src-tauri/src/gpu3d/mod.rs attempt_surface: ślad faz Ready/Pending na stderr tylko przy CIV_GPU3D_TRACE (log::info nie ma backendu w aplikacji, więc fazy były niewidoczne); (2) run-gpu3d-proba.sh: export CIV_GPU3D_TRACE=1; (3) runs/<ID>/proba: log.txt, wynik.json, app-stderr.txt, xvfb.txt, 8 PNG. Baza 01ca70a52 (zawiera 7222a8cfa - merge-base --is-ancestor OK). Bez zmian kodu gry.
TESTY:
- PRZED: stan z próby #2: create_surface(map3d) Unavailable, 3D niedostępne (stderr md5 bca6902f...). Build tej rundy: frontend-v2 `npm run build` OK (dist/map3d); `cargo build --release --locked --features gpu3d,tauri/custom-protocol` OK (Finished 17m58s). CARGO_TARGET_DIR=<wt>/.target usunięty po próbie, symlink node_modules usunięty.
- JEDYNY przebieg natywny: 2026-12-22 07:06:20Z, Xvfb :97 + tauri-driver/WebKitWebDriver, rc=0 (bez powtórek).
- app-stderr.txt (md5 fdd6833e3c1ac16b9cc162237cceccf8):
    gpu3d: trace: surface of map3d created (Ready)
    gpu3d: adapter: name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan device_type=Cpu
    gpu3d: surface: 1280x800 format=Bgra8UnormSrgb present_mode=Fifo alpha_mode=Auto path=Readback
- Punkt 1: PASS (z uwagą). Powierzchnia od razu Ready (0 linii Pending, 0 Failed). get_map_view PRZED={available:true,view:"3d"}; klik->2D: mapped=false, przycisk 2d; klik->3D: mapped=true, przycisk 3d; WM_DELETE: mapped=false, przycisk 2d, zdarzenia map-view://changed=["2d"], stored="2d"; ponowne 3D OK. focused=false przy każdym show - Xvfb bez menedżera okien (set_focus nie ma kto obsłużyć): focus NIE_ZMIERZONO; przez to automatyczne p1.pass=false w wynik.json. Ścieżka Failed->2D NIE_ZMIERZONO (nie wystąpiła).
- Punkt 2: FAIL (niejednoznaczny). Licznik opakowanego window.__TAURI__.core.invoke w webview map3d: gpu3d_input ok=0 err=[] po XTest drag i kółku -5, mimo że piksele okna 3D zmieniły się (drag 47380 px, kółko 66578 px; 02/03/04-map3d.png różne). Albo zdarzenia XTest nie dochodzą do DOM przezroczystego webview (nie wysłano gpu3d_input; zmiana obrazu z innego źródła, np. autopilota/animacji), albo podmiana invoke nie przechwyciła wywołań input.js (input.js:52-57 czyta root.__TAURI__.core.invoke przy każdym wywołaniu, więc podmiana powinna działać - mniej prawdopodobne). Rozstrzygnięcie wymaga kolejnego biegu z licznikiem po stronie Rust (np. ślad accept_input za CIV_GPU3D_TRACE).
- Punkt 3: PASS - path=Readback (llvmpipe/Vulkan, Bgra8UnormSrgb, Fifo).
- Punkt 4: PASS - z map3d keyDown/keyUp={ok:null}; plugin:event|listen z map3d = "not allowed by ACL" (pusta capability); z main = "gpu3d: input from window \"main\" rejected".
- Zrzut mapy sesji: proba/04-map3d.png (md5 44d56806a311fc534f8457626799fe12), 02-map3d.png, 03-map3d.png. OBSERWACJA: widać ramkę mapy, morze i kępy drzew/dekoru na lądzie, ale ląd nie ma własnej powierzchni terenu (kafle lądu w kolorze morza) - prawdopodobny brak/niewidoczność siatki terenu w oknie natywnym (do rozpoznania, nie zmierzono przyczyny).
BLOKADY: limit 1 przebiegu natywnego wykorzystany; p2 i focus nierozstrzygnięte pod Xvfb.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator. Proponowane tematy: (a) R3D-WEJSCIE-DIAG: ślad accept_input za CIV_GPU3D_TRACE + próba natywna (ABC) dla p2; (b) R3D-TEREN-NATYWNY: rozpoznanie braku powierzchni lądu w 04-map3d.png (Opus); (c) harness: focus mierzyć tylko z WM (np. uruchomić lekki WM pod Xvfb).
DEPLOY/PUSH: NIE WYKONANO
