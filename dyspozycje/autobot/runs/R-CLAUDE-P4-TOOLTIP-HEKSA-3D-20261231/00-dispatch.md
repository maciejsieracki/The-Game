# R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231 — dispatch
DOMAIN: GAME · P4.10 (= D2 poz. 12 TOOLTIP-HEKSA-3D, przejęta przez orkiestratora). BAZA: a1175ba4c.
## GOAL
Najechanie na heks na mapie 3D pokazuje dymek terenu/heksu jak web 1:1 (pin 07d2fbd72, gra/src/**/hexContextTooltip.ts i jego wywołania w main.ts): treść, opóźnienie, chowanie, mgła wojny.
## Kryteria
- Najpierw przeczytaj kod web (git show 07d2fbd72:...), zapisz odnośniki plik:linia. Wartości plonów z danych, nie ze stałych; rozbieżność web stałe vs terrain-yields.json opisz w raporcie.
- Teksty przez Fluent (PL z weba, EN), nowy kod po angielsku.
- cargo fmt, cargo test --no-fail-fast (src-tauri --features gpu3d; engine tylko jeśli dotknięty), testy frontend-v2, node --test tools/*.test.mjs.
- Widok na prawdziwym Windows/GPU: NIE_ZMIERZONO.
CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0, CARGO_TARGET_DIR w scratch tematu.
Allowlista: src-tauri/** (bez Cargo.toml — temat równoległy go zmienia), rust-port/engine/** (tylko DTO kafla), rust-port/i18n/**, ten katalog. Bez gra/, push, merge, deploy.
