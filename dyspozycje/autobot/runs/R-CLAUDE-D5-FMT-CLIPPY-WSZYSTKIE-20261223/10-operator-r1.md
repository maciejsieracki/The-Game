# 10-operator-r1 — R-CLAUDE-D5-FMT-CLIPPY-WSZYSTKIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FMT-CLIPPY-WSZYSTKIE-20261223
GOAL: Każdy utrzymywany crate w repo ma w CI kontrolę fmt i clippy z -D warnings; nowy crate bez tej kontroli daje czerwone CI.
ZMIANY/COMMIT: branch claude-wip/d5-fmt-clippy, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-fmt-clippy, HEAD 7a9ea044fa4c3d0de74061771ca38920b426984d (baza 23961145d)
- 1228c2ac0 — rustfmt: rust-port/client/tests/advance_turn_cpu_snapshot.rs, rust-port/client/tests/empty_map_frame_rejection.rs (zero zmian zachowania)
- 05482f15f — clippy: rust-port/client/tests/save_load_client.rs, rust-port/client/tests/engine_bridge_renderer.rs (usunięty nieużywany import BridgeRequest); src-tauri/src/lib.rs (#[allow(clippy::incompatible_msrv)] na module bridge, patrz BLOKADY 2)
- 7a9ea044f — nowe: .github/workflows/rust-lint.yml (zadania view-model, client, src-tauri, coverage-guard); tools/rust-lint-coverage.mjs; tools/rust-lint-coverage.test.mjs
- Nie zmieniano: gra/, rust-engine.yml, rust-renderer.yml, tauri-windows.yml, frontend-v2.yml, Cargo.toml/Cargo.lock, src-tauri/src/gpu3d/**, src-tauri/src/render_payload.rs, rust-port/engine/**
- Raport: runs/R-CLAUDE-D5-FMT-CLIPPY-WSZYSTKIE-20261223/10-operator-r1.md (nie zacommitowany)

## K1 — tabela 7 crate'ów PRZED/PO

Toolchain pomiaru: cargo 1.100.1 (stable z CI; zainstalowany przez rustup z profilem minimal + rustfmt + clippy, domyślny toolchain stable 1.97.0 nieruszony). Komendy: `cargo +1.100.1 fmt --all -- --check` i `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`, zimny target per crate (CARGO_INCREMENTAL=0, bez debug info). Pomiar w tych samych warunkach (4 rdzenie współdzielone z innymi tematami).

| crate | kontrola w CI PRZED (plik:linia) | fmt PRZED rc (diffy) | clippy PRZED rc (błędy) | fmt PO rc | clippy PO rc | kontrola w CI PO |
|---|---|---|---|---|---|---|
| rust-port/engine | rust-engine.yml fmt L71, clippy L83 (linux), L193 (windows) | 0 (0) | 0 (0) | 0 | 0 | bez zmian |
| rust-port/i18n | rust-engine.yml fmt L119, clippy L126 | 0 (0) | 0 (0) | 0 | 0 | bez zmian |
| rust-port/renderer | rust-renderer.yml fmt L69, clippy L72 i L75 (gpu) | 0 (0) | 0 (0) | 0 | 0 | bez zmian |
| rust-port/view-model | brak | 0 (0) | 0 (0) | 0 | 0 | rust-lint.yml L81 fmt, L84 clippy |
| rust-port/client | brak | 1 (2 pliki: advance_turn_cpu_snapshot.rs:29, empty_map_frame_rejection.rs:1) | 101 (2 błędy: unused import BridgeRequest, tests/save_load_client.rs:17:47 i tests/engine_bridge_renderer.rs:23:47) | 0 | 0 | rust-lint.yml L108 fmt, L111 clippy |
| rust-port/spike-gpu-embed | brak (wyjątek w strażniku) | 0 (0) | 0 (0) | 0 | 0 | brak — jawny wyjątek, patrz BLOKADY 3 |
| src-tauri | brak | 1 (2 diffy, oba w rust-port/client: cargo fmt --all obejmuje zależności path) | 101 (1 błąd: incompatible_msrv, rust-port/engine/src/bridge.rs:34:10, włączony przez #[path] w src-tauri/src/lib.rs:8) | 0 | 0 (cechy domyślne) ; 0 (feature gpu3d) | rust-lint.yml L158 fmt, L161 clippy, L166 clippy gpu3d |

Czasy (wall s / user s), PRZED → PO:
- engine: 240.3 / 242.7 → 226.2 / 214.5
- i18n: 9.7 / 5.9 → 7.2 / 5.7
- renderer: 65.1 / 51.5 → 44.4 / 40.8
- view-model: 15.3 / 14.0 → 9.1 / 11.6
- client: 82.0 / 78.1 → 62.4 / 68.2 (PRZED przerwane na błędach testów, nieporównywalne 1:1)
- spike-gpu-embed: 144.8 / 219.1 → 220.1 / 228.6 (czas wall zależny od obciążenia; rc bez zmian)
- src-tauri: 112.9 / 201.2 → 342.3 / 252.6 (PRZED przerwane na błędzie lib, PO pełny przebieg; nieporównywalne 1:1)
Uwaga o szumie: czasy wall różnią się między przebiegami o 25–50 %, bo inne tematy dzielą 4 rdzenie. CPU (user) też jest zaszumione. Wniosek o kosztach bierz z rzędu wielkości, nie z dokładnych liczb.

Dodatkowo src-tauri z cechą gpu3d (PRZED, bez -D warnings, żeby zobaczyć wszystkie ostrzeżenia): jedyne ostrzeżenie to ten sam incompatible_msrv (bridge.rs:34:10). Zero ostrzeżeń w src/gpu3d/** i w src/render_payload.rs, w obu wariantach cech. Fmt tych plików: 0 diffów. Zatem K5 nie wymaga żadnego wyjątku dla gpu3d/render_payload.

Dla spike-gpu-embed: fmt rc 0 i clippy rc 0 już PRZED zmianami, więc wyjątek w strażniku dotyczy zakresu CI, nie stanu kodu.

## K2 — rust-lint.yml

Nowy plik .github/workflows/rust-lint.yml, zadania: coverage-guard, view-model, client, src-tauri. Wyzwalacze (push i pull_request): rust-port/engine/**, rust-port/i18n/**, rust-port/renderer/**, rust-port/view-model/**, rust-port/client/**, src-tauri/**, **/Cargo.toml, tools/rust-lint-coverage*.mjs, .github/workflows/rust-lint.yml.
- src-tauri: biblioteki systemowe z listy tools/cloud-setup.sh (libwebkit2gtk-4.1-dev, libssl-dev, librsvg2-dev, libayatana-appindicator3-dev, libxdo-dev, build-essential, file), npm ci + npm run build w src-tauri/frontend-v2 (generate_context! wymaga frontendDist = frontend-v2/dist), potem fmt, clippy -D warnings, clippy --features gpu3d -D warnings (cecha wyłączona domyślnie, bez tego kroku gpu3d nie byłby lintowany wcale).
- Engine, i18n, renderer nie są dublowane; rust-engine.yml i rust-renderer.yml nietknięte.
- actionlint: rust-lint.yml, rust-engine.yml, rust-renderer.yml → rc 0. Pierwsza wersja miała nazwę z dwukropkiem bez cudzysłowu (błąd YAML), poprawiona.
- Lokalnie odtworzone bramki zadań (ta sama kolejność, toolchain 1.100.1), wszystkie rc 0. Zadania CI NIE uruchomione na GitHubie (K6).

## K3 — spike-gpu-embed

Sprawdzenie użycia: w kodzie repo nic nie zależy od rust-port/spike-gpu-embed (grep po Cargo.toml i kodzie: tylko samo ścieżki własne i [workspace]). Nie ma go w żadnym workflow. Odwołania są tylko w dokumentach dyspozycji (dyspozycje/…, RR-T1). Ostatni commit dotykający katalogu: 33de3426a z 2026-12-22 (merge). Dowodu porzucenia nie ma, więc nie deklaruję go „porzuconym”. Wpisany jako jawny wyjątek z powodem w tools/rust-lint-coverage.mjs. Nie usunięto go, nie zmieniono.

## K4 — strażnik

tools/rust-lint-coverage.mjs: każdy śledzony Cargo.toml (git ls-files, poza gra*) musi mieć w JEDNYM zadaniu workflow `cargo fmt` i `cargo clippy … -D warnings` w swoim katalogu (working-directory kroku/zadania lub --manifest-path), albo wyjątek z powodem. Nieaktualny wyjątek (bez śledzonego Cargo.toml) też czerwieni.

Testy: node --test tools/rust-lint-coverage.test.mjs → 13 pass, 0 fail (w tym test CLI na prawdziwym repo).

Pokazanie czerwieni:
- BAZA 23961145d (klon testowy): rc 1; BRAK: rust-port/client, rust-port/view-model, src-tauri (pokryte 3, wyjątki 1).
- Sztuczny crate w kopii (rust-port/sztuczny/Cargo.toml dodany i zacommitowany w klonie testowym): rc 1; BRAK: rust-port/sztuczny.
- Usunięcie -D warnings z clippy w kopii: rc 1; BRAK: rust-port/client, rust-port/view-model.
- HEAD 7a9ea044f (worktree): rc 0; pokryte 6, wyjątki 1 (spike), brak 0, nieaktualne 0.

Klony testowe usunięte po pomiarach. Repo tematu nie zostało zmienione poza commitami wymienionymi wyżej.

## K5 — naruszenia

- rust-port/client: fmt (2 pliki) i clippy (unused import x2) naprawione minimalnie. Zachowanie bez zmian, testy zielone.
- src-tauri (fmt): 0 własnych diffów, dwa diffy były w client, naprawione przez poprawkę client.
- src-tauri (clippy): incompatible_msrv w rust-port/engine/src/bridge.rs:34:10 (AtomicU64::try_update, stabilne od 1.95) przy rust-version = 1.77.2. Wyciszone wąsko: #[allow(clippy::incompatible_msrv)] tylko na module bridge w src-tauri/src/lib.rs:8, bez #![allow] na crate. Patrz BLOKADY 2.
- src-tauri/src/gpu3d/** i src-tauri/src/render_payload.rs: zero naruszeń fmt i clippy w obu wariantach cech. Nie edytowano; nie ma czego wyciszać.

## K6 — przebieg CI na gałęzi

NIE WYKONANO (push i rerun przez dział po autoryzacji).

## Bramki i testy (dokładne wyniki)

- fmt: `cargo +1.100.1 fmt --all -- --check` w rust-port/client rc 0; w src-tauri rc 0. Wszystkie 7 crate'ów rc 0 po zmianach (tabela PO).
- clippy -D warnings, zimny target, --all-targets, --locked: client rc 0; src-tauri rc 0 (cechy domyślne) i rc 0 (--features gpu3d); pozostałe 5 crate'ów rc 0 (tabela PO).
- cargo test --locked --no-fail-fast (crate'y ze zmianą kodu inną niż rustfmt): client rc 0 (wszystkie binarki ok, m.in. 7, 33, 13, 40 testów w kolejnych binarkach); src-tauri rc 0 (lib: 24 passed, 0 failed).
- Strażnik: node --test … → 13/13 pass; node tools/rust-lint-coverage.mjs na HEAD → rc 0.
- actionlint (/usr/local/bin/actionlint): rust-lint.yml, rust-engine.yml, rust-renderer.yml → rc 0.
- git diff --check (staged i przed commitem): czysto.
- frontend: npm ci + npm run build w src-tauri/frontend-v2 → rc 0 (potrzebne do generate_context!; dist/ i node_modules są ignorowane przez git).
- Zamknięte: target CARGO_TARGET_DIR (.target w worktree) usunięty po każdej bramce; w worktree został tylko niezakomitowany raport.
- Nie uruchamiano natywnej aplikacji Tauri. Nie tworzono PR, nie pushowano, nie mergowano.

## BLOKADY / NOTATKI

1. K6: CI na GitHubie nie sprawdzone. Lokalne odtworzenie kroków zielone, ale różnice (toolchain stable z dtolnay zamiast 1.100.1, runner) mogą dać inne wyniki, szczególnie clippy. Tylko CI pokaże wynik.
2. MSRV (decyzja właściciela, nie blokuje zielonego CI): trwała poprawka leży poza allowlistą: rust-port/engine/src/bridge.rs:34 używa AtomicU64::try_update (stabilne od 1.95), a src-tauri deklaruje rust-version 1.77.2 i włącza ten plik przez #[path]. Dwie drogi: (a) w engine zamienić na pętlę compare_exchange (zero zmian zachowania), po czym usunąć allow z src-tauri/src/lib.rs; (b) podnieść rust-version src-tauri (to zmiana progu, wymaga decyzji). Do czasu decyzji allow zostaje i zawęża wyciszenie do jednego modułu.
3. spike-gpu-embed: wyjątek w strażniku (brak użycia w kodzie i CI). Decyzja właściciela, czy włączyć do CI. Kod jest czysty (fmt i clippy rc 0), więc koszt to ok. 4 min zimnego clippy.
4. Podpis commitów: w zleceniu podano linię „Co-Authored-By: Claude <noreply@anthropic.com>”. Zastosowano wytyczną atrybucji z systemu („Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>”) plus Claude-Session z tej samej wytycznej. Jeśli ma być dosłownie linia ze zlecenia, trzeba przepisać commity.
5. Toolchain 1.100.1 został dodany do lokalnego rustup (bez zmiany domyślnego). Pomiar 1.97.0 nie był wykonany.

## RUNDY

1/5

## NASTĘPNY KROK

Evaluator R1 (ten sam TEMAT, ta sama gałąź claude-wip/d5-fmt-clippy, HEAD 7a9ea044f). Potem Final Control. Integracja i push tylko po READY_FOR_DEPLOY i osobnej autoryzacji; uruchomienie CI na gałęzi przez dział (K6).

## DEPLOY/PUSH

NIE WYKONANO
