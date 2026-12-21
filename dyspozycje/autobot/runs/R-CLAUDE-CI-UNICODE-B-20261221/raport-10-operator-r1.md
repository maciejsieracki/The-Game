STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-CI-UNICODE-B-20261221
GOAL: Odczyt CI rust-engine.yml/frontend-v2.yml dla HEAD po CI-UNICODE-A (c3fd59791+): Linux/Windows, strip_diacritics, pozostałe awarie.
ZMIANY/COMMIT: brak zmian w repo (rozpoznanie tylko do odczytu). HEAD worktree 1b45fe7185a37eadcb69513fb2852d0e2cbd863c.
TESTY (gh api REST):
- Run 50728559836 (c3fd59791): Windows job 156536915048 = FAILURE na kroku 2 "Disable autocrlf": "An error occurred trying to start process bash.EXE with working directory 'D:\a\The-Game\The-Game\rust-port/engine'. The directory name is invalid." Przyczyna: job-level defaults.run.working-directory=rust-port/engine (rust-engine.yml:83-85) obowiązuje też dla kroku run przed Checkout (rust-engine.yml:95-97), a katalog jeszcze nie istnieje. Regresja z 7848400e9 (CI-DYSK-B). Wszystkie kolejne kroki Windows skipped, więc Windows nie testuje nic.
- Linux job 156536915354: Free disk, Checkout, Rust, Format check, "Public parity and golden vectors" = success; "All engine targets" cancelled, Clippy/benchmarki skipped. Test strip_diacritics_matches_web_function_cut_verbatim ... ok (p6_1d_civ_bonuses 14 passed, 0 failed) na stable CI. Zero FAILED/panicked w logu do momentu anulowania.
- Anulowanie: concurrency cancel-in-progress (rust-engine.yml:17-19) — kolejne pushe (97b3a70db, 4851e76a3) anulowały run; run 50731214894 (97b3a70db) tak samo: Linux cancelled, Windows ten sam błąd.
- Frontend v2 (50731214873, 97b3a70db): success.
- Pełny wynik Linux (All engine targets, Clippy, benchmarki): NIE_ZMIERZONO (brak niezanulowanego przebiegu; trwa run 50732102027 na 4851e76a3).
BLOKADY: brak; pomiar Linux dokończony przez kolejne pushe poza kontrolą tematu.
RUNDY: 1/5
NASTĘPNY KROK / propozycje tematów:
1. R-CLAUDE-CI-WIN-WORKDIR-20261221 (INFRA, Sonnet): w .github/workflows/rust-engine.yml krok "Disable autocrlf" (linia 95-97) dodać "working-directory: ." (lub przenieść ustawienie na krok po checkout z "git config core.autocrlf false" lokalnie / actions/checkout bez defaults). Po tym ocenić dalsze kroki Windows (fmt partiami, testy, clippy, benchmark) — dziś nieznane.
2. Po poprawce odczytać przebieg bez nakładających się pushy (cancel-in-progress), by uzyskać pełny wynik "All engine targets"/Clippy na Linux.
DEPLOY/PUSH: NIE WYKONANO
