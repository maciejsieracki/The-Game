# 00-dispatch — R-CLAUDE-D5-PARSE5-TOKIO-20261231

TEMAT: R-CLAUDE-D5-PARSE5-TOKIO-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 0d5dbe1a0d
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-p5, gałąź claude-wip/d5-p5

## GOAL
Poz. 160 / 134a (decyzja orkiestratora: a) oraz wynik audytu 148: (1) parse5 >=8.1.1 w src-tauri/frontend-v2/package-lock.json (entities 9, łańcuch dev-only przez jsdom), (2) tokio >=1.53.3 w src-tauri/Cargo.lock i rust-port/spike-gpu-embed/Cargo.lock (RUSTSEC-2026-0386). Zgodne zakresy, bez zmian manifestów i gra/.

## KRYTERIA
K1: npm audit 0 zgłoszeń, cargo audit bez 0386. K2: tylko te pakiety i wymagane zależności w lockach. K3: bramki frontendu z harnessami jsdom (node --test, harness:i18n, harness:newgame, typecheck, check); cargo test/clippy --locked dla src-tauri i spike; cargo-locked-check; git diff --check.

## ALLOWLISTA
te trzy pliki lock, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
