# 15-evaluator-r2 — R-CLAUDE-D5-MSRV-DEKLARACJA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MSRV-DEKLARACJA-20261223
GOAL: Każdy crate deklaruje najniższą wersję Rust, na której naprawdę się buduje, i CI wykrywa, gdy kod zacznie wymagać nowszej.
ZMIANY/COMMIT: ocenisany commit `ba2da058cb0e75b7e18ac28834cdc2223c6cd652` (gałąź `claude-wip/d5-msrv`; kod rundy 2 w `691c4726b`, raport operatora w `ba2da058c`). Baza z dispatchu: `570ff363b`. Ewaluator nie zmienił kodu, nie commitował, nie pushował. Ten raport jest jedynym nowym plikiem w worktree (niezacommitowany). Worktree ewaluatora (`eval-MSRV-DEKLARACJA-20261223-r2`) usunięty po bramkach.
TESTY: patrz sekcja „Pomiary ewaluatora” niżej (wszystkie komendy z własnego świeżego worktree na `ba2da058c`, z własnym `CARGO_TARGET_DIR`, usuniętym po pracy).
BLOKADY: (1) K7 (przebieg CI na gałęzi) NIE WYKONANO — po pushu przez dział, zgodnie z dispatchem. (2) Windows nie zmierzony (brak środowiska). (3) Aplikacja Tauri nie uruchamiana (zakaz z dispatchu). Brak blokad wykonawczych bramek.
RUNDY: 2/5
NASTĘPNY KROK: Obrona (runda 3) usuwa ustalenie 1 i rozstrzyga ustalenie 2 przed Final Control; po zmianie ten sam ID i ta sama gałąź.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt

Wszystkie bramki z dispatchu są zielone na zmierzonym commicie: MSRV 1.88.0 dla engine, src-tauri (domyślne i gpu3d), client, view-model, i18n, renderer (cpu i gpu), clippy stable `-D warnings` dla wszystkich tych crate'ów, strażnik spójności, actionlint, `git diff --check`, testy strażnika, mutacje K5 i D4. Allowlista jest zachowana (18 plików, wszystkie w zakresie, z rozszerzeniem D2 wyłącznie o trzy linie `manual_is_multiple_of`).

Są dwa ustalenia do obsługi przed Final Control. Pierwsze jest realną wadą w zakresie GOAL („każdy crate”). Drugie jest odchyleniem od dispatchu w trailerze commitu.

## Ustalenia

1. `rust-port/spike-gpu-embed/Cargo.toml:6` deklaruje `rust-version = "1.87"`, a crate na tej wersji się nie buduje. Zmierzone: `cargo +1.87.0 check --locked` w tym katalogu kończy się błędem „rustc 1.87.0 is not supported … darling@0.24.1 requires rustc 1.88.0” (lock spike zawiera darling 0.24.1). `cargo +1.88.0 check --locked` przechodzi (exit 0). Dispatch wymienia spike wśród crate'ów deklarujących 1.87 (WYZWALACZ), a GOAL i K1 mówią o „każdym crate” i „crate'ach portu”. Spike jest wyłączony z `CRATE_DIRS` w `tools/msrv-spojnosc.mjs` (komentarz „Scope”), więc strażnik jest zielony mimo fałszywej deklaracji. Operator oznaczył to jako poza zakresem (r1 pkt 3, r2 pkt 3), ale to rozstrzygnięcie nie jest zapisane w dispatchu. Ustalenie istnieje przed tą zmianą (1.87 było w drzewie wcześniej), ale mieści się w GOAL. Oczekiwana poprawka: w `rust-port/spike-gpu-embed/Cargo.toml` linia 6 na `rust-version = "1.88"`; w `tools/msrv-spojnosc.mjs` dodać `'rust-port/spike-gpu-embed'` do `CRATE_DIRS` i zaktualizować komentarz „Scope”; w `tools/msrv-spojnosc.test.mjs` fixture już obejmuje `CRATE_DIRS`, więc test powinien przejść bez zmian. Alternatywa, jeśli dział chce spike poza zakresem: jawna decyzja właściciela zapisana w dispatchu i komentarzu strażnika (wtedy bez zmiany wartości), a nie samo wyłączenie z cichą deklaracją 1.87.

2. Trailer commitów `691c4726b` i `ba2da058c` ma `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` (plus `Claude-Session`). Dispatch, sekcja „DOPISEK DZIAŁU D5”, punkt D5, wymaga dla nowych commitów wyłącznie `Co-Authored-By: Claude <noreply@anthropic.com>`. Commity `6f409a35b`, `b68ce1cd2`, `12da4d134`, `a5956943d` mają wariant z dispatchu. Operator zgłosił konflikt z systemową wskazówką atrybucji (r2, „Odchylenia” pkt 1) i zostawił decyzję orkiestratorowi. To nie jest defekt kodu. Gałąź nie jest wypchnięta, więc decyzja może zmienić trailer przed integracją (amend własnych, nieopublikowanych commitów rundy 2). Wymagana decyzja: wybór wariantu trailera przez dział/orkiestrator, z odnotowaniem w raporcie Final Control.

## Pomiary ewaluatora (świeży worktree na `ba2da058c`)

Zmienne: `CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0`, własny `CARGO_TARGET_DIR` w scratchpad.

| Bramka | Komenda | Wynik |
|---|---|---|
| MSRV engine | `cargo +1.88.0 check --locked` (rust-port/engine) | exit 0 |
| MSRV engine, bridge | `cargo +1.88.0 check --locked --test bridge_contract` | exit 0 |
| Testy bridge (1.88) | `cargo +1.88.0 test --locked --test bridge_contract` | 47/47 ok (3m21s wall) |
| Testy generacji sesji (1.88) | `cargo +1.88.0 test --locked --test bridge_contract session_generation` | 5 ok (w tym 3 nowe z `bridge::session_generation_tests`) |
| Engine all-targets (1.88) | `cargo +1.88.0 check --locked --all-targets` | FAIL tylko w `tests/p6_forced_war_g2.rs:151` (E0716); żaden inny target nie pada. Zgodne z D3 |
| MSRV src-tauri | `cargo +1.88.0 check --locked` | exit 0 (1m48s) |
| MSRV src-tauri gpu3d | `cargo +1.88.0 check --locked --features gpu3d` | exit 0 (27s) |
| MSRV client, view-model, i18n | `cargo +1.88.0 check --locked` w każdym | exit 0 |
| MSRV renderer | `cargo +1.88.0 check --locked` oraz `--features gpu` | exit 0 oba |
| Clippy stable | `cargo clippy --locked --all-targets -- -D warnings`: engine, client, view-model, i18n, renderer (cpu), src-tauri (domyślne) | exit 0 każdy |
| Clippy stable | renderer `--features gpu`; src-tauri `--features gpu3d` (ta sama forma) | exit 0 |
| Testy client, view-model | `cargo test --locked` | exit 0 |
| Testy src-tauri | `cargo test --locked --features gpu3d -- render_payload input_calls_are_counted_and_traced` | exit 0; 4 ok (`frontend_fixtures_match_encoder`, testy fog, `gpu3d::tests::input_calls_are_counted_and_traced`) |
| Równoważność K6 | program na 1.95.0: `try_update` vs `fetch_update` dla startów 0, 1, 41, MAX-2, MAX-1, MAX, po 4 wywołania | identyczne Ok/Err i stan |
| Strażnik | `node --test tools/msrv-spojnosc.test.mjs`; `node tools/msrv-spojnosc.mjs` | 11/11; exit 0 (6 crate'ów, 2 workflowy na 1.88) |
| actionlint | `actionlint msrv.yml rust-renderer.yml` | exit 0 |
| Diff | `git diff --check 570ff363b..HEAD` | czysto |
| i18n nowy kod | `tools/i18n/check-new-code-en.mjs --base 570ff363b --head HEAD --mode error` | 0 trafień (490 linii, 8 plików) |
| Inne narzędzia | `cargo-locked-check` (0 naruszeń, 12 workflow, 47 komend); `cargo-lock-wersje` (0 rozjazdów); `rust-lint-coverage` (pokryte=6, wyjątek=1 spike) | exit 0 |

Mutacje (cofnięte przez kopię pliku; worktree ewaluatora usunięty):
- B: usunięcie `rust-version` z `rust-port/client/Cargo.toml` → strażnik exit 1 („[package] has no rust-version (expected "1.88")”). Wykryte.
- D4: `ordered-float` 5.5.1 w `src-tauri/Cargo.lock` → `cargo +1.88.0 check --locked --features gpu3d` exit 101 („ordered-float@5.5.1 requires rustc 1.90”); cechy domyślne nadal przechodzą (exit 0). Wykrywa wyłącznie job gpu3d, zgodnie z D4.
- A: przywrócenie `try_update` w `rust-port/engine/src/bridge.rs` → `cargo +1.88.0 check --locked --test bridge_contract` exit 101, E0658 `atomic_try_update`. Wykryte.

## Zakres diffu (allowlista)

Zmienione: `.github/workflows/msrv.yml` (nowy), `.github/workflows/rust-renderer.yml` (nazwa jobu i pin 1.88.0), `rust-port/{client,i18n,view-model}/Cargo.toml` (wyłącznie `rust-version`), `rust-port/renderer/Cargo.toml` i `rust-port/engine/Cargo.toml` (`rust-version` i komentarz), `rust-port/engine/src/bridge.rs` (delegacja do `next_session_generation` z `fetch_update`, komentarz po angielsku, 3 testy), `src-tauri/Cargo.toml` (`rust-version`), `src-tauri/Cargo.lock` (wyłącznie wpis `ordered-float` 5.4.0), `src-tauri/src/lib.rs` (zdjęte wyciszenie `incompatible_msrv`), `src-tauri/src/render_payload.rs` i `src-tauri/src/gpu3d/mod.rs` (dokładnie 3 linie `manual_is_multiple_of` → `is_multiple_of`, zachowanie identyczne: `usize`/`u64`, `!x.is_multiple_of(2)` ≡ `x % 2 != 0`, `count.is_multiple_of(100)` ≡ `count % 100 == 0`), `tools/msrv-spojnosc.mjs` i `.test.mjs` (nowe), raporty w `runs/`. Brak zmian w `gra/`, `rust-engine.yml`, frontendzie. Brak `#[allow(clippy::incompatible_msrv)]` w repo (sprawdzone grep).

## Uwagi bez ustaleń

- Deklaracja `rust-version = "1.88"` w engine obejmuje bibliotekę i `bridge_contract`. Test `p6_forced_war_g2` nie kompiluje się na 1.88 (E0716, jedyny padający target). Wyłączenie zapisane w D3 i w komentarzu `msrv.yml`. Akceptowalne, ale deklaracja dla całego crate'a jest węższa niż wskazuje pole `rust-version`.
- Testy generacji sesji uruchamiają się w celu `bridge_contract` (bridge.rs jest włączany przez `#[path]`), nie w bibliotece `civ-engine`. To poprawne, ale `cargo test --lib session_generation` pokazuje 0 testów.
- Pierwsza runda 1 wskazywała liczbę 11 workflowów i 42 komend w `cargo-locked-check`; obecnie 12 i 47 (msrv.yml dodany w `b68ce1cd2`). Nie wpływa na werdykt.
- Pomiar 1.87 dla src-tauri: błąd pierwszej dependency to `darling@0.24.1 requires rustc 1.88.0` (zgodnie z r1); cargo odrzuca też workspace'owe crate'y z `rust-version = 1.88`. Wniosek o 1.88 jako najniższej wspólnej wersji jest poprawny.
- K7 i Windows: poza tym ewaluacją, zgodnie z dispatchem.
