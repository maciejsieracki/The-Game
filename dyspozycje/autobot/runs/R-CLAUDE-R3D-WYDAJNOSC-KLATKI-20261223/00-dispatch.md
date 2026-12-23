# 00-dispatch — R-CLAUDE-R3D-WYDAJNOSC-KLATKI-20261223

TEMAT: R-CLAUDE-R3D-WYDAJNOSC-KLATKI-20261223 (lokalny; przejęta pozycja D1-19 WYDAJNOSC-KLATKI-PROFIL)
DOMAIN: GAME (3D, renderer). MODEL: OPUS/low wszystkie etapy.

GOAL: zmierzony profil czasu klatki renderera na mapie sesji 168×120 (medium i high) z podziałem na fazy (teren, woda, dekor, obiekty, etykiety, cienie, chmury, MSAA) i usunięcie największego gorącego punktu CPU, jeśli jest wyraźny (> 20% czasu klatki) i da się go usunąć bez zmiany obrazu.

Kroki:
1. Najpierw web (pin 07d2fbd72): jakie ograniczenia/cache stosuje three.js dla dużej mapy (scene.ts, robloxCity.ts, mapRenderStyle.ts — LOD, culling, liczby obiektów); podaj plik:linia.
2. Dodaj w rust-port/renderer test/bench (np. `tests/gpu_frame_profile.rs`, #[ignore] lokalnie tylko jeśli brak adaptera — jak istniejące testy gpu) mierzący czas faz CPU dla 168×120, wynik do pliku w katalogu runu.
3. Jeśli jedna faza > 20%: optymalizacja (cache/instancing jak web), bez zmiany pikseli: web_compare wszystkie sceny medium PASS, high wszystkie poza znanym animals.
4. Zmiany w listach SCENES/ROI_SCENES tylko dopisane na końcu (równolegle WYBRZEZE-PIANA i MIASTA-ROZMIAR).

Kryteria końca:
- K1: tabela faz PRZED (ms, %, medium i high) w raporcie.
- K2: jeśli optymalizacja — tabela PO i zysk; jeśli nie — uzasadnienie liczbami.
- K3: brak regresji web_compare.
- K4: cargo test renderera z/bez --features gpu, fmt, clippy -D warnings, git diff --check.

Allowlista: rust-port/renderer/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-WYDAJNOSC-KLATKI-20261223/**.
Zakazy: gra/, src-tauri/, engine, push/merge, git add -A. CARGO_TARGET_DIR w worktree, usuń po bramce.
