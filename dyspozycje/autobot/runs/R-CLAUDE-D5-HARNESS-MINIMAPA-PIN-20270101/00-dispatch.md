# 00-dispatch — R-CLAUDE-D5-HARNESS-MINIMAPA-PIN-20270101

TEMAT: R-CLAUDE-D5-HARNESS-MINIMAPA-PIN-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 92c0d6b7c6f4e62d7fcc0c81d3adc7072cb17d3b
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-mmap, gałąź claude-wip/d5-mmap

GOAL: Poz. 206: 2 różnice wywołań canvas w minimapie (src-tauri/frontend-v2/src/ui/minimapHud.ts:315) na starym pinie: przełączyć harness na pin web 07d2fbd72.
KRYTERIA:
K1. Odtworzyć 2 różnice (komenda, komunikat) przed zmianą, na obecnym pinie harnessu.
K2. Harness na pinie 07d2fbd72 zielony bez osłabiania asercji; jeśli na 07d2fbd72 zostaje różnica, port ma iść za webem (dozwolona zmiana minimapHud.ts i testów) albo, gdy potrzeba plików poza allowlistą, BLOCK z listą. Mutanty/kontrole negatywne nadal czerwienieją.
K3. Pin i krok CI zgodne ze strażnikami; node --test narzędzi zielone; git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: src-tauri/frontend-v2/tools/**, src-tauri/frontend-v2/src/ui/minimapHud.ts i jego testy, tools/**, .github/** (tylko pin/krok tego harnessu), katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
