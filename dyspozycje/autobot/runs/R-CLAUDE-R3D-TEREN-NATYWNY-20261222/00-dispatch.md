# DISPATCH R-CLAUDE-R3D-TEREN-NATYWNY-20261222 (3D: OPUS low wszystkie etapy)
GOAL: w próbie natywnej #3 (runs/R-CLAUDE-R3D-NATYWNA-PROBA-3-20261222/proba/04-map3d.png, raporty) okno 3D pokazuje morze i drzewa, ale kafle lądu mają kolor morza — brak powierzchni terenu. Offscreen (gpu_web_compare) rysuje ląd poprawnie. Znaleźć przyczynę różnicy ścieżki okna (src-tauri/src/gpu3d/*, session_world_batches, DTO render_session → renderer: mapowanie terenów sesji, np. wierny generator / PlayableTerrain, kolejność batchy, głębia, format Readback/sRGB) i naprawić. BEZ uruchamiania natywnego: odtwórz ścieżkę okna w teście offscreen (ten sam kod budowania sceny z prawdziwego DTO sesji co okno) i pokaż przed/po (piksele lądu ≠ morze, zrzut PNG w runs/<ID>/).
ALLOWLISTA: rust-port/renderer/src/**, rust-port/renderer/tests/**, src-tauri/src/gpu3d/**, src-tauri/tests/**, rust-port/engine/src/** tylko DTO render, runs/<ID>/.
ZROBIONE: OKNO-A/B, SURFACE-B (Ready potwierdzone natywnie), MAPA-SESJI, CHMURY, OFFSCREEN-B.
CARGO_TARGET_DIR prywatny, usuwany po bramce. Nowy kod po angielsku.
BRAMKI: renderer z gpu i bez, src-tauri --features gpu3d --lib, clippy, fmt, diff --check.
