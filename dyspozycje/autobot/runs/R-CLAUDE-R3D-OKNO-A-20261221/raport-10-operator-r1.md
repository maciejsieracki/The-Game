STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-OKNO-A-20261221
GOAL: w src-tauri za cecha `gpu3d` (domyslnie OFF) powierzchnia wgpu na oknie, petla klatek renderujaca scene z biezacego stanu sesji (teren + jednostki + miasta), resize, czyste zamkniecie; opis i wybor architektury warstw; testy bez okna; receptura jednego przebiegu pod Xvfb.

## Pomiar PRZED
- `cargo test --locked` w src-tauri (bez cechy): 18 passed, 0 failed (6,5 s po kompilacji; build zimny 4m21).
- Brak cechy gpu3d, brak zaleznosci civ-renderer/wgpu w src-tauri; Cargo.lock bez wgpu.
- clippy -D warnings w src-tauri: juz PRZED zmiana pada na `clippy::incompatible_msrv` (rust-port/engine/src/bridge.rs:32, `try_update` stabilne od 1.95 vs rust-version 1.77.2) - nie moje, nietkniete.

## Architektura warstw (decyzja i uzasadnienie)
Dowod: spike RR-T1 R2 (Xvfb/Linux/llvmpipe): powierzchnia wgpu na oknie Tauri dziala (10 477 klatek, IPC i pamiec w normie), ALE HTML webview TEGO SAMEGO okna byl niewidoczny nad wgpu (obszary panelu = jednolity kolor, odchylenie 0).
- Wariant A: wgpu pod przezroczystym webview w jednym oknie. Niewykazany na Linux/X11, nieprzebadany na WebView2. Ryzyko: UI znika.
- Wariant B: osobne okno najwyzszego poziomu `map3d` z powierzchnia wgpu; okno `main` (caly HTML i mapa 2D) bez zmian. Zadna warstwa jednego okna nie musi kompozytowac nad druga. Okno `map3d` ma ukryty webview (about:blank, transparent) bo Tauri nie tworzy okna bez webview; wg spike na X11 wgpu wygrywa nad webview, transparent(true) wystarcza na WebView2.
- WYBRANO B (najmniejsze ryzyko wg dowodow). `CIV_GPU3D_TARGET=main` przelacza powierzchnie na okno `main` (wariant A) bez innej zmiany kodu - do przebiegu na Windows.

## Zmiany (allowlista)
- `src-tauri/Cargo.toml`: `[features] gpu3d = ["dep:civ-renderer", "dep:pollster"]`, opcjonalne `civ-renderer` (features gpu) i `pollster 0.4`.
- `src-tauri/Cargo.lock`: nowe wpisy (wgpu 30.0.1 itd. - te same wersje co w rust-port/renderer i spike), +640/-18 linii (doprecyzowanie nazw zaleznosci).
- `src-tauri/src/lib.rs`: `#[cfg(feature="gpu3d")] pub mod gpu3d;`, w `engine_command` powiadomienie petli o zmianie stanu sesji (tylko z cecha), `run()`: bez cechy ta sama sciezka `.run(...)`; z cecha `.setup(gpu3d::setup).build(...).run(...)` ze zamknieciem petli na `RunEvent::Exit`.
- `src-tauri/src/gpu3d/` (nowe, tylko z cecha): `pacing.rs` (czysta logika petli: komendy, plan klatki, coalescing resize, zero-rozmiar, reload/redraw/present, shutdown), `scene.rs` (stan sesji -> `RenderClient` -> `MapScene` -> batche: teren + jednostki + miasta + obrysy; kamera mapy), `present.rs` (blit RGBA8 -> powierzchnia, format sRGB wg powierzchni, obsluga Outdated/Lost/Occluded), `runtime.rs` (watek renderu: adapter zgodny z powierzchnia, device, petla, statystyki, autopilot), `mod.rs` (okno, powierzchnia, zdarzenia okna, handle, autopilot).
- `rust-port/renderer/src/lib.rs`: BEZ ZMIAN - publiczne API (`civ_renderer::gpu::*`, `camera`, `pick`) wystarczylo.
- `RECEPTA-NATYWNA-OKNO-A.md`: receptura jednego przebiegu (nie uruchomiona).

## Pomiar PO
- `cargo test --locked` (bez cechy): 18 passed (jak PRZED; zachowanie bez zmian).
- `cargo test --features gpu3d`: 33 passed, 0 failed (18 dotychczasowych + 15 nowych: pacing 6, present 2 [blit bajt-w-bajt na Rgba8Unorm i Rgba8UnormSrgb, adapter llvmpipe, bez SKIPPED], runtime 1, scene 4 [sesja silnika -> scena, stara generacja odrzucona, kamera, render offscreen deterministyczny], mod 2).
- `cargo build --release --locked --features gpu3d` EXIT 0, `cargo build --release --locked` (bez cechy) EXIT 0 (CARGO_TARGET_DIR okno-target, usuniety po bramce; 22 min lacznie przy zajetym hoscie).
- `cargo clippy --all-targets --locked -- -D warnings -A clippy::incompatible_msrv` z cecha i bez: czysto. Bez `-A` pada tylko wczesniej istniejace bridge.rs:32 (wyzej).
- `cargo fmt --check`: OK. `git diff --check`: OK.
- Renderer (bez zmian kodu): `cargo test --features gpu --test gpu_units --test gpu_offscreen --test gpu_terrain` = 3+7+5 passed.

## Czego NIE zmierzono
- Natywny przebieg (okno, powierzchnia na prawdziwym oknie Tauri, widocznosc, resize, zamkniecie okna) - zakaz bez zgody ABC; recepta gotowa. Kod okna/powierzchni jest skompilowany i poprawny typowo, ale niewykonany.
- Wariant A na Windows/WebView2; macOS (transparent wymaga macos-private-api).
- Wydajnosc na realnym GPU; render 168x120 w petli (testy uzywaja domyslnej sesji).

## Uwagi / dlug
- Prezentacja = render offscreen + odczyt + blit; render prosto do widoku powierzchni to praca renderera (OKNO-B, OPUS). Scena renderowana tylko przy zmianie (reload/resize), inaczej ponowny present zbuforowanej klatki.
- Brak wejscia (mysz/klawiatura/kamera), rzek/mgly/dekoru/etykiet w tym oknie (osobne tematy R3D-*).
- `Cargo.lock` zmieniony: wymagane `--locked` build potwierdzony.
- Srodowisko worktree (nie kod, nie w commicie): `git sparse-checkout add locales`, symlink node_modules, pusty `frontend-v2/dist/index.html` (dist jest w .gitignore).

BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: Evaluator; potem decyzja orkiestratora o przebiegu natywnym wg RECEPTA-NATYWNA-OKNO-A.md (zgoda ABC) i o OKNO-B (OPUS, render do widoku powierzchni).
DEPLOY/PUSH: NIE WYKONANO
