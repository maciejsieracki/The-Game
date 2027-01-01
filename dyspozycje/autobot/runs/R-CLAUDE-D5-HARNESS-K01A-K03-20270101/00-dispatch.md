# 00-dispatch — R-CLAUDE-D5-HARNESS-K01A-K03-20270101

TEMAT: R-CLAUDE-D5-HARNESS-K01A-K03-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 6ffc27538e
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k01a, gałąź claude-wip/d5-k01a

## GOAL
Poz. 169: naprawić czerwone run-k01a i run-k03-units (pozostałość D5-144) albo nazwać przyczynę i właściciela.

## KRYTERIA
K1: przyczyna plik:linia dla każdego (atrapa/harness czy port).
K2: błędy harnessu w tools; różnice portu od weba (pin harnessu) spoza rejestru odstępstw: port 1:1; zatwierdzone odstępstwa przez k-odstepstwa.mjs lub różnicę założoną w harnessie, nigdy przez cofanie decyzji właściciela (REJESTR-RUST.md:4233). Zielone wpięte w CI (run-logged.sh) z bramką w tools/bramki-przed-push.map.json, wyjątki usunięte.
K3: tools/**/*.test.mjs, frontend-v2 tools, check-dom-harness-ci, actionlint zielone; mutacja czerwieni; bramka języka 0 trafień.

## ALLOWLISTA
src-tauri/frontend-v2/tools/**, src-tauri/frontend-v2/src/ui/**, locales/**, tools/**, .github/workflows/frontend-v2.yml, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
