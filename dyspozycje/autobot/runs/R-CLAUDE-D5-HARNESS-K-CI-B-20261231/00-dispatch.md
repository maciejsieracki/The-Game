# 00-dispatch — R-CLAUDE-D5-HARNESS-K-CI-B-20261231

TEMAT: R-CLAUDE-D5-HARNESS-K-CI-B-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: ab1d44961d0fa2599990249740d0b0a2d7e39340
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-harness-kb, gałąź claude-wip/d5-harness-kb

## GOAL
Harnessy run-k06a…run-k09b i run-tile-yield (spis w src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json) biegną w CI, a ich wyjątki są usunięte.
Baza to -fc pozycji 124 (HARNESS-K-CI-A, jeszcze niescalona); wzorzec kroku i opisu wyjątku jak tam. Integracja po 124.

## KRYTERIA KOŃCA
- K1: spis tych harnessów z listy wyjątków i lokalny wynik każdego PRZED (kod wyjścia, czas), z pinem z nagłówka harnessu.
- K2: każdy zielony biegnie w jobie frontend-v2 jawnym wywołaniem widzianym przez check-dom-harness-ci.mjs; wyjątek usunięty. Czerwonego nie "naprawiać" zmianą progu, pinu ani oczekiwań: zostaje wyjątek z dokładnym powodem i linią błędu.
- K3: dodatkowy czas joba zmierzony; timeout z zapasem.
- K4: node tools/check-dom-harness-ci.mjs i jego test, actionlint, node --test tools/*.test.mjs tools/i18n/*.test.mjs, check-new-code-en --base <BAZA> (komentarze i nazwy kroków po angielsku), git diff --check.

## ALLOWLISTA
.github/workflows/frontend-v2.yml, src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json, src-tauri/frontend-v2/package.json (tylko skrypty), tools/bramki-przed-push.map.json, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK działu (po rundzie 1, 2026-12-31) — sprawa techniczna, wariant (a)
Nagłówek run-k08c-podzial-pin.mjs podaje nieaktualny pin (edb8fb56), a harness jest napisany i zielony przy 9b019a7d8. Allowlista rozszerzona WYŁĄCZNIE o komentarz nagłówkowy tego pliku (linia z nazwą pinu): poprawić na 9b019a7d8. Kodu, zakresów i oczekiwań harnessu nie zmieniać. Komentarz pozostaje w języku, w którym jest; jeśli check-new-code-en go zgłosi, przepisać tę linię po angielsku.
Numeracja rund: limit 10 (decyzja właściciela w sesji D5).

## DOPISEK działu (po obronie rundy 2, 2026-12-31) — rozstrzygnięcia
- Pkt 2 (trailer): istniejące commity zostają bez zmian; to nie jest wada tematu i nie wymaga amend.
- Pkt 4 (nagłówki 15 czerwonych harnessów): wariant (b) — nie ruszać w tym temacie; należą do ewentualnego tematu repinu.
Obie sprawy są zamknięte, nie są decyzją człowieka. Następny etap: Final Control.
