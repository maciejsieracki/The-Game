# 00-dispatch — R-CLAUDE-R3D-OKNO-B-20261221 (część B tematu R3D-OKNO)

DOMAIN: GAME · Operator/Obrona: SONNET (src-tauri, nie rust-port/renderer) · Evaluator/FC: SONNET
BAZA: rust-port-wip/civ3-claude-20261220 @ 6109dc0a6 (po integracji OKNO-A, merge 4d65f5dc9)

## GOAL
Okno `map3d` (cecha `gpu3d`, src-tauri/src/gpu3d/*) prezentuje klatkę bez ścieżki CPU:
zamiast render offscreen → odczyt do RAM → blit, klatka trafia do tekstury powierzchni po stronie GPU
(copy_texture_to_texture z tekstury offscreen renderera albo render wprost do widoku powierzchni,
jeśli publiczne API renderera na to pozwala BEZ zmian w rust-port/renderer).

## ZROBIONE (nie powtarzać)
- OKNO-A: cecha gpu3d, okno map3d, wątek renderu, resize, zamknięcie, pacing z render_failed, 35 testów z cechą / 18 bez.
- Renderer: teren, oświetlenie, jednostki, miasta, etykiety, paski HP, pick, dekor, cienie, mgła (gpu/*).
- KAMERA-A i CUDA-A trwają równolegle w rust-port/renderer — NIE dotykać renderera.

## Kryteria końca
1. Ścieżka GPU→powierzchnia używana domyślnie; ścieżka z odczytem zostaje jako fallback (np. format powierzchni nieobsługiwany do kopii), z testem wyboru ścieżki.
2. Test (llvmpipe, bez natywnego okna): zawartość prezentowanej tekstury == obraz offscreen (bajt-w-bajt lub z udokumentowaną konwersją formatu sRGB/BGRA).
3. `cargo test --locked` w src-tauri: bez cechy ≥18 passed, z `--features gpu3d` ≥35 passed, 0 failed; clippy -D warnings (-A clippy::incompatible_msrv) z cechą i bez; fmt; diff --check.
4. Brak natywnego uruchomienia okna (brak zgody ABC) — tylko testy headless.

## Allowlista
src-tauri/src/gpu3d/**, src-tauri/Cargo.toml (tylko jeśli konieczne), src-tauri/Cargo.lock, dyspozycje/autobot/runs/R-CLAUDE-R3D-OKNO-B-20261221/**.
Jeśli potrzebna zmiana w rust-port/renderer → STATUS BLOCK z opisem minimalnego API (bez zmiany kodu).

## Zakazy
gra/, rust-port/renderer, engine; push/merge/PR; natywny start okna; git add -A.

## Decyzja orkiestratora po BLOCK r1 (2026-12-21)
BLOCK techniczny: renderer nie udostępnia tekstury klatki. Decyzja techniczna: OKNO-B wstrzymane do zakończenia KAMERA-A i CUDA-A (te same pliki renderera). Kolejna runda r2 z rozszerzoną allowlistą o rust-port/renderer/src/gpu/draw.rs + lib.rs (API render_world_texture / render_batches_with_target wg raportu r1), Operator OPUS (zmiana w rendererze).

## Runda 2 (2026-12-21) — BAZA: wip @ 5d61d8db7 (po KAMERA-A i CUDA-A)
Operator OPUS. Allowlista rozszerzona o rust-port/renderer/src/gpu/draw.rs i rust-port/renderer/src/lib.rs (+ nowe testy rust-port/renderer/tests/gpu_render_target*.rs): dodaj render_batches_with_target / render_world_texture zwracające wgpu::Texture (istniejące funkcje = nakładka z odczytem, bez zmiany zachowania; testy renderera bez regresji). Potem src-tauri wg kryteriów 1-4. Nie dotykaj tests/cities_sync_stat_chips.rs (trwa R3D-TEST-STATCHIPS).
