STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-R3D-CI-UNPIN-20261223
GOAL: zdjąć pin 1.97.0 w rust-renderer.yml (powrót do stable, MSRV 1.87 bez zmian); odczyt ostatnich przebiegów CI.
ZMIANY/COMMIT: 0c4b1578c9801c8baa9f11b9ca1c60507ffbf379 (claude-wip/r3d-unpin) — tylko .github/workflows/rust-renderer.yml: job fmt/clippy/test i job web_compare: dtolnay/rust-toolchain@1.97.0 -> @stable, usunięty komentarz o pinie. MSRV 1.87.0 bez zmian. rust-port/renderer bez zmian (stable najnowszy bez nowych lintów).
PRZED: 3 wystąpienia 1.97 (komentarz + 2× uses @1.97.0); actionlint rc=0.
PO: 0 wystąpień 1.97, 2× @stable; actionlint rc=0; git diff --check rc=0.
TESTY (lokalnie, rust-port/renderer, CARGO_TARGET_DIR prywatny, usunięty):
- toolchain 1.100.1 (najnowszy w kontenerze; lokalny „stable” = 1.97.0): fmt --check rc=0; clippy --all-targets -D warnings rc=0; clippy --features gpu -D warnings rc=0; cargo test --locked: 802 passed, 0 failed (w tym text_upper.rs).
- 1.87.0 (MSRV): cargo build --locked --features gpu — Finished, rc=0.
CI (gh api, tylko odczyt, rust-renderer.yml, gałąź rust-port-wip/civ3-claude-20261220):
| run | sha | wynik | Format/clippy/tests | MSRV 1.87 | Web vs Rust |
| 51208614968 | dc63dd5ca | cancelled | cancelled 00:29:25–00:36:46 (nowszy push) | success 00:29:24–00:35:44 | success 00:29:25–00:34:06 |
| 51204991640 | 6798df89f | success | success 00:09:05–00:17:48 | success 00:09:14–00:19:39 | success 00:09:07–00:14:01 |
Brak czerwonych jobów — poprawki nie wymagane. Pierwszy przebieg z @stable pojawi się dopiero po pushu przez orkiestratora (NIE_ZMIERZONO).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; po integracji odczyt CI z @stable.
DEPLOY/PUSH: NIE WYKONANO
