# 00-dispatch — R-CLAUDE-D5-BARBARZYNCY-RUCH-20261231

TEMAT: R-CLAUDE-D5-BARBARZYNCY-RUCH-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 0b7ffe755f
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-barb, gałąź claude-wip/d5-barb

## GOAL
Poz. 153: 20 tur ruchu i ataków barbarzyńców port vs web na tych samych seedach; test wektorowy (pin 07d2fbd72). Najpierw istniejące testy (rozszerzyć, nie dublować). Obozy nie są w PlayableState (luka D6) - testować funkcje silnika i to, co istnieje.

## KRYTERIA
K1: wektory z uruchomionego kodu web (skrypt w repo testów); porównanie ruchu i ataku na kilku seedach albo jasne wskazanie, czego port nie ma (plik:linia). K2: różnice z plik:linia; bez zmian w src. K3: mutacja czerwieni; clippy/fmt 1.100.1, suite_guard, generate --check, git diff --check, check-new-code-en (nazwy i komentarze po angielsku).

## ALLOWLISTA
rust-port/engine/tests/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## Dopisek D5 (po r1), runda 2
BLOCK niezasadny: K1 od początku dopuszcza "albo jasne wskazanie, czego port nie ma (plik:linia)", nie potrzeba decyzji. Zrób wektory dla pojedynczej decyzji ruchu/ataku (funkcja web wyciągnięta przez AST jak w barbarian_camps_gen_web_vectors.mjs na claude-d5-obozy-fc; port: domain/barbarians.rs decide_barbarian_moves) na kilku seedach i scenariuszach, powtarzaną do 20 kroków tam, gdzie się da bez pełnej pętli tury; reszta (brak pętli tury, all-in, obce miasta) jako lista różnic plik:linia potwierdzona w kodzie.
