# R-CLAUDE-P4-3D-DOMYSLNIE-20261231 — dispatch
DOMAIN: GAME · P4.6. Decyzja właściciela 2026-12-31 (odpowiedź „Tak, włącz 3D”): okno 3D domyślnie i w instalatorze Windows.
BAZA: a1175ba4c.
## GOAL
Zwykły build (bez flag) i instalator Windows z CI zawierają okno 3D i gra otwiera je domyślnie (z dotychczasowym przełącznikiem 2D/3D i powrotem do 2D, gdy GPU niedostępne — sprawdź, że tak jest; jeśli nie, dodaj).
## Kryteria
- src-tauri/Cargo.toml: default = ["gpu3d"]; build bez GPU nadal możliwy (--no-default-features) i sprawdzony.
- tauri-windows.yml buduje z 3D (domyślne cechy), Cargo.lock spójny z --locked; inne workflowy w .github sprawdzone pod kątem skutku zmiany domyślnej (zależności systemowe, limity czasu).
- cargo fmt, cargo test --no-fail-fast w src-tauri z domyślnymi cechami i z --no-default-features; node --test tools/*.test.mjs; testy frontend-v2 jeśli dotknięty.
- Windows/WebView2 i prawdziwe GPU: NIE_ZMIERZONO (brak maszyny); napisz to jawnie.
CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0, CARGO_TARGET_DIR w scratch tematu.
Allowlista: src-tauri/**, .github/workflows/**, ten katalog runu. Bez push/merge/deploy.
