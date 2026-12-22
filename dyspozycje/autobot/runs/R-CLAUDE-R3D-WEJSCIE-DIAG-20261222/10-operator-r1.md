STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-WEJSCIE-DIAG-20261222
GOAL: wyjaśnić P2 próby natywnej #3 (gpu3d_input 0 wywołań mimo zmiany obrazu) i zapewnić jedną, testowaną i liczoną ścieżkę wejścia DOM -> gpu3d_input -> CameraInput.

PRZYCZYNA (statycznie + odtworzenie):
- Ścieżka wejścia aplikacji jest jedna i działa: public/map3d/input.js:52-57 (przed zmianą) -> __TAURI__.core.invoke('gpu3d_input',{input}) -> src-tauri/src/lib.rs:402 gpu3d_input -> gpu3d/mod.rs accept_input/parse_input (filtr nadawcy map3d) -> LoopCmd::Input -> runtime.rs:266 route_cmd -> CameraRig::apply (camera.rs:185) -> CameraInput. Capability map3d (permissions: []) NIE blokuje komend aplikacji (brak app manifestu w build.rs); próba #3 p4 to potwierdziła: invoke z map3d = {"ok":null}, z main = odrzucenie nadawcy. Protokół gpu3d://input nie jest już używany (tylko nazwa w komunikacie błędu).
- Licznik 0 to błąd POMIARU w harnessie: frontend-v2/tools/native-harness/run-gpu3d-proba.mjs:68 podmieniał `window.__TAURI__.core.invoke = wrapper`, a w tauri 2.11.5 (scripts/bundle.global.js) `core` to `Object.freeze({__proto__:null,...,invoke:h,...})`. Przypisanie w skrypcie WebDriver (tryb nie-strict) jest cicho ignorowane, więc input.js wołał oryginalne invoke, a licznik nie widział nic. Zmiana obrazu: 02-przed-wejsciem.png md5 = 01-po-3d.png (a669d463...), zmiana dopiero po drag/kółku -> obraz zmieniło wejście, nie animacja.
- Pomiar PRZED (dyspozycje/autobot/runs/<ID>/przed-frozen.cjs, node): {"realCalls":5,"harnessOk":0,"wrapped":"nie"} — odtwarza dokładnie ok=0 err=[] przy 5 realnych wywołaniach.

ZMIANY/COMMIT: (SHA w strukturze)
- src-tauri/frontend-v2/public/map3d/input.js: licznik wysyłek `civMap3dInput.stats()` {sent, ok, err, lastError}; .then liczy ok/err (dotąd .catch połykał błędy). Uwaga allowlisty: nadawca leży w public/map3d (nie src/), dispatch dopuszcza "tylko nadawca wejścia 3D" — zmiana świadoma, jedyny nadawca.
- src-tauri/src/gpu3d/runtime.rs: LoopStats.inputs_accepted / inputs_rejected.
- src-tauri/src/gpu3d/mod.rs: accept_input liczy każde wywołanie (przyjęte/odrzucone) w LoopStats; przy CIV_GPU3D_TRACE linia stderr "gpu3d: trace: input #n from \"map3d\" accepted: <WindowInput>" (pierwsze 20, potem co 100.); testy page_payloads_reach_camera_input (fixture -> parse_input("map3d") -> CameraRig rusza kamerę; z "main" odrzucone) i input_calls_are_counted_and_traced.
- src-tauri/frontend-v2/src/map3d/map3dInput.test.mjs (node --test, 3 testy): zdarzenia DOM -> listenery input.js -> invoke('gpu3d_input') na ZAMROŻONYM core; payloady == src-tauri/src/gpu3d/testdata/map3d-input.json (ten sam fixture czyta test Rust) => łańcuch DOM -> CameraInput domknięty; licznik stats; test dowodzący, że podmiana zamrożonego invoke jest ignorowana.
- dyspozycje/autobot/runs/<ID>/przed-frozen.cjs (pomiar PRZED).

TESTY (PO):
- cargo test --features gpu3d --lib (src-tauri): 69 passed, 0 failed (w tym 2 nowe).
- cargo test rust-port/renderer: 791 passed, 0 failed (bez zmian w rendererze).
- cargo clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv: 0 ostrzeżeń.
- cargo fmt --check: czysto. git diff --check: czysto.
- frontend-v2: tsc --noEmit OK; node --test src/map3d/map3dInput.test.mjs 3/3.
- Natywnej aplikacji NIE uruchamiano. CARGO_TARGET_DIR (.target w worktree) usunięty.

BLOKADY: brak. Harness run-gpu3d-proba.mjs:68 (poza allowlistą) nadal ma wadliwy licznik — do poprawy przed próbą #4.

PLAN POMIARU PRÓBY #4 (wymaga zgody właściciela, nie uruchamiano):
1. Start z CIV_GPU3D_TRACE=1; w app-stderr.txt policzyć linie "gpu3d: trace: input #" (accepted/rejected).
2. W harnessie zastąpić wrapper z :68 odczytem `window.civMap3dInput.stats()` w webview map3d przed i po drag/kółku (oczekiwane: sent>0, ok==sent, err==0).
3. Kontrola: zrzut przed wejściem i 2 s bez wejścia (md5 równe) vs po drag/kółku (md5 różne) — wyklucza animację.
4. Fokus: kółko/drag bez WM działa, klawiatura wymaga fokusu (R3D-HARNESS-WM).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
