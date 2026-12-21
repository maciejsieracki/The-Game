STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-KAMERA-B-20261221
GOAL: okno map3d reaguje na mysz/klawiaturę jak web: zdarzenia okna -> CameraInput -> CameraController::apply -> view_proj klatki.
ZMIANY/COMMIT: 5ced883f8623a9a6de85a97873f9c15a09ee2d96 (gałąź claude-wip/r3d-kamera-b), tylko src-tauri/src/gpu3d/**:
- camera.rs (nowy): WindowInput (serde, px fizyczne, deltaY jak DOM), normalize_key (KeyW->w), to_camera_inputs (czysta, px/scale -> CSS px; blur zwalnia klawisze pan), CameraRig (for_world_map przy nowej mapie, ten sam rozmiar = widok zachowany przy odświeżeniu stanu; apply/tick zwracają "kamera ruszyła"; pick_camera/view_proj). Gate = NoGate (brak nakładek HTML; edge-pan wyłączony jak web poza trybem jednostki, main.ts:2219 @07d2fbd72).
- pacing.rs: LoopCmd::Input(WindowInput) (LoopCmd już nie Copy/Eq), camera_changed() -> jeden Redraw na paczkę zmian, frame_ready czyści.
- runtime.rs: route_cmd/tick_camera (czyste), rig w wątku renderu, tick z realnym dt co iterację, set_map po reload, render z kamerą riga (fallback world_camera).
- scene.rs: render/render_texture przyjmują &PickCamera; test GPU: kamera startowa riga == world_camera (te same bajty), po zoom+pan klatka różna.
- mod.rs: ScaleFactor na starcie i ScaleFactorChanged, Focused -> Input, listen_any("gpu3d://input") z JSON WindowInput.
Renderer (rust-port/**) nietknięty; Cargo.toml/lock bez zmian.
TESTY:
PRZED: cargo test (bez cechy) 18 passed/0 failed; --features gpu3d 37 passed/0 failed.
PO: bez cechy 18/0; gpu3d 48/0 (11 nowych: 9 camera, 1 pacing, 1 runtime; test sceny GPU rozszerzony, wykonany na adapterze — bez SKIPPED).
clippy --all-targets -D warnings -A clippy::incompatible_msrv: z cechą i bez — czysto. cargo fmt --check OK. git diff --check OK. Natywne okno NIE uruchamiane.
BLOKADY / UWAGI:
1. Tauri nie ma zdarzeń okna dla myszy/klawiatury (należą do webview). Mapowanie i pętla są gotowe, wejście dociera przez zdarzenie aplikacji `gpu3d://input`; nadawca JS (listenery DOM w webview map3d/main) i capability dla okna map3d (capabilities/default.json ma tylko "main") są poza allowlistą — temat następczy (np. R3D-KAMERA-C / R3D-FRONT-PRZELACZNIK).
2. Jednoczesne pierwsze uruchomienie clippy zgłosiło przejściowy błąd przy współdzielonym CARGO_TARGET_DIR (prawdopodobnie równoległy build); powtórzone 3x po touch — czysto.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (OPUS LOW wg dispatchu).
DEPLOY/PUSH: NIE WYKONANO
