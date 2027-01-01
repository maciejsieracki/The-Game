# 00-dispatch — R-CLAUDE-D5-BRAMKI-STRAZNIK-JEZYKA-SCALENIA-20270101

TEMAT: R-CLAUDE-D5-BRAMKI-STRAZNIK-JEZYKA-SCALENIA-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: eea53b98c5782ee696548ca48dadeaad978c273e
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-sjsc, gałąź claude-wip/d5-sjsc

GOAL: Poz. 202: strażnik języka (tools/i18n/check-new-code-en.mjs) w bramkach przed pushem (tools/bramki-przed-push) liczy też linie wniesione scaleniem z gałęzi claude-*, tak jak CI (--unlinted-ref).
KRYTERIA:
K1. Odtworzyć różnicę CI vs bramki na przykładzie: scalenie gałęzi claude-* z polską linią w nowym kodzie; przed zmianą bramki przepuszczają, CI czerwone; po zmianie bramki czerwienieją.
K2. Bramki używają tej samej logiki i argumentów co workflow CI (przeczytać z .github/workflows, nie zgadywać). Bez zmiany progów i bez zmiany samego znaczenia strażnika.
K3. Test automatyczny czerwieniejący po cofnięciu zmiany; node --test tools/*.test.mjs zielone; git diff --check czysto.
ALLOWLISTA: tools/bramki-przed-push*, tools/i18n/** (tylko jeśli konieczne), testy tych narzędzi, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
