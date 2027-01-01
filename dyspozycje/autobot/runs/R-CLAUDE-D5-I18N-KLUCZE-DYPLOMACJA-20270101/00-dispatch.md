# 00-dispatch — R-CLAUDE-D5-I18N-KLUCZE-DYPLOMACJA-20270101

TEMAT: R-CLAUDE-D5-I18N-KLUCZE-DYPLOMACJA-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: dcc58aa69ea6f2e0ad54d2482fb5322430cbbcce
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-idyp, gałąź claude-wip/d5-idyp

GOAL: Poz. 215 (od D3-41): dodać brakujące klucze i18n diplomacy.basket.gift_needs_give_item i diplomacy.basket.trade_needs_any_item, teksty PL 1:1 z weba (pin 07d2fbd72), EN zgodnie z zasadami katalogu.
KRYTERIA:
K1. Wskazać w pinie plik:linia obu tekstów i miejsce użycia kluczy w porcie (silnik/most/UI). Teksty PL bajt w bajt z webem (parametry zachowane).
K2. Klucze we wszystkich katalogach wymaganych przez strażników i18n (PL/EN, parytet), testy i18n i node --test zielone; test czerwienieje po usunięciu klucza. Jeśli wyświetlenie wymaga zmiany w Rust lub src/controller — zgłosić BLOCK z dokładną listą, nie ruszać.
K3. git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: katalogi locales/Fluent i ich testy, src-tauri/frontend-v2/src/i18n*, src-tauri/frontend-v2/tools/**, tools/i18n/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
