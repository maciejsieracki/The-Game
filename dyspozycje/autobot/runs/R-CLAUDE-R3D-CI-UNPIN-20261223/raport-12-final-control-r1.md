STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-R3D-CI-UNPIN-20261223
GOAL: zdjąć pin 1.97.0 w rust-renderer.yml (stable), MSRV 1.87 bez zmian; odczyt CI.
ZMIANY/COMMIT: 0c4b1578c; baza 0901b2d07 jest przodkiem; diff = tylko .github/workflows/rust-renderer.yml (+4/-8): linie 45 i 113 @stable, linia 80 MSRV @1.87.0 bez zmian. Zgodne z allowlistą; diff --check rc=0.
TESTY (świeży worktree FC, usunięty; CARGO_TARGET_DIR prywatny, usunięty): actionlint rc=0; toolchain 1.100.1: fmt --check rc=0, test --test text_upper 3 passed/0 failed (wcześniejsza przyczyna pinu nie występuje), clippy --all-targets --features gpu -D warnings rc=0. Pełny test (802) i build MSRV 1.87 przyjęte z raportów Op/Eval (nie powtórzone).
CI (gh api): 51209890264 (4d17d0492) completed success — nowszy niż w raportach, potwierdza brak czerwonych jobów; 51212360285 in_progress. Przebieg na @stable NIE_ZMIERZONO (wymaga pushu).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora, potem odczyt CI z @stable.
DEPLOY/PUSH: NIE WYKONANO
