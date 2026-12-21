# 00-dispatch — R-CLAUDE-R3D-CIENIE-MGLA-B-20261221 (część B tematu R3D-CIENIE-MGLA, zadanie #134)

DOMAIN: GAME · 3D: KAŻDY etap OPUS 5.5 effort LOW · BAZA: wip HEAD

## GOAL
Cienie jak web per obiekt (pin 07d2fbd72): flagi castShadow/receiveShadow ustawiane w webie dla każdego typu obiektu (teren, jednostki, miasta, cuda, dekor, ulepszenia) zamiast „każdy oświetlony nieprzezroczysty rzuca”; cache mapy cieni jak web (shadowMap.autoUpdate=false + needsUpdate przy zmianie sceny) — odwzoruj semantykę w gpu/effects (render mapy cieni tylko gdy scena się zmieniła).

## ZROBIONE
CIENIE-MGLA-A (gpu/effects.rs, shadow.wgsl, PCFSoft wg jakości), MGLA-WOJNY-A/B (session_map objects), CUDA-A.

## Kryteria końca
Test: tabela flag per typ obiektu = pin (z liniami); obiekt z castShadow=false nie zmienia mapy cieni; druga klatka bez zmiany sceny nie przelicza mapy cieni (licznik), zmiana sceny przelicza; obraz High bez regresji poza oczekiwaną; pełny cargo test renderera z gpu i bez 0 failed; clippy, fmt, diff --check.

## Allowlista
rust-port/renderer/src/gpu/effects.rs, gpu/objects.rs, gpu/decor.rs, gpu/wonders.rs, gpu/draw.rs (tylko flagi/cache), gpu/session_map.rs, session_map/**, shaders/shadow*.wgsl, tests/gpu_shadow*.rs, runs/<ID>/**.
Zakazy: gra/, engine, src-tauri, frontend-v2; push/merge/PR; git add -A. CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, usunąć po bramce.
