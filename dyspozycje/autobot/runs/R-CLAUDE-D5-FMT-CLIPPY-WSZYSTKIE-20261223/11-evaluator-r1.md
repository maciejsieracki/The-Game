# 11-evaluator-r1 — R-CLAUDE-D5-FMT-CLIPPY-WSZYSTKIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FMT-CLIPPY-WSZYSTKIE-20261223
GOAL: Każdy utrzymywany crate w repo ma w CI kontrolę fmt i clippy z -D warnings; nowy crate bez tej kontroli daje czerwone CI.
ZMIANY/COMMIT: ocenione 7a9ea044f (gałąź claude-wip/d5-fmt-clippy; baza d2dfefdb9 jest przodkiem, OK). Zakres: 9 plików, 619 dodanych / 7 usuniętych.
- Allowlista, wszystko w zakresie: .github/workflows/rust-lint.yml (nowy); tools/rust-lint-coverage.mjs (nowy); tools/rust-lint-coverage.test.mjs (nowy); rust-port/client/tests/{advance_turn_cpu_snapshot,empty_map_frame_rejection,engine_bridge_renderer,save_load_client}.rs (rustfmt + usunięty nieużywany import BridgeRequest w dwóch plikach); src-tauri/src/lib.rs (+7 linii: #[allow(clippy::incompatible_msrv)] na module bridge); runs/…/00-dispatch.md.
- Poza allowlistą: brak. Nietknięte: gra/, rust-engine.yml, rust-renderer.yml, tauri-windows.yml, frontend-v2.yml, Cargo.toml i Cargo.lock, src-tauri/src/gpu3d/**, src-tauri/src/render_payload.rs, rust-port/engine/**.
- git diff --check: czysto.

TESTY (świeży worktree wykonany na 7a9ea044f, toolchain cargo 1.100.1 = stable z CI; target prywatny; worktree i target usunięte na końcu):
- Strażnik, testy: node --test tools/rust-lint-coverage.test.mjs → 13 pass, 0 fail (node v22.24.0).
- Strażnik na commicie: rc 0; OK 6 (client, engine, i18n, renderer, view-model, src-tauri), WYJATEK 1 (spike-gpu-embed), BRAK 0.
- Strażnik na BAZIE d2dfefdb9 (ten sam skrypt): rc 1; BRAK 3 (client, view-model, src-tauri). Czerwień potwierdzona.
- Strażnik z dodanym sztucznym crate rust-port/sztuczny/Cargo.toml (git add -N w worktree): rc 1; BRAK rust-port/sztuczny. Czerwień potwierdzona. Dodanie wycofane.
- cargo fmt --all -- --check (1.100.1 i 1.97.0): view-model rc 0; client rc 0; src-tauri rc 0. Na BAZIE: view-model rc 0; client rc 1 (2 pliki: advance_turn_cpu_snapshot.rs:29, empty_map_frame_rejection.rs:1); src-tauri rc 1 (te same 2 diffy w rust-port/client/tests, bo cargo fmt --all obejmuje testy client przez #[path]/zależności).
- cargo clippy --locked --all-targets -- -D warnings (1.100.1): view-model rc 0 (baza rc 0); client rc 0 (baza rc 101: unused import BridgeRequest w tests/save_load_client.rs:17 i tests/engine_bridge_renderer.rs:23); src-tauri, cechy domyślne, rc 0 (baza rc 101: incompatible_msrv, rust-port/engine/src/bridge.rs:34).
- cargo clippy --locked --all-targets --features gpu3d -- -D warnings: src-tauri rc 0. Baza: ten sam błąd MSRV, przerwane. W src/gpu3d/** i render_payload.rs brak ostrzeżeń.
- Mutacje, pliki przywrócone i sprawdzone cmp:
  - M0: usunięcie #[allow(clippy::incompatible_msrv)] → rc 101, "current MSRV is 1.77.2 but this item is stable since 1.95.0". Allow jest konieczny, a nie kosmetyczny.
  - M1: probe clippy::len_zero w src-tauri/src/gpu3d/mod.rs, --features gpu3d → rc 101. Lint gpu3d jest realnie sprawdzany.
  - M2: ten sam probe w src-tauri/src/lib.rs, cechy domyślne → rc 101. Lint domyślny jest realnie sprawdzany.
- cargo test --locked --no-fail-fast: client rc 0, 54 passed, 0 failed; src-tauri rc 0, 24 passed, 0 failed.
- actionlint: rust-lint.yml, rust-engine.yml, rust-renderer.yml → rc 0.
- npm ci i npm run build w src-tauri/frontend-v2 → rc 0 (wymagane przez generate_context!).
- Raport Operatora 10-operator-r1.md: tabela PRZED/PO (rc fmt i clippy, liczby diffów i błędów, miejsca w CI) zgodna z moimi pomiarami dla view-model, client i src-tauri (domyślne i gpu3d). Czasów nie porównywałem; Operator sam zaznacza szum 25–50 %, więc nie są to kryteria.
- Trailery: 1228c2ac0, 05482f15f i 7a9ea044f mają Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session.

ZGODNOŚĆ Z KRYTERIAMI:
- K1 (tabela 7 crate'ów PRZED/PO z kodami wyjścia i miejscem w CI): zgodna z pomiarami. Spike-gpu-embed rc 0 już przed zmianą.
- K2 (rust-lint.yml, fmt + clippy -D warnings, --locked, bez dublowania istniejących kontroli): spełnione. Zadania view-model, client, src-tauri; krok gpu3d; apt zgodny z listą z tools/cloud-setup.sh (podzbiór potrzebny do kompilacji). Wyzwalacze obejmują path-deps: engine, i18n, renderer, view-model, client, src-tauri, **/Cargo.toml, tools/rust-lint-coverage*.mjs.
- K3 (spike-gpu-embed): git grep poza dyspozycje/ nie pokazuje odwołań z Cargo.toml, kodu ani workflow poza własnym katalogiem i strażnikiem. Wpis to jawny wyjątek z powodem; crate nie usunięty. Spełnione.
- K4 (strażnik i test, czerwień na bazie i po sztucznym crate): spełnione (patrz TESTY).
- K5 (naruszenia): client naprawiony minimalnie, zero zmian zachowania, testy zielone. src-tauri: brak naruszeń fmt i clippy w gpu3d/** i render_payload.rs, więc wyjątek CI nie jest potrzebny. MSRV wyciszony wąsko, na poziomie modułu (patrz N1).
- K6 (przebieg CI na gałęzi): NIE WYKONANO (wymaga push przez dział).

NOTY (bez wymogu naprawy przed Final Control):
- N1. src-tauri/src/lib.rs:9-16. #[allow(clippy::incompatible_msrv)] wycisza realną niezgodność: src-tauri/Cargo.toml:5 deklaruje rust-version = "1.77.2", a rust-port/engine/src/bridge.rs:34 używa AtomicU64::try_update (stabilne od 1.95) i jest włączone przez #[path]. Zakres jest wąski (moduł, nie crate, bez #![allow], bez wyciszenia w CI), więc mieści się w K5. Jednak ten allow jest jedynym mechanizmem, który wykrywa taką niezgodność, a żaden job nie buduje src-tauri na 1.77.2. Trwała decyzja (compare_exchange w engine albo podniesienie rust-version) zostaje po stronie właściciela zgodnie z BLOKADĄ 2 Operatora. Warto to odnotować w raporcie integracyjnym.
- N2. Wyjątek spike-gpu-embed: zasadny, ale włączenie do CI to decyzja właściciela (BLOKADA 3 Operatora). Nic do naprawy.
- N3. Commit 23961145d (dispatch, poza kodem tematu) ma trailer Co-Authored-By: Claude <noreply@anthropic.com>, a nie wytyczną Haiku 5.5. Nie wpływa na werdykt.

BLOKADY: brak blokad technicznych. K6 (CI na GitHubie) nie wykonany, zgodnie z kontraktem.

RUNDY: 1/5

NASTĘPNY KROK: Final Control R1 z tym samym ID (weryfikacja raportów 10-operator-r1 i 11-evaluator-r1 względem 7a9ea044f). Integracja i push wyłącznie po READY_FOR_DEPLOY i osobnej autoryzacji. Uruchomienie CI na gałęzi przez dział (K6).

DEPLOY/PUSH: NIE WYKONANO
