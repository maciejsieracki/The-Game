# 00-dispatch — R-CLAUDE-D5-CI-TESTY-TOOLS-20261230

TEMAT: R-CLAUDE-D5-CI-TESTY-TOOLS-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: f690d5664bb2f57d88b780124c50a45bcef35382
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-testy-tools, gałąź claude-wip/d5-testy-tools

## WYZWALACZ
Rejestr D5 poz. 99, zlecenie orkiestratora z 2026-12-25. Testy strażników tools/*.test.mjs nie wszystkie biegną w CI. Według działu 6 plików nie jest wymienionych w żadnym workflow: check-web-compare-high, ci-raport, gpu3d-czasy, tauri-windows-check, web-compare-lokalnie, web-compare-podsumowanie. Zepsucie takiego strażnika wychodzi dopiero lokalnie.

## GOAL
Każdy plik tools/*.test.mjs i tools/i18n/*.test.mjs biegnie w CI przy zmianie, która może go zepsuć, a nowy plik testu wchodzi do CI sam.

## KRYTERIA
- J1: spis wszystkich plików testów w tools/ (także podkatalogi, np. native-harness): gdzie dziś biegną w CI (plik:linia), co czytają z repo spoza tools/, czego potrzebują (git, pełna historia, actionlint, sieć), czas każdego.
- J2: jeden krok lub job uruchamia wszystkie pliki tools/*.test.mjs i tools/i18n/*.test.mjs po wzorcu, nie po liście. Uzasadnij wybór workflow. Uwaga: code-language.yml ma timeout 5 min i jest blokujący; nie wydłużaj go bez pomiaru.
- J3: wyzwalacze paths obejmują to, co te testy czytają (workflow, locales, Cargo.toml, src-tauri, rust-port…). Jeśli lista byłaby długa, zdecyduj i uzasadnij pomiarem kosztu, czy job ma biec bez paths. Zmiana pliku czytanego przez test nie może ominąć joba.
- J4: kontrola, że żaden plik nie został pominięty: liczba uruchomionych plików = liczba plików w repo, a 0 dopasowań czerwieni.
- J5: ujawnij podwójne wykonania po zmianie (testy, które już biegną gdzie indziej). Usuń powtórkę tylko tam, gdzie wyzwalacz nowego joba ją w pełni pokrywa; inaczej zostaw i zapisz.
- J6: mapa bramek (test K2), strażniki workflow i actionlint zgodne; nowy workflow, jeśli powstanie, ma permissions contents: read, concurrency i timeout z pomiaru.
- J7: mutacje: zepsuty strażnik (np. usunięcie --all-targets z tauri-windows-check.yml) czerwieni uruchomiony lokalnie krok; nowy plik *.test.mjs z błędem też, bez zmiany workflow.
- J8: `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, actionlint, KOD-EN z `--base f690d5664bb2f57d88b780124c50a45bcef35382`, `git diff --check` zielone.

## ALLOWLISTA
Jeden workflow w .github/workflows (istniejący albo nowy), tools/bramki-przed-push.map.json, istniejący strażnik w tools/ i test (tylko gdy potrzebny do J4), katalog runu; usunięcie powtórki z J5 w innym workflow tylko z uzasadnieniem. Treści testów i progów nie zmieniaj. tauri-gpu3d.yml zmienia równolegle poz. 84, a check-new-code-en poz. 97: nie dotykaj tych plików. Komentarze po angielsku.

## PLAN TESTÓW
J2–J4 i J7 przez uruchomienie treści kroku lokalnie w świeżym klonie płytkim, takim jak w CI (fetch-depth jak w workflow). Cargo niepotrzebne.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
`node --test` ze wzorcem bez dopasowań albo z pominiętymi testami może być zielone. Podaj liczbę plików, testów i pominięć z logu, a pominięcia nazwij.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
