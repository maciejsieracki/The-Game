# 00-dispatch — R-CLAUDE-D5-TESTY-DATA-STREFA-20261231

TEMAT: R-CLAUDE-D5-TESTY-DATA-STREFA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 910c15ff53
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-tdat, gałąź claude-wip/d5-tdat

## GOAL
Poz. 198: testy zależne od daty, strefy czasowej i locale (jak perf-report-pl-en, czerwony w dniach 1-9 miesiąca).

## KRYTERIA
K1: uruchom testy node (tools/** i src-tauri/frontend-v2 src+tools) pod sztucznymi datami (dzień 1 i 28, miesiąc 1 i 12, koniec roku, 23:59 i 00:00), strefami TZ (UTC, Pacific/Kiritimati, America/Adak) i LANG/LC_ALL (C, pl_PL, en_US); lista czerwonych z plik:linia. Poprawka perf-report jest w gałęzi hkbm (może już na wip): nie dubluj.
K2: napraw testy (nie produkt), bez osłabiania asercji; mutacja czerwieni.
K3: testy zielone w normalnych warunkach i pod każdą z kombinacji, które czerwieniły.

## ALLOWLISTA
pliki testów (*.test.mjs, *.test.sh) w tools/** i src-tauri/frontend-v2/{src,tools}/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
