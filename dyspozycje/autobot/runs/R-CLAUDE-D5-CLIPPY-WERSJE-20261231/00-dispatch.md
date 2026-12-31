# 00-dispatch — R-CLAUDE-D5-CLIPPY-WERSJE-20261231

TEMAT: R-CLAUDE-D5-CLIPPY-WERSJE-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 5c0d709ef8
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-clippy-w, gałąź claude-wip/d5-clippy-w

## GOAL
Poz. 159: needless_range_loop w rust-port/renderer/tests/cities_revolt_web.rs (ok. linia 230) na lokalnym clippy 1.97 (1.100.1 zielony): usunąć ostrzeżenie bez #[allow] na poziomie crate i opisać, którą wersję przypina CI.

## KRYTERIA
K1: clippy 1.97 i +1.100.1 z -D warnings zielone dla renderera (all-targets, z cechą gpu i bez). K2: test zmienionego pliku przechodzi z tą samą liczbą asercji/przypadków. K3: fmt, git diff --check, check-new-code-en.

## ALLOWLISTA
ten plik testu, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
