# 00-dispatch — R-CLAUDE-D5-CI-LOGICZAS-WIP-20261231

TEMAT: R-CLAUDE-D5-CI-LOGICZAS-WIP-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 240e474151
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-lcw, gałąź claude-wip/d5-lcw

## GOAL
PILNE (orkiestrator): rust-port-wip/claude-d5-logiczas-fc (baza tej gałęzi) konfliktuje z wip 7605f5f77 (partia 10: hka, anul, p10) w .github/workflows/frontend-v2.yml i tools/bramki-przed-push.test.mjs. Scalić 7605f5f77 tutaj i rozwiązać.

## KRYTERIA
K1: `git merge --no-ff 7605f5f77` w worktree (bez rebase); obie strony zachowane w całości (logi przy failure(), joby linux-slow/windows-slow, grupy concurrency z github.sha na wip także w nowych jobach/workflowach, kroki i strażnik K2 pin z partii 10).
K2: każde polecenie testowe z partii 10 w workflowach owinięte run-logged.sh tam, gdzie wymaga tego tools/ci-logi-guard.mjs; guard rc=0.
K3: actionlint rc=0, wszystkie tools/**/*.test.mjs zielone (z src-tauri/frontend-v2/tools po npm ci, które czytają workflowy), rust-testy-po-lint i ci-persist-credentials 0, suite_guard zielony; bramki-przed-push nie traci sprawdzeń względem sumy obu stron.
K4: merge-tree z origin/rust-port-wip/civ3-claude-20261220 bez konfliktów.

## ALLOWLISTA
.github/**, tools/**, rust-port/engine/tests/suite_guard.rs, pliki wchodzące z merge, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## Dopisek (rozstrzygnięcie D5 po obronie r2)
1. Test B1 zastąpiony przez politykę D5-165 z wip (już scaloną przez orkiestratora): zaakceptowane, to nie utrata pokrycia.
2. Trailer: oba warianty Co-Authored-By w historii są dopuszczalne; historii nie przepisujemy.
Żadna z tych spraw nie wymaga decyzji właściciela.
