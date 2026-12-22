# DISPATCH R-CLAUDE-R3D-KAMERA-LIMITY-20261222 (3D: OPUS low wszystkie etapy)
GOAL: granice kamery mapy 3D jak web (pin 07d2fbd72; NAJPIERW git grep w gra/src: maxZoomDist, minZoom/minDistance, clamp przesuwania/pan bounds, pochylenie): porównaj z CameraRig w rust-port/renderer (KAMERA-A 30888d2d5) i ścieżką okna map3d; jeśli już zgodne — raport z dowodem (plik:linia web vs Rust) i STATUS PASS bez zmian kodu. Jeśli różne — dopasuj 1:1 (zoom min/max zależny od rozmiaru mapy, granice przesuwania, krok kółka).
DOWÓD: testy jednostkowe CameraRig na wartościach z webu (mapa mała i 168x120).
ALLOWLISTA: rust-port/renderer/src/**, rust-port/renderer/tests/**, src-tauri/src/gpu3d/** (tylko jeśli okno nadpisuje limity), runs/<ID>/.
BRAMKI: renderer z gpu i bez, src-tauri --features gpu3d --lib (jeśli zmieniany), clippy -D warnings (-A clippy::incompatible_msrv dla src-tauri), fmt, diff --check. CARGO_TARGET_DIR prywatny, usuwany.
