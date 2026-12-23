# DISPATCH R-CLAUDE-R3D-GRANICE-CACHE-20261223 (3D: OPUS low)
NAJPIERW: stan PRZED na bazie (renderer gpu/bez, src-tauri gpu3d --lib); baza się nie kompiluje → BLOCK.
GOAL: siatka granic (rust-port/renderer/src/gpu/territory.rs + wywołanie w src-tauri/src/gpu3d) liczona tylko przy zmianie podpisu jak web (rangeOverlay.ts — sprawdź podpis/klucz cache przy pinie 07d2fbd72), nie co klatkę. Jeśli web ma przełączniki stref kulturowych/religijnych dla granic — zinwentaryzuj i port 1:1; czego web nie ma — nie wymyślaj.
DOWÓD: test: N klatek bez zmiany stanu = 1 budowa siatki; zmiana właściciela heksa = przebudowa; obraz bez zmian (run.sh scena borders medium+high rc=0, MAE identyczne). Czas klatki przed/po (NIE_ZMIERZONO, jeśli niemierzalne).
ALLOWLISTA: rust-port/renderer/src/gpu/territory.rs i pokrewne pliki granic, src-tauri/src/gpu3d/** (tylko cache granic), runs/<ID>/. NIE: tools/web_compare, .github, sortowanie draw.rs.
BRAMKI: renderer gpu/bez, src-tauri gpu3d --lib, clippy -D warnings, fmt, diff --check.
