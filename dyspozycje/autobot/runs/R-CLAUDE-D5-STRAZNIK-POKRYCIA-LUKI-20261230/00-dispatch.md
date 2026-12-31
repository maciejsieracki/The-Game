# 00-dispatch — R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230

TEMAT: R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 57157e176f7af333d45f2812c66a6dd808360f3a
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-straznik-luki, gałąź claude-wip/d5-straznik-luki

## WYZWALACZ
Rejestr D5 poz. 95. Strażnik fmt/Clippy/testów może uznać za pokrycie krok, który nie potrafi zaczerwienić CI: reguła fmt i Clippy pomija continue-on-error (tools/rust-lint-coverage.mjs:120), a reguła testów pomija „|| true” (nota N1 w 17-final-control-r2.md poz. 72).

## GOAL
Krok, którego porażka nie czerwieni CI, nie liczy się jako pokrycie fmt, Clippy ani testów.

## KRYTERIA
- P1: spis sposobów, w jakie krok w workflow może nie zaczerwienić CI (continue-on-error na kroku i jobie, „|| true”, „; true”, „set +e”, potok bez pipefail, if: false i inne), z przykładem; które z nich strażnik dziś przepuszcza, zmierzone próbkami.
- P2: strażnik odrzuca je dla fmt, Clippy i testów, z komunikatem wskazującym plik, krok i powód. Bez fałszywych alarmów na obecnych workflow (przebieg na wip zielony); uzasadnione wyjątki tylko jawne.
- P3: test z próbką na każdy sposób z P1; mutacja prawdziwego workflow czerwieni.
- P4: node --test tools/*.test.mjs tools/i18n/*.test.mjs, strażniki workflow, actionlint, KOD-EN z --base 57157e176f7af333d45f2812c66a6dd808360f3a, git diff --check zielone.

## ALLOWLISTA
tools/rust-lint-coverage.mjs i jego test, katalog runu. Workflow bez zmian. Komentarze po angielsku.

## PLAN TESTÓW
P1–P4. Cargo niepotrzebne.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Strażnik zielony na obecnych workflow niczego nie dowodzi; każdy sposób z P1 musi mieć próbkę, która go czerwieni.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
