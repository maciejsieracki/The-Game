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

## RUNDA 2 — konflikt integracji (orkiestrator, 2026-12-23)
BAZA: rust-port-wip/civ3-claude-20261220@acda76db35e29aaa0cc3b736d085964ec5168797. FC r1 = PASS-WITH-NOTES na 6218c5819 (-fc: rust-port-wip/claude-r3d-pixelratio-fc).
Problem: merge na wip daje konflikt w src-tauri/src/gpu3d/runtime.rs (na wip weszły w międzyczasie D2-7 FRONT-PRZELACZNIK-B, D2-2 KAMERA-PODAZANIE i inne).
Zadanie: w worktree tematu Already up to date. (nie rebase), rozwiąż konflikt, zachowując OBIE strony (frame_pixel_ratio/zoom_pixel_ratio + zmiany wip), commit merge. Bramki jak w r1 (renderer z/bez gpu, src-tauri gpu3d --lib bez filtra, fmt, diff --check). Kryteria K bez zmian.

## RUNDA 3 (orkiestrator, 2026-12-23)
BAZA: kod tematu 6d8cd6d4b (FC r2 PASS-WITH-NOTES, -fc: rust-port-wip/claude-r3d-pixelratio-fc). Wip f4e4568f0571c98c31e436061a2d9c23086a6b67.
Przy integracji wystąpił konflikt w src-tauri/src/gpu3d/scene.rs z D2-3 ZAZNACZENIE-CEL-RUCH (pierścień celu w trakcie ruchu, czyszczenie trasy).
Zadanie: git merge f4e4568f0571c98c31e436061a2d9c23086a6b67 do claude-wip/r3d-pixelratio (bez rebase). Rozwiąż konflikt tak, żeby zostały obie strony: zoom flags i pixel ratio z tematu oraz logika celu ruchu z D2-3. Potem bramki: src-tauri gpu3d --lib, testy D2-3 i pixel ratio, renderer, fmt, diff --check.
