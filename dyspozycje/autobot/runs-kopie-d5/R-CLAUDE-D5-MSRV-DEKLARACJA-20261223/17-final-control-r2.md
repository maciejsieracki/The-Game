# 17-final-control-r2 — R-CLAUDE-D5-MSRV-DEKLARACJA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MSRV-DEKLARACJA-20261223
GOAL: Każdy crate deklaruje najniższą wersję Rust, na której naprawdę się buduje, i CI wykrywa, gdy kod zacznie wymagać nowszej.
ZMIANY/COMMIT: Final Control nie zmieniał kodu i nie commitował. Badany stan: `cac4d8e5ba34ab60a9d5066784c2e8c6810cc45b` (gałąź lokalna `claude-wip/d5-msrv`, nieopublikowana; baza `570ff363b` jest przodkiem). Zakres zmian względem bazy (19 plików) mieści się w allowlist dispatchu: `.github/workflows/msrv.yml` (nowy), `.github/workflows/rust-renderer.yml`, `rust-port/{client,engine,i18n,renderer,view-model,spike-gpu-embed}/Cargo.toml` (rust-version i komentarz), `rust-port/engine/src/bridge.rs` (try_update → fetch_update, wydzielony helper, testy), `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock` (wyłącznie ordered-float 5.5.1 → 5.4.0, checksum zgodny z locami renderera i spike), `src-tauri/src/lib.rs` (zdjęte wyciszenie), `src-tauri/src/render_payload.rs` i `src-tauri/src/gpu3d/mod.rs` (3 miejsca manual_is_multiple_of), `tools/msrv-spojnosc.mjs` i `.test.mjs` (nowy strażnik), raporty runs/. Poza zakresem: `gra/` 0 zmian, `WERSJE.md` 0 zmian, `rust-engine.yml` 0 zmian, frontend 0 zmian.
TESTY: patrz tabela K1–K7 i sekcja Bramki niżej. Wszystkie wymienione komendy zakończyły się kodem 0, poza celowymi kodami 101/1 w mutacjach i w teście negatywnym rustc 1.87.
BLOKADY: (1) K7 (przebieg CI na gałęzi) NIE MIERZONE — po pushu przez dział, wg dispatchu nie jest powodem DECISION_REQUIRED. (2) Windows NIE MIERZONE (brak środowiska Windows). (3) Trailery commitów 691c4726b i ba2da058c — DO DECYZJI CZŁOWIEKA (zarzut 2).
RUNDY: 2/5
NASTĘPNY KROK: decyzja działu/orkiestratora w sprawie trailerów (zarzut 2) przed integracją; następnie integracja orkiestratora; READY_FOR_DEPLOY dopiero po integracji. Push wyłącznie po osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

## Weryfikacja zarzutów (punkt po punkcie)

Zarzut 1 — spike-gpu-embed `rust-version = "1.87"` — **NAPRAW** (poprawka już w cac4d8e5b, zweryfikowana):
- Teza „1.87 odrzuca build” potwierdzona: `cargo +1.87.0 check --locked` w rust-port/spike-gpu-embed → kod 101 (`time@0.3.55`, `time-core`, `time-macros` i `darling` wymagają rustc 1.88; log: scratchpad/fc-spike-187.log).
- `cargo +1.88.0 check --locked` w spike → kod 0 (g01); `cargo clippy --locked --all-targets -- -D warnings` → kod 0 (g02); `cargo fmt --check` → kod 0.
- Spike jest w CRATE_DIRS (tools/msrv-spojnosc.mjs:35), komentarz Scope zaktualizowany; `node tools/msrv-spojnosc.mjs` → kod 0, „OK, 7 crates”.
- Mutacja: rust-version "1.87" w spike → `node tools/msrv-spojnosc.mjs` kod 1 („rust-version "1.87" differs from common MSRV "1.88"”); przywrócenie → kod 0 (cmp z cac4d8e5b).
- Teza „spike wykluczony z CRATE_DIRS” była prawdziwa w rundzie 1; po poprawce nieprawdziwa.
- Ograniczenie (nota, nie wada): CI MSRV nie buduje spike; strażnik sprawdza tylko deklarację. Udokumentowane w Scope strażnika i w wyjątku rust-lint-coverage (`WYJATEK`). Zgodne z dispatchem (spike poza K3).

Zarzut 2 — trailery `Co-Authored-By` w commitach 691c4726b i ba2da058c — **DO DECYZJI CZŁOWIEKA** (nie defekt kodu, nie do naprawy przez Obronę):
- Fakt potwierdzony: `git show -s --format=%B` dla 691c4726b i ba2da058c zawiera `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` + `Claude-Session`. cac4d8e5b zawiera `Co-Authored-By: Claude <noreply@anthropic.com>` + `Claude-Session` (wariant z dispatchu, zgodnie z odpowiedzią operatora).
- Commity rundy 1 (b68ce1cd2, 12da4d134) i dopisek działu a5956943d mają wariant `Co-Authored-By: Claude <noreply@anthropic.com>`. Rozjazd między rundami występuje.
- Gałąź nieopublikowana: `git branch -a --contains 691c4726b` → tylko `claude-wip/d5-msrv`; przepisanie przed pushem jest technicznie możliwe.
- Uwaga do zakresu decyzji: dispatch mówi „wyłącznie” `Co-Authored-By: Claude …`, a linia `Claude-Session:` występuje we wszystkich commitach tematu, w tym w cac4d8e5b. Decyzja powinna objąć także tę linię, jeśli dział rozumie „wyłącznie” dosłownie.
- Opcje dla działu: (a) zostawić jak jest, odnotować wyjątek; (b) przed pushem przepisać 691c4726b i ba2da058c (i ewentualnie linię Claude-Session we wszystkich commitach tematu) na wariant z dispatchu. Wynik bramek kodu nie zależy od wyboru.

## Kryteria końca (K1–K7 z dispatchu) i dopiski działu D1–D5 — pomiar na cac4d8e5b

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 — jedna wspólna wersja dla crate'ów portu (dopisek D1: 1.88) | `node tools/msrv-spojnosc.mjs` → `OK, 7 crates and 2 workflow files use MSRV 1.88`, kod 0. Pięć crate'ów z rust-version 1.88 (engine, client, view-model, i18n, renderer) plus src-tauri i spike. | spełnione |
| K1 — najniższa zmierzona wersja i pakiet wymuszający | `cargo +1.87.0 check --locked` w src-tauri → kod 101: `darling@0.24.1 requires rustc 1.88.0`, `icu_collections/icu_locale_core/icu_normalizer@2.3.0 requires rustc 1.88` (log g25); spike na 1.87 → kod 101 (`time@0.3.55` wymaga 1.88.0). 1.88 jest więc najniższą wersją dla src-tauri. | spełnione |
| K1 — miejsca wymagające nowszego Rust zastąpione | `AtomicU64::try_update` → `fetch_update` (engine/src/bridge.rs, helper `next_session_generation`). Mutacja przywrócenia try_update (patrz K5) → E0658. | spełnione |
| K2 — rust-version w engine i src-tauri | engine/Cargo.toml: `rust-version = "1.88"`; src-tauri/Cargo.toml: `rust-version = "1.88"` (wcześniej 1.77.2). | spełnione |
| K2 — wyciszenie incompatible_msrv usunięte | `grep -rn incompatible_msrv` (rs, toml, yml, mjs) w worktree → 0 trafień. | spełnione |
| K2 — clippy -D warnings zielone na stable dla wszystkich crate'ów | `cargo clippy --locked --all-targets -- -D warnings` (stable 1.97.0): engine kod 0 (g07); client 0 (g09); view-model 0 (g12); i18n 0 (g15); renderer 0 (g17) oraz `--features gpu` 0 (g28); src-tauri 0 (g20); src-tauri `--features gpu3d` 0 (g21); spike 0 (g02). | spełnione |
| K3 — `cargo +1.88.0 check --locked` per crate | engine kod 0 (g03); engine `--test bridge_contract` 0 (g04); src-tauri default 0 (g18); src-tauri `--features gpu3d` 0 (g19); client 0 (g08); view-model 0 (g11); i18n 0 (g14); renderer default 0 (FC: g27) i `--features gpu` 0 (g16); spike 0 (g01). | spełnione |
| K4 — krok MSRV dla engine i src-tauri, --locked, permissions, concurrency, timeout | `.github/workflows/msrv.yml`: `permissions: contents: read` (l.32–33); `concurrency` (l.35–37); timeouty 10/20/30/20 min (l.50, 69, 99, 150); job `engine` z `cargo check --locked` i `--test bridge_contract` (l.66–94); job `src-tauri` z `cargo check --locked` i `--features gpu3d` (l.96–145); job `libs` (client, view-model, i18n). `actionlint` na msrv.yml, rust-renderer.yml, rust-lint.yml, tauri-windows-check.yml → kod 0. | spełnione statycznie i lokalnie; przebieg w CI = K7 |
| K4 — strażnik spójności z testem (czerwieni przy braku lub innej wersji) | `node --test tools/msrv-spojnosc.test.mjs` → 11/11 (kod 0); mutacja usunięcia rust-version z client → `[package] has no rust-version (expected "1.88")`, kod 1; mutacja spike na 1.87 → kod 1; przywrócenie → kod 0 (cmp). Strażnik działa w job `declaration-guard` msrv.yml. | spełnione |
| K5 — try_update → czerwony check na MSRV | Mutacja A (try_update w engine/src/bridge.rs, cmp po przywróceniu identyczne z cac4d8e5b): `cargo +1.88.0 check --locked --test bridge_contract` → kod 101, `error[E0658]: use of unstable library feature atomic_try_update`. | spełnione |
| K5 — usunięcie rust-version z jednego crate → czerwony strażnik | Mutacja B (client/Cargo.toml bez rust-version): `node tools/msrv-spojnosc.mjs` → kod 1. | spełnione |
| K6 — zachowanie allocate_session_generation bez zmian | Program na rustc 1.95.0 porównujący try_update i fetch_update (scratchpad fc-k6/k6.rs): identyczne Ok(1), Ok(2), Ok(3); przy wartości u64::MAX-1 identyczny wynik i stan; przy u64::MAX oba zwracają Err bez zawinięcia. Testy `session_generation_tests` (3): engine `cargo test --locked --test bridge_contract` stable 47/47 (g05), `cargo +1.88.0 test --locked --test bridge_contract` 47/47 (g06), src-tauri `cargo test --locked session_generation` 3/3 (g23). | spełnione |
| K7 — przebieg CI na gałęzi | Nie mierzono: wymaga pusha przez dział. Wg dispatchu nie jest powodem DECISION_REQUIRED. | NIE MIERZONE (poza zakresem pre-push) |
| D2 — manual_is_multiple_of: 3 miejsca (render_payload.rs:282, :399; gpu3d/mod.rs:471) | `git diff` zmienia tylko te linie w tych plikach; clippy src-tauri jak w rust-lint.yml (`--all-targets -- -D warnings`, `--features gpu3d -- -D warnings`) → kod 0 (g20, g21); testy render_payload `cargo test --locked render_payload` → 3 passed (g22); testy gpu3d `cargo test --locked --features gpu3d gpu3d` → 146 passed, 2 ignored (g24). | spełnione |
| D3 — p6_forced_war_g2.rs poza bramką, opisane w msrv.yml | Plik nie jest w git diff. `cargo +1.88.0 check --locked --all-targets --keep-going` w engine → jedyny błąd `error[E0716]` w `tests/p6_forced_war_g2.rs:151:40` (g30). Opis w msrv.yml l.90–92. | spełnione |
| D4 — ordered-float 5.4.0 chronione przez job gpu3d na 1.88 | Mutacja C (ordered-float 5.5.1 w src-tauri/Cargo.lock, cmp po przywróceniu z cac4d8e5b): `cargo +1.88.0 check --locked --features gpu3d` → kod 101 (`ordered-float@5.5.1 requires rustc 1.90`); `cargo +1.88.0 check --locked` (default) → kod 0, czyli to job gpu3d wykrywa podniesienie pinu. Checksum 5.4.0 `c860fd…62e96` zgodny z locami renderera i spike. | spełnione |
| D5 — trailer nowych commitów | cac4d8e5b: zgodny z dispatchem. 691c4726b i ba2da058c: wariant Haiku. | NIE SPEŁNIONE w 2 commitach — DO DECYZJI CZŁOWIEKA (zarzut 2) |

## Bramki z dispatchu (pomiar na cac4d8e5b)

- fmt: `cargo fmt --all -- --check` w engine, client, view-model, i18n, renderer, src-tauri, spike → kod 0 we wszystkich.
- clippy changed crates: patrz K2 (wszystkie kod 0).
- bridge_contract (engine): stable 47/47, 1.88 47/47.
- client: `cargo test --locked` stable → 191 passed (suma suites: 19+22+6+1+45+21+25+52), kod 0 (g10).
- view-model: `cargo test --locked` stable → 130 passed (suma suites), kod 0 (g13).
- `node --test tools/cargo-locked-check.test.mjs` 18/18; `node tools/cargo-locked-check.mjs` → `workflow=12 komend-cargo=47 Cargo.lock=7 naruszeń=0`, kod 0.
- `node --test tools/rust-lint-coverage.test.mjs` 13/13; `node tools/rust-lint-coverage.mjs` → `pokryte=6 wyjatki=1 brak=0 nieaktualne=0`, kod 0.
- `node --test tools/cargo-lock-wersje.test.mjs` 9/9; `node tools/cargo-lock-wersje.mjs` → `wspolnych=4 rozjazdow=0`, kod 0.
- `actionlint` (msrv.yml, rust-renderer.yml, rust-lint.yml, tauri-windows-check.yml) → kod 0.
- `node tools/i18n/check-new-code-en.mjs --base 570ff363b --head HEAD --mode error` → 0 trafień (493 dodanych linii w 8 plikach), kod 0.
- `git diff --check 570ff363b HEAD` → kod 0.
- Wszystkie cargo z `--locked`; `.target` FC usunięty po bramkach.

## Granice (R-PROC §9)

- Brak zmian w `gra/` i `WERSJE.md` (0 linii diffu). Brak `npm run build/dev` w `gra/`.
- FC zbudował `src-tauri/frontend-v2/dist` (`npm ci` + `npm run build`) wyłącznie we własnym worktree, bo `generate_context!` wymaga katalogu dist; nie dotyczy gra/.
- Nie uruchamiano natywnej aplikacji Tauri. Nie pushowano, nie tworzono PR, nie mergowano.
- Worktree FC `/tmp/claude-0/s/978716030049/scratchpad/fc-MSRV-DEKLARACJA-20261223-r2` (detach na cac4d8e5b) usunięty po raporcie.

## Notatki (nie blokują integracji)

1. Spike-gpu-embed: deklaracja 1.88 jest strażnikiem sprawdzana, ale nie jest budowana w CI MSRV. Zgodne z dispatchem; wymaga decyzji właściciela, jeśli ma wejść do CI.
2. Windows: `cargo check --locked` na Windows nie zmierzone lokalnie (ordered-float 5.4.0 jest czystym Rustem, ale niezweryfikowane).
3. K7: przebieg CI po pushu.
4. Zarzut 2 (trailery) — decyzja człowieka przed integracją.

## Werdykt

PASS-WITH-NOTES. Zarzut 1 naprawiony i zweryfikowany. Zarzut 2 przekazany do decyzji człowieka; nie wymaga poprawki kodu, więc nie wymaga rundy Obrony. Kod i bramki K1–K6, D2–D4 spełnione na cac4d8e5b. Defense nie jest potrzebna (defenseNeeded=false).
