# 11-evaluator-r1 — R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230
GOAL: Job `msrv` w `.github/workflows/rust-renderer.yml` kompiluje testy renderera na 1.88 bez uruchamiania i bez Mesa; nazwa joba i komentarze zgodne z zachowaniem; wpis decyzji zapisany (X3).
ZMIANY/COMMIT: Oceniany commit 40c687be58511572a8f7911837589cc064b8228e (baza c74ee2b751). Diff względem bazy: `.github/workflows/rust-renderer.yml`, `tools/bramki-przed-push.map.json`, `tools/msrv-spojnosc.test.mjs`, katalog runu (`00-dispatch.md`, `10-operator-r1.md`, `wpis-REJESTR-RUST.md`). Zakres mieści się w allowliście dispatchu. Brak zmian w `gra/`, `src-tauri/`, kodzie Rust, brak `REJESTR-RUST.md` na gałęzi (zgodnie z dopiskiem X3). Diff ma czysty `git diff --check`.
TESTY:
- X1: job msrv ma tylko krok `cargo test --locked --all-targets --features gpu --no-run` i nie ma kroku Mesa. Job linux (1.100.1) nadal instaluje lavapipe i uruchamia testy gpu. Lista cech jest ta sama, usunięto tylko `--no-fail-fast` i `-- --test-threads=1`, które przy `--no-run` nie mają znaczenia. OK.
- X2: nazwa joba `MSRV 1.88 compile of test targets (feature gpu, no run)` zawiera marker `MSRV 1.88`, którego wymaga `msrv-spojnosc`. Grep po repo nie wykazał innych odwołań do starej nazwy poza fixturą testu i historycznym `dyspozycje/autobot/workflow/STAN-CI.md` oraz raportami CI. NIE ZWERYFIKOWANO: czy stara nazwa nie jest required status check w ustawieniach gałęzi (`gh api .../branches/.../protection` zwróciło 403). Zob. ustalenie 2.
- X3: wpis jest w `wpis-REJESTR-RUST.md` w katalogu runu, w formacie sekcji rejestru, z kto/co/co tracimy/pomiar. Wpis wymaga wklejenia przez orkiestratora do `dyspozycje/rust-port/REJESTR-RUST.md`, co jest zgodne z dopiskiem X3.
- X4 (mierzone samodzielnie w świeżym worktree na 40c687be58):
  - `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 687/687 pass, exit 0. Test `rust-renderer.yml: msrv job compiles the test targets on 1.88, no run, no lavapipe` przechodzi.
  - `actionlint .github/workflows/*.yml`: exit 0.
  - `node tools/msrv-spojnosc.mjs`: OK, 8 crate'ów, 13 workflow, 20 pinów.
  - `node tools/cargo-locked-check.mjs` (także z `--base`): naruszeń=0.
  - `node tools/rust-testy-po-lint.mjs` (także z `--base`): violations=0.
  - `node tools/rust-lint-coverage.mjs` (także z `--base`): missing=0, stale=0, bypass=0.
  - `node tools/i18n/check-new-code-en.mjs --mode error --base c74ee2b7516da3f3709e32ef55cba214d08655ef`: 0 trafień, 0 ostrzeżeń, 38 dodanych linii w 2 plikach.
  - `node tools/bramki-przed-push.mjs --base c74ee2b7516da3f3709e32ef55cba214d08655ef --plan`: plan działa, mapa bramek nie zgłasza błędu.
  - `git diff --check c74ee2b7516da3f3709e32ef55cba214d08655ef 40c687be58511572a8f7911837589cc064b8228e`: exit 0.
- Kompilacja lokalna na 1.88 (samodzielnie, nie pochodzi z raportu Operatora): `cargo +1.88.0 test --locked --all-targets --features gpu --no-run` w `rust-port/renderer`, prywatny CARGO_TARGET_DIR, CARGO_INCREMENTAL=0, CARGO_BUILD_JOBS=2. Exit 0, 0 ostrzeżeń, 128 plików wykonywalnych testów. Testy NIE były uruchamiane.
- Reguła przeciw samooszukiwaniu jest zachowana: żadnego twierdzenia, że testy na 1.88 przechodzą.
- X5: pomiar czasu w CI nie jest podstawą oceny; wykonuje dział po wypchnięciu.
BLOKADY:
- Brak blokad technicznych.
- Brak dostępu do ustawień ochrony gałęzi (403); sprawdzenie required checks nie zostało wykonane.
- Zewnętrzne liczby z wpisu (126 przebiegów joba msrv, 119 success / 7 cancelled / 0 failure; czasy DUBEL) nie zostały zweryfikowane przeze mnie; dotyczą historii CI, nie zmiany kodu.
RUNDY: 1/10. Ostatni werdykt: PASS-WITH-NOTES. Decyzja wymagana: brak.
NASTĘPNY KROK: Final Control r1 (zwłaszcza weryfikacja required checks pod kątem starej nazwy joba przed integracją) i decyzja orkiestratora o wklejeniu wpisu do REJESTR-RUST.md. Integracja i push wyłącznie po READY_FOR_DEPLOY i osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. (nit, opcjonalne) `.github/workflows/rust-renderer.yml`, komentarz nad `timeout-minutes` w jobie msrv (ok. linii 166–169): zdanie „The previous limit was set for the test run (25 min was ~7.8 min above it)” jest niejednoznaczne, bo „it” nie ma jasnego antecedentu. Oczekiwana poprawka: napisać wprost, że poprzedni limit 25 min zapewniał zapas ok. 7,8 min ponad szacowany czas testów (ok. 17,2 min).
2. (weryfikacja poza diffem, nie wada kodu) Przed integracją sprawdzić w ustawieniach gałęzi, czy stara nazwa joba `MSRV 1.88 build and tests (feature gpu)` nie jest wymagana jako status. Jeśli jest, zmiana nazwy zablokuje merge, a nową nazwę trzeba dodać do wymagań. Ta weryfikacja jest poza zakresem tej oceny (brak dostępu API).
