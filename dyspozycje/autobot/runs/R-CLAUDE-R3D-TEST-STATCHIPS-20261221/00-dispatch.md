# 00-dispatch — R-CLAUDE-R3D-TEST-STATCHIPS-20261221 (naprawa, jednoczęściowa — drobna poprawka testu)

DOMAIN: GAME · Operator/Obrona: OPUS (crate rust-port/renderer) · Evaluator/FC: SONNET · BAZA: wip @ c2b863918

## GOAL
`cargo test` renderera (z gpu i bez) w pełni zielony: test rust-port/renderer/tests/cities_sync_stat_chips.rs pada (11 testów)
z „missing field name” przy wczytaniu fixture cities.json (linia 34) — przedistniejące, wykryte przez KAMERA-A i CUDA-A.
Ustal przyczynę (dryf schematu danych miast vs fixture/pin 07d2fbd72, np. po DATA-ID-A / CityViewDto.name), napraw zgodnie z pinem webu
(dane wg pinu, nie wymyślaj pól). Jeśli przyczyna leży poza renderer (engine/dane) — BLOCK z opisem.

## Kryteria
cities_sync_stat_chips 11/11; pełny cargo test renderera bez gpu i z gpu 0 failed; clippy -D warnings, fmt, diff --check. PRZED/PO w raporcie.

## Allowlista
rust-port/renderer/tests/cities_sync_stat_chips.rs, rust-port/renderer/tests/fixtures/** (lub ścieżka fixture użyta przez ten test), rust-port/renderer/src/** tylko jeśli przyczyna w kodzie deserializacji (NIE gpu/wonders.rs, NIE tests/gpu_wonders.rs — trwa CUDA-A), runs/<ID>/**.
Zakazy: gra/, push/merge/PR, git add -A. CARGO_TARGET_DIR prywatny w worktree, usunąć po bramce (dysk ciasny).
