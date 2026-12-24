# 10-operator-r1 — R-CLAUDE-D5-MSRV-DEKLARACJA-20261223

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MSRV-DEKLARACJA-20261223
GOAL: Każdy crate deklaruje najniższą wersję Rust, na której naprawdę się buduje, i CI wykrywa, gdy kod zacznie wymagać nowszej.
ZMIANY/COMMIT: commit kodu `b68ce1cd2` na gałęzi `claude-wip/d5-msrv` (baza dispatchu `6f409a35b`, wyjściowa `570ff363b`). Commit raportu: patrz SHA w polu `commit` wyniku. Worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-msrv`. Nie pushowano, nie tworzono PR, `gra/` nietknięte.
TESTY: patrz sekcja „Bramki” niżej.
BLOKADY: (1) K2 niespełnione: `clippy -D warnings` na stable dla src-tauri pada na 3 liniach spoza allowlisty (sekcja „Decyzja wymagana”). (2) K7 (przebieg CI) NIE WYKONANO — po pushu przez dział. (3) Windows nie zmierzony lokalnie (brak środowiska Windows).
RUNDY: 1/5
NASTĘPNY KROK: decyzja właściciela w sprawie 3 linii clippy w src-tauri (rozszerzenie allowlisty albo odłożenie K2). Potem runda 2 (Evaluator).
DEPLOY/PUSH: NIE WYKONANO

## Wynik w skrócie

- Wspólna MSRV portu = **1.88** (nie 1.87). Powód: src-tauri (także bez gpu3d) nie buduje się na 1.87 — `darling 0.24.1`, `darling_core`, `darling_macro`, `plist 1.10.1`, `time 0.3.55` (+ `time-core`, `time-macros`) wymagają 1.88.0, a `icu_collections`, `icu_locale_core`, `icu_normalizer`, `icu_properties`, `icu_*` 2.3.0 wymagają 1.88. Zgodnie z K1 („przyjmij najniższą zmierzoną i opisz pakiet”) przyjęto 1.88.
- Feature `gpu3d` dodatkowo wymuszał `ordered-float 5.5.1` (rustc 1.90), przez `wgpu-hal 30.0.2` (`wgpu-hal` przyjmuje `ordered-float >=3, <6`). Zamiast podnosić MSRV do 1.90, przypięto `ordered-float 5.4.0` w `src-tauri/Cargo.lock` (ta sama wersja jest już w locku renderera). Zmiana tylko w locku, format lockfile v3 zachowany.
- `AtomicU64::try_update` (stabilne dopiero w **1.95.0**; zweryfikowane: 1.94 → E0658, 1.95 → OK) zastąpione `fetch_update` (stabilne od 1.45). Równoważność potwierdzona programem na 1.95: identyczne `Ok`/`Err` także przy przepełnieniu. Logika wydzielona do `next_session_generation(&AtomicU64)`, dodane 3 testy: monotoniczność, ostatnia reprezentowalna wartość, przepełnienie bez zawinięcia.
- Wyciszenie `#[allow(clippy::incompatible_msrv)]` w `src-tauri/src/lib.rs` zdjęte.
- Nowy strażnik `tools/msrv-spojnosc.mjs` (+ `tools/msrv-spojnosc.test.mjs`, 11 testów) — wzorowany na `tools/cargo-lock-wersje.mjs`: sprawdza `rust-version` w `[package]` sześciu crate'ów i numeryczne piny `dtolnay/rust-toolchain@…` w `msrv.yml` i `rust-renderer.yml`.
- Nowy job MSRV `.github/workflows/msrv.yml` (toolchain 1.88.0): strażnik deklaracji (`node --test` + skrypt na repo), `civ-engine` (`cargo check --locked` oraz `--test bridge_contract`), `civ-desktop` (`cargo check --locked` oraz `--features gpu3d`, po zbudowaniu `frontend-v2/dist`), `civ-client`/`civ-view-model`/`civ-i18n` (matrix, `cargo check --locked`). Job `msrv` w `rust-renderer.yml` przypięty z 1.87.0 do 1.88.0.

## Decyzja wymagana (K2)

`cargo clippy --locked --all-targets -- -D warnings` na stable (rustc/clippy 1.97.0) dla `src-tauri` pada na trzech miejscach, które ten temat nie zmienia, a które leżą poza allowlistą. Lint: `clippy::manual_is_multiple_of` (wymaga `is_multiple_of`, stabilne od 1.87):

- `src-tauri/src/render_payload.rs:282` — `if map.terrain.runs.len() % 2 != 0 {` (default i gpu3d)
- `src-tauri/src/render_payload.rs:399` — `if frame.fog.len() % 2 != 0 {` (default i gpu3d)
- `src-tauri/src/gpu3d/mod.rs:471` — `count <= 20 || count % 100 == 0` (tylko gpu3d)

Pomiar: z jedynym tym lintem przepuszczonym (`-A clippy::manual_is_multiple_of`) clippy `-D warnings` przechodzi z kodem 0 dla src-tauri (default i gpu3d), więc innych blokad nie ma. Lint nie jest skutkiem tego tematu (linie nietknięte, `git diff` ogranicza się do `lib.rs` w src-tauri). Propozycja poprawki (NIEprzetestowana, poza allowlistą): `!map.terrain.runs.len().is_multiple_of(2)`, `!frame.fog.len().is_multiple_of(2)`, `count.is_multiple_of(100)`.

Opcje dla właściciela: (a) dopisać `src-tauri/src/render_payload.rs` i `src-tauri/src/gpu3d/mod.rs` do allowlisty i wykonać poprawkę w rundzie 2; (b) odłożyć K2 dla src-tauri do osobnego tematu (clippy src-tauri pozostaje czerwone na stable, jak dotąd). Operator nie edytował tych plików.

## Tabela: crate → rust-version → CI → pomiar PRZED / PO

Pomiar: `cargo +<wersja> check --locked` (rustc 1.87.0 / 1.88.0 zainstalowane przez rustup), zmienne `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_*_DEBUG=0`, prywatny `CARGO_TARGET_DIR` w worktree (usunięty po bramkach). Czasy: rzeczywiste (wall) w sekundach/minutach; czas CPU (user) zmierzono tylko dla jednego przebiegu (engine 1.87: user 1m29,6s, real 1m12,9s). Warunki współdzielone z innymi tematami na 4 rdzeniach.

| crate | rust-version PRZED | rust-version PO | CI budujące (PRZED) | PRZED (1.87 / 1.88) | PO (1.88.0) |
|---|---|---|---|---|---|
| civ-engine | brak | **1.88** | rust-engine.yml (stable, Linux+Windows: testy, clippy, bench) | 1.87 `check` PASS (72 s); 1.87 `--all-targets` FAIL E0658 `try_update` (`src/bridge.rs:35`) | `check --locked` PASS; `check --locked --test bridge_contract` PASS; `cargo +1.88.0 test --locked --test bridge_contract` 47/47 PASS; `--all-targets` FAIL E0716 `tests/p6_forced_war_g2.rs:151` (test poza bramką MSRV, patrz uwagi) |
| civ-desktop (src-tauri) | 1.77.2 | **1.88** | rust-lint.yml (stable, fmt/clippy default+gpu3d), tauri-windows-check.yml (stable, Windows), tauri-gpu3d.yml (stable) | 1.87 default FAIL (rustc 1.87 nieobsługiwany: darling 0.24.1, icu 2.3.0 wymagają 1.88.0); 1.87 gpu3d FAIL tak samo; 1.88 default FAIL E0658 `try_update` (`bridge.rs:35`, 174 s) | 1.88 default PASS (1 s, po przebudowie locka); 1.88 `--features gpu3d` PASS (78 s) |
| civ-client | 1.87 | **1.88** | rust-lint.yml (stable) | 1.87 PASS (57 s) | 1.88 PASS (58 s); `cargo test --locked` stable 191/191 |
| civ-view-model | 1.87 | **1.88** | rust-lint.yml (stable) | 1.87 PASS (10 s) | 1.88 PASS (10 s); `cargo test --locked` stable 130/130 |
| civ-i18n | 1.87 | **1.88** | rust-engine.yml (job i18n, stable) | 1.87 PASS (4 s) | 1.88 PASS (7 s) |
| civ-renderer | 1.87 | **1.88** | rust-renderer.yml (linux: stable; msrv: 1.87.0) | 1.87 PASS cpu (17 s), `--features gpu` PASS (39 s) | 1.88 PASS cpu (15 s), gpu (38 s); pin w msrv job 1.88.0 |
| spike-gpu-embed | 1.87 (niezmieniany) | 1.87 | brak (CI go nie buduje) | nie mierzony | poza zakresem, patrz uwagi |

Najwyższe `rust-version` zależności zewnętrznej (z `cargo metadata --locked`): PRZED — engine 1.71, client 1.85 (kurbo, svgtypes, resvg/usvg 1.85.0), i18n 1.83 (zerovec), renderer 1.85, view-model 1.71, src-tauri 1.88.0 (darling, plist, time, icu_*). PO — src-tauri 1.88 (ordered-float 5.5.1 z 1.90 usunięte z locka).

Clippy `incompatible_msrv` (msrv 1.87, PRZED): engine — 4 miejsca: `src/bridge.rs:35` (try_update, 1.95), `tests/assets_manifest.rs:148`, `tests/p6_siege_tactics_inputs_terrain.rs:311`, `tests/p6_repin_unit_replace_data.rs:68` (`[T]::as_chunks`, 1.88); client — bridge.rs przez testy (1.95); view-model, i18n, renderer (cpu/gpu) — 0; src-tauri — tylko bridge.rs (wyciszone). PO (rust-version 1.88 w Cargo.toml, clippy stable `-D warnings`) — 0 trafień `incompatible_msrv` we wszystkich crate'ach; jedyne błędy src-tauri to lint `manual_is_multiple_of` opisany wyżej.

## Odchylenia od dispatchu i uwagi

1. **K1 — wspólna wersja 1.88 zamiast 1.87.** Powody: src-tauri wymusza 1.88 (darling/icu/time/plist), a K4 wymaga, by strażnik czerwienił crate z wersją „inną niż wspólna”. Dlatego client, i18n, view-model i renderer podniesiono z 1.87 do 1.88 (także pin w `rust-renderer.yml`). Alternatywa (1.87 dla czterech crate'ów, 1.88 tylko dla engine/src-tauri) wymagałaby zmiany strażnika na tabelę per crate — nie wybrano jej, ale może zostać zmieniona na żądanie właściciela.
2. **Bramka MSRV engine = `check --locked` + `--test bridge_contract`, nie `--all-targets`.** Pełne `--all-targets` na 1.88 pada na `tests/p6_forced_war_g2.rs:151` (E0716, borrow temporary) — plik testu poza allowlistą. `clippy --all-targets` na stable przechodzi, więc testy engine są sprawdzane przez rust-engine.yml. Plik `bridge.rs` (wrażliwy na MSRV) jest sprawdzany przez `--test bridge_contract` i przez build src-tauri.
3. **spike-gpu-embed** nie jest w K3 ani w strażniku (dispatch wymienia sześć crate'ów). Jego lock ma `darling 0.24.1` (1.88), więc deklaracja 1.87 jest niespójna z realnym drzewem. Nie zmieniano, nie mierzono — do rozstrzygnięcia osobno.
4. **Windows** nie zmierzono lokalnie. `tauri-windows-check.yml` (stable, `--locked`, default i gpu3d) dostanie zmianę locka (`ordered-float` 5.5.1 → 5.4.0, czysty Rust) — niezweryfikowane na Windows. `rust-engine.yml` Windows nie zmieniany.
5. **Trailer commitu:** użyto wyłącznie `Co-Authored-By: Claude <noreply@anthropic.com>` oraz `Claude-Session: …`, zgodnie z dispatchem („wyłącznie”). Systemowa wskazówka o atrybucji podawała inny wariant trailera; nie został użyty.
6. **Lock:** `src-tauri/Cargo.lock` zmieniony tylko dla `ordered-float` (wersja i checksum). Cargo 1.97 chciał przepisać format z v3 na v4 — przywrócono v3; `cargo +1.88.0 … --locked` przechodzi.
7. **Timeouty `msrv.yml`** (engine 20 min, src-tauri 30 min, libs 20 min, strażnik 10 min) są oparte na lokalnych przebiegach: src-tauri 1.88 default 174 s (zimny cache toolchainu), gpu3d +78 s, client 58 s. Komentarz w pliku opisuje margines.
8. **Mutacje (K5), cofnięte przez kopię pliku:** (A) ponowne `try_update` → `cargo +1.88.0 check --locked --test bridge_contract` w engine i `cargo +1.88.0 check --locked` w src-tauri — oba FAIL, `E0658 use of unstable library feature atomic_try_update`. (B) usunięty `rust-version` z `rust-port/client/Cargo.toml` → `node tools/msrv-spojnosc.mjs` kod 1: „[package] has no rust-version (expected "1.88")”. Po przywróceniu: strażnik kod 0, `cmp` potwierdził identyczność plików.
9. **Zakres K6:** testy monotoniczności i przepełnienia dodano jako `#[cfg(test)] mod session_generation_tests` w `rust-port/engine/src/bridge.rs` (plik w allowlistowanym `src`).

## Bramki

- `cargo fmt --all -- --check`: engine, src-tauri, client, view-model, i18n, renderer — PASS (6/6).
- `cargo clippy --locked --all-targets -- -D warnings` (stable 1.97.0): engine PASS; client PASS; view-model PASS; i18n PASS; renderer PASS (cpu i gpu); **src-tauri FAIL** (3 linie, patrz wyżej; po wyłączeniu jedynego lintu — PASS, default i gpu3d).
- `cargo test --locked --test bridge_contract`: stable 47/47 PASS; `cargo +1.88.0 test --locked --test bridge_contract` 47/47 PASS (w tym 3 nowe testy `session_generation_tests`).
- `cargo test --locked` (stable): client 191/191 PASS; view-model 130/130 PASS.
- `node --test tools/msrv-spojnosc.test.mjs`: 11/11 PASS; `node tools/msrv-spojnosc.mjs`: kod 0 (6 crate'ów, 2 workflowy na 1.88).
- `node --test tools/cargo-locked-check.test.mjs`: 18/18; `node tools/cargo-locked-check.mjs`: kod 0 (11 workflowów, 42 komendy cargo, 7 locków, 0 naruszeń).
- `node --test tools/rust-lint-coverage.test.mjs`: 13/13; `node tools/rust-lint-coverage.mjs`: kod 0 (6 pokrytych, 1 wyjątek: spike).
- `node --test tools/cargo-lock-wersje.test.mjs`: 9/9; `node tools/cargo-lock-wersje.mjs`: kod 0 (4 wspólne, 0 rozjazdów).
- `actionlint .github/workflows/msrv.yml .github/workflows/rust-renderer.yml`: kod 0.
- `node tools/i18n/check-new-code-en.mjs --base 6f409a35b --head b68ce1cd2 --mode error`: 0 trafień (479 dodanych linii, 6 plików).
- `git diff --check` (zakres commitu): czysto.
- Allowlista: zmienione tylko `.github/workflows/msrv.yml` (nowy), `.github/workflows/rust-renderer.yml`, `rust-port/{client,engine,i18n,renderer,view-model}/Cargo.toml` (rust-version i komentarz; blok GENERATED TEST TARGETS nietknięty), `rust-port/engine/src/bridge.rs`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, `src-tauri/src/lib.rs`, `tools/msrv-spojnosc.mjs`, `tools/msrv-spojnosc.test.mjs`, ten raport. Brak zmian w `gra/`, `rust-engine.yml`, frontendzie.
- `.target` (≈4,6 GB) usunięty po bramkach. `frontend-v2/dist` i `node_modules` zostają w worktree (ignorowane przez git).

## Co dalej

- K7 (CI na gałęzi po pushu przez dział): NIE WYKONANO. Oczekiwane wyniki do sprawdzenia po pushu: job `msrv` w `rust-renderer.yml` na 1.88.0 (gpu na lavapipe), nowy `msrv.yml`, oraz clippy src-tauri (czerwone do czasu rozstrzygnięcia punktu „Decyzja wymagana”).
- Decyzja właściciela: allowlista dla 3 linii clippy (opcja a) albo odłożenie K2 (opcja b). Przy opcji a Operator wykona poprawkę w rundzie 2 z tym samym ID.
