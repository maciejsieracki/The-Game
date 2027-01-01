# 00-dispatch — R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231

TEMAT: R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 6535a2ac7c
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-prof, gałąź claude-wip/d5-prof

## GOAL
Poz. 143: profilowanie obliczeń silnika w teście p6_k5loop_wiring_a_pin (165–178 s CPU) i przyspieszenie BEZ zmiany wyników.

## KRYTERIA
K1: profil (perf/samply albo próbkowanie gdb), gorące funkcje z plik:linia i udziałem czasu.
K2: przyspieszenie, które nie zmienia żadnego wyniku: wektory parytetu z webem i test determinizmu identyczne bit w bit (kolejność iteracji, RNG i kolejność operacji zmiennoprzecinkowych bez zmian). Bez #[ignore], bez ucinania seedów/tur. Jeśli zysk bez zmiany wyników jest niemożliwy, pokaż to liczbami.
K3: pomiar przed/po w tych samych warunkach (user), cargo test dotkniętych celów, clippy -D warnings, fmt zielone; mutacja w zoptymalizowanym miejscu czerwieni test parytetu.

## ALLOWLISTA
rust-port/engine/src/** (tylko optymalizacja bez zmiany zachowania), katalog runu. Inne działy (D6) zmieniają zasady gry: diff mały i miejscowy.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## Dopisek r3 (rozstrzygnięcie D5)
Allowlista tego tematu obejmuje także rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs w zakresie dodanego testu determinizmu (K2 go wymaga). To uzupełnienie dispatchu działu, nie decyzja właściciela.
