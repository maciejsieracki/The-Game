# 19-evaluator-r3 — R-CLAUDE-D5-MSRV-DEKLARACJA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MSRV-DEKLARACJA-20261223
GOAL: Każdy crate deklaruje najniższą wersję Rust, na której naprawdę się buduje, i CI wykrywa, gdy kod zacznie wymagać nowszej. Runda 3: wspólna wersja 1.88 bez `try_update`/`fetch_update`, bramki na 1.88 i 1.100.1.
OCENIANY COMMIT: bd2a3113149685c1e55cddcbae15b3ce8a5b02e1 (gałąź claude-wip/d5-msrv, baza z dispatchu 570ff363b683e39114cd78ea436a1739fb44fd2e).
EWALUATOR: świeży worktree `--detach` na bd2a31131, usunięty po ocenie. Bez zmian kodu, bez commitów, bez pushu, bez PR, bez zmian w gra/. Natywna aplikacja Tauri nieuruchomiona.

## ZMIANY/COMMIT

- Commit bd2a31131 (runda 3) dotyka wyłącznie allowlisty rundy 3:
  - rust-port/engine/src/bridge.rs: `next_session_generation` jako pętla `compare_exchange_weak` (R3-1). Przeczytane w całości; zachowanie zgodne z testami (kolejne wartości, ostatnia reprezentowalna `u64::MAX-1`, przepełnienie zwraca błąd bez zawinięcia i bez zmiany licznika).
  - rust-port/renderer/Cargo.toml i src-tauri/Cargo.toml: sekcje `[lints.clippy]` i `[lints.rust]` (R3-2).
  - rust-port/view-model/tests/pin_vectors.rs: 2 miejsca `chunks_exact` przepisane na `as_chunks` (R3-2).
  - 00-dispatch.md: dopisek działu rundy 3.
  - `git show --check bd2a3113`: exit 0.
- Diff tematu względem wip-głowy f582caab4 (to, co faktycznie dokłada temat): 25 plików, wszystkie w allowliście (msrv.yml, rust-renderer.yml, Cargo.toml crate'ów, Cargo.lock src-tauri, bridge.rs, gpu3d/mod.rs, render_payload.rs, lib.rs, tools/msrv-spojnosc.mjs + test, pin_vectors.rs, dyspozycje/.../runs/). Commity tematu: b68ce1cd2, 691c4726b, cac4d8e5b, 5c28d1e04, ba2da058c, 7aab4c646, 12da4d134, a5956943d, bd2a31131.
- Diff względem bazy z dispatchu 570ff363 NIE jest allowlistą: 152 pliki, z tego 65 poza dyspozycje/. Pochodzą z merge'ów wip (m.in. 4a5f1fb87 "Poz. 37: dołączenie wip f582caab4", 4ef5487d8, f8f40b53c, 686fe3107, 8e1077256). Szczegóły w ustaleniu 5.

## TESTY (commit bd2a31131; komendy i kody wyjścia)

Narzędzia i guard:
- `node --test tools/msrv-spojnosc.test.mjs`: 11/11 pass.
- `node tools/msrv-spojnosc.mjs`: exit 0, "OK, 8 crates and 2 workflow files use MSRV 1.88".
- Mutacje strażnika (na kopii plików, nie w worktree tematu): usunięcie `rust-version` z rust-port/client → exit 1; src-tauri `rust-version = "1.87"` → exit 1; pin `dtolnay/rust-toolchain@1.87.0` w msrv.yml:168 → exit 1.
- `node tools/cargo-locked-check.mjs`: exit 0 (naruszeń=0). `node tools/rust-lint-coverage.mjs`: exit 0 (pokryte=7 wyjatki=1 brak=0). `node tools/cargo-lock-wersje.mjs`: exit 0 (rozjazdów=0). Testy tych trzech: 18/13/9 pass.
- `actionlint` na msrv.yml, rust-renderer.yml, rust-lint.yml, tauri-windows-check.yml: exit 0.
- `node --test tools/i18n/check-new-code-en.test.mjs`: 60/60 pass.
- `tools/i18n/check-new-code-en.mjs --base f582caab4 --head HEAD --mode error`: 0 trafień (508 linii, 9 plików). Z bazą 570ff363: 277 trafień, wszystkie w plikach wniesionych przez wip (np. src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs:524-525), nie w liniach tematu.
- `git diff --check` na ścieżkach tematu: exit 0.

Kompilacja MSRV 1.88.0 (`cargo +1.88.0 check --locked`, prywatny CARGO_TARGET_DIR, CARGO_INCREMENTAL=0):
- rust-port/engine (lib): exit 0
- rust-port/engine `--test bridge_contract`: exit 0
- rust-port/client: exit 0
- rust-port/view-model: exit 0; `--all-targets`: exit 0
- rust-port/i18n: exit 0
- rust-port/renderer: exit 0; `--features gpu`: exit 0 (wgpu skompilowany)
- rust-port/renderer/tools/web_compare/engine_inputs: exit 0
- rust-port/spike-gpu-embed (poza CI): exit 0
- src-tauri: exit 0; `--all-targets`: exit 0; `--features gpu3d`: exit 0
- rust-port/engine `--all-targets`: exit 101, E0716 w tests/p6_forced_war_g2.rs:151:40. Zgodne z wyłączeniem D3 opisanym w msrv.yml.

Clippy 1.100.1 (jak CI: `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`), wszystkie exit 0:
engine, client, view-model, i18n, renderer, renderer `--features gpu`, engine_inputs, src-tauri, src-tauri `--features gpu3d`.

Stable domyślny w kontenerze to 1.97.0 (nie 1.100). Na nim:
- `cargo fmt --all -- --check`: exit 0 dla engine, client, view-model, i18n, renderer, engine_inputs, src-tauri.
- `cargo clippy --locked --all-targets -- -D warnings` (z gpu/gpu3d tam, gdzie dotyczy): exit 0 dla tych samych crate'ów.

Testy:
- engine `cargo test --locked --test bridge_contract` (stable 1.97): 47 passed, 0 failed, w tym `bridge::session_generation_tests` (3 testy).
- client `cargo test --locked`: exit 0, 0 failed.
- view-model `cargo test --locked`: exit 0, 0 failed.
- src-tauri `cargo test --locked --lib bridge`: 18 passed. `cargo test --locked --lib render_payload`: 3 passed.
- Nie uruchomiono testów na 1.88 (dispatch wymaga tylko `check` na 1.88).

Mutacje K5 i D4:
- M1 (try_update w bridge.rs przed pętlą): `cargo +1.88.0 check --locked --test bridge_contract` → exit 101, `error[E0658]: use of unstable library feature atomic_try_update` (bridge.rs:46). Czerwone. Plik przywrócony z kopii (cmp zgodny).
  - Uwaga metodologiczna: `cargo check --locked` na samym libie engine NIE kompiluje bridge.rs (lib.rs nie ma `mod bridge`); pierwsza próba mutacji tą komendą dała exit 0 i była pusta. Czerwień daje dopiero target `bridge_contract` (tak jak w msrv.yml) oraz src-tauri (przez #[path]).
- D4 (ordered-float 5.5.1 w src-tauri/Cargo.lock przez `cargo update --offline`, lock przywrócony): `cargo +1.88.0 check --features gpu3d` → exit 101, "ordered-float@5.5.1 requires rustc 1.90". Job MSRV src-tauri czerwieni się.

Liczenie miejsc chunks_exact_to_as_chunks (clippy 1.100, allow chwilowo usunięte, przywrócone):
- renderer lib, domyślne cechy: 23 (zgodne z komentarzem "23 places"); renderer lib `--features gpu`: 29; renderer `--all-targets`: 49.
- src-tauri lib, domyślne cechy: 2; lib `--features gpu3d`: 2; `--features gpu3d --all-targets`: 34 (zgodne z komentarzem "34 places", ale tylko w tej konfiguracji).

## BLOKADY

- K7 (przebieg CI na gałęzi): NIE WYKONANO. Zgodnie z dispatchem to krok działu po pushu, nie zarzut.
- Lokalnie nie zmierzono: rust-renderer.yml job msrv (testy GPU na lavapipe, `cargo test --features gpu` na 1.88), tauri-windows-check (Windows). Zgodnie z regułą przeciw samooszukiwaniu: Windows niezmierzony lokalnie.
- Natywna aplikacja Tauri nie była uruchamiana (zgodnie z dispatchem).

## RUNDY

3/5. Brak FAIL, brak BLOCK. Ustalenie 1 wymaga poprawki komentarza w allowliście rundy 3.

## NASTĘPNY KROK

Obrona r3: poprawić komentarze liczby miejsc (ustalenie 1). Ustalenia 2-5 to notatki poza allowlistą rundy 3 lub do decyzji orkiestratora/Final Control; nie blokują. Potem Final Control r3.

## DEPLOY/PUSH: NIE WYKONANO

## USTALENIA

1. [nit, w zakresie R3, defenseNeeded] rust-port/renderer/Cargo.toml (komentarz nad `chunks_exact_to_as_chunks`, linia ~22: "clippy 1.100, 23 places") i src-tauri/Cargo.toml (komentarz nad `chunks_exact_to_as_chunks`, linia ~40: "clippy 1.100, 34 places"). Liczby są poprawne, ale dotyczą różnych konfiguracji, których komentarz nie podaje. Oczekiwana poprawka: podać konfigurację, np. renderer "23 places in the default lib build (49 with --all-targets)"; src-tauri "34 places with --features gpu3d --all-targets (2 in the default lib build)".
2. [nit, poza allowlistą R3, notatka] Komentarze `# MSRV-aware dependency resolution ... (1.87) from Cargo.toml` w rust-port/client/.cargo/config.toml:1-3, rust-port/renderer/.cargo/config.toml:1-3 i rust-port/spike-gpu-embed/.cargo/config.toml:1-3 są nieaktualne: deklaracja to 1.88. Konfiguracja `incompatible-rust-versions = "fallback"` pozostaje poprawna. Plików nie ma w allowliście R3; poprawka w osobnym temacie. Podobnie historyczne "1.87.0" w rust-port/renderer/Cargo.toml:55 i :67 (pins wgpu/tiny-skia-like crate'ów, do potwierdzenia przy okazji).
3. [nit, notatka] `[lints.rust] unknown_lints = "allow"` w renderer i src-tauri wycisza nieznane nazwy lintów we wszystkich plikach tych crate'ów, nie tylko `chunks_exact_to_as_chunks` (np. literówki w `#[allow(...)]`). Potrzebne dla clippy starszego niż 1.100 (kontener ma 1.97). Zgodne z R3-2; warto zawęzić przy okazji.
4. [nit, notatka dla FC] Stopka commita bd2a31131 zawiera oprócz `Co-Authored-By: Claude <noreply@anthropic.com>` także linię `Claude-Session: ...`. Dispatch D5 mówi, że nowe commity mają wyłącznie `Co-Authored-By`. Nie blokuje.
5. [poza zakresem R3, decyzja orkiestratora/FC] Zakres gałęzi. `git diff 570ff363..bd2a31131` = 152 pliki, 65 poza dyspozycje/ (np. rust-port/engine/src/domain/playable.rs, rust-port/renderer/src/gpu/object_cache.rs, src-tauri/src/gpu3d/scene.rs, src-tauri/frontend-v2/src/viewRefresh.ts). Wnoszą je merge'y wip (4a5f1fb87, 4ef5487d8, f8f40b53c, 686fe3107, 8e1077256 i inne). Commity tematu są w allowliście. Dispatch wymaga, by diff względem bazy był allowlistą, więc na poziomie gałęzi nie jest to spełnione. Przy integracji: oceniać zakres f582caab4..bd2a31131 (25 plików, wszystkie w allowliście) albo przepiąć temat na wip. Bramkę `check-new-code-en` uruchamiać z bazą f582caab4 (0 trafień), nie z 570ff363 (277 trafień z cudzych plików). To ustalenie typu pre_existing/proces; nie dotyczy kodu rundy 3.
