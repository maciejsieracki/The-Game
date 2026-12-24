# 14-operator-r2 — R-CLAUDE-D5-MSRV-DEKLARACJA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MSRV-DEKLARACJA-20261223
GOAL: Każdy crate deklaruje najniższą wersję Rust, na której naprawdę się buduje, i CI wykrywa, gdy kod zacznie wymagać nowszej.
ZMIANY/COMMIT: kod runda 2 — commit `691c4726b` na gałęzi `claude-wip/d5-msrv` (baza rundy: `a5956943d`; commit poprawki wykonany jako `--amend` własnego, nieopublikowanego commitu rundy 2, po poprawce komentarzy na angielski). Commit tego raportu: SHA w polu `commit` wyniku. Worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-msrv` zachowany. Allowlista rundy 2: `src-tauri/src/render_payload.rs` (2 linie), `src-tauri/src/gpu3d/mod.rs` (1 linia), `.github/workflows/msrv.yml` (tylko komentarze), raport. Brak zmian w `gra/`, `Cargo.lock` (locki bez zmian w rundzie 2), frontendzie, `rust-engine.yml`. Nie pushowano, nie tworzono PR, nie mergowano.
TESTY: patrz sekcja „Bramki rundy 2” niżej (komendy, kody wyjścia, wyniki).
BLOKADY: (1) K7 (przebieg CI na gałęzi) NIE WYKONANO — po pushu przez dział; nie jest powodem DECISION_REQUIRED. (2) Windows nie zmierzony lokalnie (brak środowiska Windows) — bez zmian względem rundy 1. (3) Rozbieżność trailera commitu z dispatchem — patrz „Odchylenia”, pkt 1; wymaga decyzji orkiestratora/Final Control, nie blokuje.
RUNDY: 2/5
NASTĘPNY KROK: Evaluator (runda 2) na commicie `691c4726b` + raport 14-operator-r2; następnie Final Control. Integracja i push wyłącznie po READY_FOR_DEPLOY i osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

## Zakres rundy 2 (ustalenia Final Control z rundy 1)

Rozstrzygnięcia działu D5 (dopisek w `00-dispatch.md`) wykonane 1:1:

- **D2 (K2, wariant a)** — zamiana `manual_is_multiple_of` na `is_multiple_of` (stabilne od 1.87), zachowanie bez zmian:
  - `src-tauri/src/render_payload.rs:282` — `if map.terrain.runs.len() % 2 != 0 {` → `if !map.terrain.runs.len().is_multiple_of(2) {`
  - `src-tauri/src/render_payload.rs:399` — `if frame.fog.len() % 2 != 0 {` → `if !frame.fog.len().is_multiple_of(2) {`
  - `src-tauri/src/gpu3d/mod.rs:471` — `count <= 20 || count % 100 == 0` → `count <= 20 || count.is_multiple_of(100)` (`count: u64`, zachowanie identyczne dla typów bez znaku).
  - Poza tymi trzema liniami w plikach nic nie zmieniono (`git diff HEAD~1 HEAD`: 3 pliki, 10 dodanych / 3 usunięte linie łącznie z komentarzami msrv.yml).
- **D3** — `tests/p6_forced_war_g2.rs:151` (E0716 na 1.88) pozostaje poza bramką MSRV; bramka obejmuje kod biblioteki i `bridge_contract`. Opisane jawnie komentarzem w `.github/workflows/msrv.yml` (job `engine`, przed krokiem „Check bridge contract target”). Plik testu nie został dotknięty.
- **D4** — przypięcie `ordered-float` 5.4.0 w `src-tauri/Cargo.lock` jest chronione przez job `src-tauri` w `msrv.yml` (`cargo check --locked --features gpu3d` na 1.88.0). Mutacja w sekcji „D4 — mutacja” poniżej. Komentarz opisujący pin dodany w `msrv.yml` (przed krokiem „Check default features”). Wybrano wariant „job”, nie strażnik; strażnik `tools/msrv-spojnosc.mjs` nie był zmieniany.

## Bramki rundy 2

Zmienne (wspólne dla wszystkich przebiegów cargo): `CARGO_TARGET_DIR=/tmp/claude-0/s/978716030049/scratchpad/wt-msrv/.target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0`. Katalog `.target` usunięty po bramkach cargo (potwierdzone: brak `.target` w worktree). Czasy: rzeczywiste (wall); czas CPU (user) w rundzie 2 nie mierzono (przebiegi bez `time`), warunki współdzielone z innymi tematami na 4 rdzeniach.

| Bramka | Komenda (w `src-tauri/`) | Kod | Wynik / czas |
|---|---|---|---|
| fmt | `cargo fmt --all -- --check` | 0 | PASS |
| clippy stable, cechy domyślne | `cargo clippy --locked --all-targets -- -D warnings` | 0 | PASS, 2m18s (log: `scratchpad/clippy-default-stable.log`) |
| clippy stable, gpu3d | `cargo clippy --locked --all-targets --features gpu3d -- -D warnings` | 0 | PASS, 32 s (log: `scratchpad/clippy-gpu3d-stable.log`) |
| check 1.88.0, cechy domyślne | `cargo +1.88.0 check --locked` | 0 | PASS, 1m32s (`cargo 1.88.0 (873a06493 2025-05-10)`) |
| check 1.88.0, gpu3d | `cargo +1.88.0 check --locked --features gpu3d` | 0 | PASS, 31,8 s |
| testy render_payload | `cargo test --locked render_payload` (stable) | 0 | `3 passed; 0 failed` (w tym `frontend_fixtures_match_encoder`), 76 s; dwa testy zgłosiły „running for over 60 seconds”, zakończone sukcesem |
| testy gpu3d (bez GPU) | `cargo test --locked --features gpu3d gpu3d` (stable) | 0 | `146 passed; 0 failed; 2 ignored`, 172 s; w tym `gpu3d::tests::input_calls_are_counted_and_traced` (pokrywa `should_trace`). 2 ignored to `#[ignore = "measurement (llvmpipe), run on demand"]` w `gpu3d/runtime.rs:2260` i `:2842` — nieuruchamiane z założenia |

Uwaga do testów: odgałęzienia „odd length” w `decode_map`/`decode_frame` nie mają dedykowanego testu w repo (grep po „odd length” bez trafień w `#[test]`). Zmiana jest równoważna semantycznie (`!x.is_multiple_of(2)` ≡ `x % 2 != 0` dla `usize`), a dodanie testu wykraczałoby poza allowlistę D2 („wyłącznie trzy miejsca”), więc nie dodawano.

Strażniki i narzędzia (po commicie `691c4726b`, a dla i18n także po poprawce komentarzy):

| Narzędzie | Komenda | Kod | Wynik |
|---|---|---|---|
| msrv-spojnosc — testy | `node --test tools/msrv-spojnosc.test.mjs` | 0 | 11/11 |
| msrv-spojnosc | `node tools/msrv-spojnosc.mjs` | 0 | `OK, 6 crates and 2 workflow files use MSRV 1.88` |
| cargo-locked-check — testy | `node --test tools/cargo-locked-check.test.mjs` | 0 | 18/18 |
| cargo-locked-check | `node tools/cargo-locked-check.mjs` | 0 | `workflow=12 komend-cargo=47 Cargo.lock=7 naruszeń=0` |
| rust-lint-coverage — testy | `node --test tools/rust-lint-coverage.test.mjs` | 0 | 13/13 |
| rust-lint-coverage | `node tools/rust-lint-coverage.mjs` | 0 | `pokryte=6 wyjatki=1 brak=0 nieaktualne=0` |
| cargo-lock-wersje — testy | `node --test tools/cargo-lock-wersje.test.mjs` | 0 | 9/9 |
| cargo-lock-wersje | `node tools/cargo-lock-wersje.mjs` | 0 | `wspolnych=4 rozjazdow=0` |
| actionlint | `actionlint .github/workflows/msrv.yml` (w rundzie 2 dodatkowo: `msrv.yml rust-renderer.yml rust-lint.yml tauri-windows-check.yml`, przed poprawką komentarzy) | 0 | PASS |
| i18n nowy kod | `node tools/i18n/check-new-code-en.mjs --base a5956943d --head HEAD --mode error` | 0 | 0 trafień (10 linii w 3 plikach) |
| i18n nowy kod (zakres dziedziny tematu) | `… --base 6f409a35b --head HEAD --mode error` | 0 | 0 trafień (490 linii w 8 plikach) |
| git diff --check | `git diff --check HEAD~1 HEAD` | 0 | czysto |

Pierwszy przebieg i18n (przed poprawką) zwrócił 2 trafienia w `.github/workflows/msrv.yml` (linie 90 i 138: polskie słowo „dział” w nowych komentarzach, kod wyjścia 1). Poprawiono wyłącznie treść komentarzy na angielski, commit poprawiono przez `--amend` (commit rundy 2 nieopublikowany). Po poprawce: 0 trafień.

## D4 — mutacja (pin ordered-float)

Procedura: kopia `src-tauri/Cargo.lock` do `scratchpad/Cargo.lock.d4-backup`; w `src-tauri/Cargo.lock` wiersze 2598 i 2600 zmienione na `ordered-float` 5.5.1 z checksumem `7f59006c…600ab` (wartość z `570ff363b`); przywrócenie przez `cp` z kopii, `cmp` potwierdził identyczność, `cmp` z `HEAD:src-tauri/Cargo.lock` — zgodność.

- `cargo +1.88.0 check --locked --features gpu3d` (zmutowany lock) → **kod 101 (CZERWONO)**:
  `error: rustc 1.88.0 is not supported by the following package: ordered-float@5.5.1 requires rustc 1.90`
- `cargo +1.88.0 check --locked` (cechy domyślne, zmutowany lock) → kod 0 (zielono). Gałąź gpu3d jest więc jedynym miejscem, które wykrywa podniesienie pinu — zgodnie z D4 (job z `--features gpu3d` czerwieni).
- Po przywróceniu: `cargo +1.88.0 check --locked --features gpu3d` i `cargo +1.88.0 check --locked` zielone (przebiegi z sekcji bramek wykonane na przywróconym locku).

## Odchylenia i uwagi

1. **Trailer commitu (do decyzji Final Control).** Dispatch (dopisek D5, pkt D5) wymaga wyłącznie `Co-Authored-By: Claude <noreply@anthropic.com>`. Systemowa wskazówka o atrybucji w tej sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. W commicie `691c4726b` użyto wariantu systemowego (Haiku 5.5) oraz linii `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Commit rundy 1 (`b68ce1cd2`, `12da4d134`) ma wariant z dispatchu; istniejących commitów nie przepisywano. Jeśli dział wymaga trailera z dispatchu, należy to zmienić przed integracją (osobna decyzja, nie blokuje testów).
2. **Liczby guardu cargo-locked-check.** Runda 1 podała 11 workflowów / 42 komendy; obecny stan to 12 / 47. Liczba plików workflow (12) jest taka sama już w `b68ce1cd2` (dodany tam `msrv.yml`); wynik guardu: 0 naruszeń. Rozbieżność w liczbie komend nie wynika z zmian rundy 2 (zmiany w `msrv.yml` dotyczą wyłącznie komentarzy; linie `run:` z cargo nie zmieniły się: 5 przed i po). Nie wyjaśniono dokładnie źródła różnicy w liczeniu z rundy 1; nie wpływa na werdykt.
3. **K3 — pozostałe crate'y.** W rundzie 2 nie zmieniano `engine`, `client`, `view-model`, `i18n`, `renderer`; wyniki `cargo +1.88.0 check --locked` dla nich pochodzą z rundy 1 (tabela w `10-operator-r1.md`, commit `b68ce1cd2`) i pozostają aktualne dla tego samego kodu. `spike-gpu-embed` nadal poza zakresem (patrz r1, pkt 3).
4. **Windows** — nie zmierzono lokalnie (bez zmian względem rundy 1); `tauri-windows-check.yml` dostanie zmianę locka z rundy 1 (`ordered-float` 5.5.1 → 5.4.0) — niezweryfikowane na Windows.
5. **K7 (przebieg CI)** — NIE WYKONANO; po pushu przez dział. Oczekiwane do sprawdzenia: job `msrv` w `rust-renderer.yml`, nowy `msrv.yml` (w tym krok gpu3d), clippy src-tauri na stable (teraz powinno być zielone).
6. **Nie wykonywano** uruchomienia natywnej aplikacji Tauri ani `npm run build/dev` w `gra/` (zakaz z dispatchu); `src-tauri/frontend-v2/dist` istniał już z rundy 1 i nie był zmieniany.

## Pliki i ścieżki

- Kod: `/tmp/claude-0/s/978716030049/scratchpad/wt-msrv/src-tauri/src/render_payload.rs`, `/tmp/claude-0/s/978716030049/scratchpad/wt-msrv/src-tauri/src/gpu3d/mod.rs`, `/tmp/claude-0/s/978716030049/scratchpad/wt-msrv/.github/workflows/msrv.yml`
- Logi bramek: `/tmp/claude-0/s/978716030049/scratchpad/` (`clippy-*-stable.log`, `check-1.88-*.log`, `test-render-payload.log`, `test-gpu3d.log`, `d4-mutation-188-*.log`, `i18n-r2.log`, `i18n-full.log`, `g-*.log`)
