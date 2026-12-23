# 00-dispatch — R-CLAUDE-R3D-PIXELRATIO-20261223

DOMAIN: GAME (3D, okno) · MODEL: OPUS, effort LOW na wszystkich etapach · rundy max 5, ten sam ID.

GOAL: okno 3D (map3d) renderuje w skali ekranu jak web: devicePixelRatio z limitem z webu (pin 07d2fbd72; znajdź `setPixelRatio`/`Math.min(window.devicePixelRatio` w gra/src/**, w tym zależność od presetu jakości). Port ma przyjmować skalę okna (scale_factor z Tauri/winit), liczyć efektywny pixel ratio tak jak web (ten sam limit, te same presety) i ustawiać rozmiar surface/target zgodnie z nim.

Stan PRZED (obowiązkowo): zbuduj i uruchom bramki na bazie; jeśli baza nie kompiluje → BLOCK z logiem.

Allowlista: src-tauri/src/gpu3d/**, rust-port/renderer/** (tylko jeśli wymagane do parametru pixel ratio), dyspozycje/autobot/runs/R-CLAUDE-R3D-PIXELRATIO-20261223/**. Nie ruszaj gra/.

Kryteria końca:
1. Funkcja efektywnego pixel ratio 1:1 z webem (cytat linii pinu) + testy jednostkowe dla DPR 1, 1.5, 2, 3 i każdego presetu jakości.
2. Okno używa jej przy starcie i przy zmianie skali (resize/DPI) — test w gpu3d (bez wycieku buforów).
3. Bramki: cargo test renderera (z gpu i bez), src-tauri gpu3d --lib, clippy -D warnings, fmt, git diff --check — wyniki PRZED→PO.
4. Czas klatki: zmierz albo NIE_ZMIERZONO.

Koordynacja: domena okna należy do D2; temat prowadzony lokalnie przez orkiestratora, D2 poinformowany.
