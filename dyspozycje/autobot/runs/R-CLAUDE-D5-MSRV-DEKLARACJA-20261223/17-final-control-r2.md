> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 17-final-control-r2 — R-CLAUDE-D5-MSRV-DEKLARACJA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MSRV-DEKLARACJA-20261223
GOAL: Każdy crate deklaruje najniższą wersję Rust, na której naprawdę się buduje, i CI wykrywa, gdy kod zacznie wymagać nowszej.
ZMIANY/COMMIT: Final Control nie zmieniał kodu i nie commitował. Badany stan: cac4d8e5ba34ab60a9d5066784c2e8c6810cc45b (gałąź lokalna claude-wip/d5-msrv, nieopublikowana; baza 570ff363b jest przodkiem). Zakres zmian (19 plików) mieści się w allowlist dispatchu. gra/ 0 zmian, WERSJE.md 0 zmian, rust-engine.yml 0 zmian, frontend 0 zmian.
TESTY: patrz tabela K1–K7 i sekcja Bramki. Kody 101/1 wystąpiły tylko w celowych mutacjach i w teście negatywnym rustc 1.87.
BLOKADY: (1) K7 (przebieg CI na gałęzi) NIE MIERZONE — po pushu przez dział, nie jest powodem DECISION_REQUIRED. (2) Windows NIE MIERZONE (brak środowiska). (3) Trailery 691c4726b i ba2da058c — DO DECYZJI CZŁOWIEKA (zarzut 2).
RUNDY: 2/5
NASTĘPNY KROK: decyzja działu/orkiestratora w sprawie trailerów przed integracją; potem integracja orkiestratora; READY_FOR_DEPLOY dopiero po integracji; push po osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

## Weryfikacja zarzutów

Zarzut 1 — spike-gpu-embed rust-version = "1.87" — NAPRAW (poprawka już w cac4d8e5b, zweryfikowana):
- Teza potwierdzona: cargo +1.87.0 check --locked w spike → kod 101 (time@0.3.55, time-core, time-macros, darling wymagają rustc 1.88).
- cargo +1.88.0 check --locked w spike → kod 0; cargo clippy --locked --all-targets -- -D warnings → kod 0; cargo fmt --check → kod 0.
- Spike w CRATE_DIRS (tools/msrv-spojnosc.mjs:35), komentarz Scope zaktualizowany; node tools/msrv-spojnosc.mjs → kod 0, „OK, 7 crates”.
- Mutacja rust-version "1.87" w spike → strażnik kod 1; przywrócenie → kod 0 (cmp z cac4d8e5b).
- Nota: CI MSRV nie buduje spike, strażnik sprawdza tylko deklarację (udokumentowane w Scope i w wyjątku rust-lint-coverage).

Zarzut 2 — trailery Co-Authored-By w 691c4726b i ba2da058c — DO DECYZJI CZŁOWIEKA (nie defekt kodu, nie do naprawy przez Obronę):
- Potwierdzone: 691c4726b i ba2da058c mają Co-Authored-By: Claude Haiku 5.5 + Claude-Session. cac4d8e5b ma Co-Authored-By: Claude <noreply@anthropic.com> + Claude-Session (wariant z dispatchu).
- Commity rundy 1 (b68ce1cd2, 12da4d134) i dopisek a5956943d mają wariant Claude. Rozjazd między rundami.
- Gałąź nieopublikowana (git branch --contains 691c4726b → tylko claude-wip/d5-msrv); przepisanie przed pushem możliwe.
- Zakres decyzji: dispatch mówi „wyłącznie” Co-Authored-By: Claude; linia Claude-Session jest we wszystkich commitach tematu, w tym w cac4d8e5b. Decyzja powinna to objąć, jeśli „wyłącznie” ma być czytane dosłownie.
- Opcje: (a) zostawić i odnotować wyjątek; (b) przed pushem przepisać 691c4726b i ba2da058c (oraz ewentualnie Claude-Session) na wariant z dispatchu. Wynik bramek kodu nie zależy od wyboru.

## Kryteria końca K1–K7 i dopiski D1–D5 — pomiar na cac4d8e5b

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 — wspólna wersja (D1: 1.88) | node tools/msrv-spojnosc.mjs → „OK, 7 crates and 2 workflow files use MSRV 1.88”, kod 0 | spełnione |
| K1 — najniższa zmierzona i pakiet wymuszający | cargo +1.87.0 check --locked w src-tauri → kod 101: darling@0.24.1 requires rustc 1.88.0; icu_collections/icu_locale_core/icu_normalizer@2.3.0 requires 1.88 (log g25). Spike na 1.87 → kod 101 (time@0.3.55). 1.88 najniższa dla src-tauri. | spełnione |
| K1 — miejsca nowszego Rust zastąpione | try_update → fetch_update (engine/src/bridge.rs, helper next_session_generation); mutacja przywrócenia try_update → E0658 (K5) | spełnione |
| K2 — rust-version w engine i src-tauri | engine/Cargo.toml i src-tauri/Cargo.toml: rust-version = "1.88" (src-tauri wcześniej 1.77.2) | spełnione |
| K2 — wyciszenie incompatible_msrv usunięte | grep -rn incompatible_msrv (rs/toml/yml/mjs) → 0 trafień | spełnione |
| K2 — clippy -D warnings stable, wszystkie crate'y | cargo clippy --locked --all-targets -- -D warnings: engine 0; client 0; view-model 0; i18n 0; renderer 0 oraz --features gpu 0; src-tauri 0; src-tauri --features gpu3d 0; spike 0 | spełnione |
| K3 — cargo +1.88.0 check --locked per crate | engine 0; engine --test bridge_contract 0; src-tauri default 0; src-tauri gpu3d 0; client 0; view-model 0; i18n 0; renderer default 0 i --features gpu 0; spike 0 | spełnione |
| K4 — krok MSRV engine i src-tauri, --locked, permissions, concurrency, timeout | msrv.yml: permissions contents: read (l.32–33); concurrency (l.35–37); timeouty 10/20/30/20 (l.50, 69, 99, 150); job engine (l.66–94); job src-tauri (l.96–145) z --locked i gpu3d; job libs. actionlint (4 workflowy) → kod 0 | spełnione statycznie i lokalnie; przebieg CI = K7 |
| K4 — strażnik z testem | node --test tools/msrv-spojnosc.test.mjs → 11/11; mutacja usunięcia rust-version z client → kod 1 („has no rust-version (expected "1.88")”); job declaration-guard w msrv.yml | spełnione |
| K5 — try_update → czerwony check MSRV | mutacja A (try_update w engine/src/bridge.rs; przywrócenie cmp identyczne): cargo +1.88.0 check --locked --test bridge_contract → kod 101, E0658 atomic_try_update | spełnione |
| K5 — usunięcie rust-version → czerwony strażnik | mutacja B (client/Cargo.toml): node tools/msrv-spojnosc.mjs → kod 1 | spełnione |
| K6 — allocate_session_generation bez zmian | Program na rustc 1.95.0 (try_update vs fetch_update): identyczne Ok(1..3), identyczny wynik przy u64::MAX-1, przy u64::MAX oba Err bez zawinięcia. Testy session_generation_tests: engine bridge_contract stable 47/47; 1.88 47/47; src-tauri session_generation 3/3 | spełnione |
| K7 — przebieg CI na gałęzi | Nie mierzono: wymaga pusha przez dział. Nie jest powodem DECISION_REQUIRED wg dispatchu | NIE MIERZONE (poza zakresem pre-push) |
| D2 — manual_is_multiple_of (render_payload.rs:282, :399; gpu3d/mod.rs:471) | diff zmienia tylko te linie; clippy src-tauri jak w rust-lint.yml → kod 0; render_payload 3 passed; gpu3d 146 passed, 2 ignored | spełnione |
| D3 — p6_forced_war_g2.rs poza bramką, opisane | plik nie w diffie; cargo +1.88.0 check --locked --all-targets --keep-going w engine → jedyny błąd E0716 tests/p6_forced_war_g2.rs:151:40; opis w msrv.yml l.90–92 | spełnione |
| D4 — ordered-float 5.4.0 chronione jobem gpu3d | mutacja C (5.5.1 w src-tauri/Cargo.lock; przywrócenie cmp identyczne): cargo +1.88.0 check --locked --features gpu3d → kod 101 („ordered-float@5.5.1 requires rustc 1.90”); default → kod 0; checksum 5.4.0 zgodny z locami renderera i spike | spełnione |
| D5 — trailer nowych commitów | cac4d8e5b zgodny; 691c4726b i ba2da058c nie | NIE SPEŁNIONE w 2 commitach — DO DECYZJI CZŁOWIEKA |

## Bramki z dispatchu

- fmt (engine, client, view-model, i18n, renderer, src-tauri, spike): kod 0.
- clippy changed crates: jak w K2.
- bridge_contract: stable 47/47, 1.88 47/47.
- client: cargo test --locked → 191 passed, kod 0. view-model: cargo test --locked → 130 passed, kod 0.
- cargo-locked-check: test 18/18; skrypt → workflow=12 komend-cargo=47 Cargo.lock=7 naruszeń=0, kod 0.
- rust-lint-coverage: test 13/13; skrypt → pokryte=6 wyjatki=1 brak=0 nieaktualne=0, kod 0.
- cargo-lock-wersje: test 9/9; skrypt → wspolnych=4 rozjazdow=0, kod 0.
- actionlint (msrv.yml, rust-renderer.yml, rust-lint.yml, tauri-windows-check.yml): kod 0.
- tools/i18n/check-new-code-en.mjs --base 570ff363b --head HEAD --mode error: 0 trafień (493 linii, 8 plików), kod 0.
- git diff --check 570ff363b HEAD: kod 0.

## Granice (R-PROC §9)

- Brak zmian w gra/ i WERSJE.md. Brak npm run build/dev w gra/.
- FC zbudował src-tauri/frontend-v2/dist (npm ci + npm run build) wyłącznie we własnym worktree, bo generate_context! wymaga katalogu dist.
- Nie uruchamiano natywnej aplikacji Tauri. Nie pushowano, nie tworzono PR, nie mergowano.
- Worktree FC (fc-MSRV-DEKLARACJA-20261223-r2) i .target usunięte po pomiarach.

## Notatki (nie blokują integracji)

1. Spike nie jest budowany w CI MSRV; strażnik sprawdza tylko deklarację (zgodne z dispatchem).
2. Windows nie zmierzone lokalnie.
3. K7: przebieg CI po pushu.
4. Zarzut 2 (trailery): decyzja człowieka przed integracją.

## Werdykt

PASS-WITH-NOTES. Zarzut 1 naprawiony i zweryfikowany. Zarzut 2 przekazany do decyzji człowieka; nie wymaga poprawki kodu, więc nie wymaga rundy Obrony (defenseNeeded=false). K1–K6 i D2–D4 spełnione na cac4d8e5b.
