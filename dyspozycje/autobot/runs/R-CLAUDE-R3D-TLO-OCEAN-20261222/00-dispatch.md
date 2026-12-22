# DISPATCH R-CLAUDE-R3D-TLO-OCEAN-20261222 (3D: OPUS low wszystkie etapy)
GOAL: tło i mgła sceny przy oceanie jak web (pin 07d2fbd72, gra/src scene.ts ok. :3630-3660 — przeczytaj NAJPIERW przez git show): (1) przy widocznym backdropie oceanu kolor czyszczenia = palette.deepOcean zamiast CLEAR_COLOR (uwaga Evaluatora TEREN-NATYWNY); (2) przy ukrytym oceanie scene.fog wyłączana tak jak w webie (uwaga MGLA-SCENY). Obie ścieżki: okno (SessionScene, map_scene_clear_color w gpu/fog_of_war.rs) i offscreen.
DOWÓD: testy jednostkowe kolorów/stanu mgły dla obu przypadków + web_compare (rust-port/renderer/tools/web_compare) przed/po w runs/<ID>/ — bez pogorszenia MAE/SSIM.
ALLOWLISTA: rust-port/renderer/**, src-tauri/src/** (ścieżka okna), runs/<ID>/.
BRAMKI: renderer z gpu i bez, src-tauri --features gpu3d --lib, clippy -D warnings (src-tauri dopuszczalne -A clippy::incompatible_msrv), fmt, diff --check. CARGO_TARGET_DIR prywatny, usuwany. Natywnie nie uruchamiać.
