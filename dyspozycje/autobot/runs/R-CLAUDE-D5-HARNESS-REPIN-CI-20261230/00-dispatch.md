# 00-dispatch — R-CLAUDE-D5-HARNESS-REPIN-CI-20261230

TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: b26a56325f2764beceadc4d986d2fb9e2ebfb7b9
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-repin-ci, gałąź claude-wip/d5-repin-ci

## WYZWALACZ
Rejestr D5 poz. 55. Harnessy repin-ui2c/3b/3c/3d nie biegną w CI. Dopisane z poz. 54: harness nie klika „Utwórz grę”, więc nie porównuje parametrów startu (mutacje N1, N4 przeżywają), a porównania z bazą różnic (wpis nieaktualny, różnica spoza listy) pilnuje tylko sam harness.

## GOAL
Regresja wykrywana przez repin-ui2c/3b/3c/3d czerwieni CI, a porównanie z bazą różnic ma własny test jednostkowy.

## KRYTERIA
- Z1: pomiar: czas i wynik każdego harnessu na bazie, czego potrzebuje (piny z .github/scripts/web-pins.tsv, Chromium), czy jest deterministyczny (2 przebiegi). Harness czerwony na bazie: ustal przyczynę i nazwij, nie poprawiaj oczekiwań bez dowodu.
- Z2: krok albo job w frontend-v2.yml (lub osobny job) z progiem czasu uzasadnionym pomiarem; paths obejmują to, co czytają (strażnik check-frontend-ci-paths i web-pins zielone).
- Z3: test jednostkowy porównania z bazą różnic: wpis nieaktualny i różnica spoza listy czerwienią.
- Z4: parametry startu („Utwórz grę”): dodaj porównanie, jeśli mieści się w allowliście; inaczej opisz, czego brakuje. Mutacje N1, N4 z poz. 54 mają czerwienić po zmianie.
- Z5: node --test tools/*.test.mjs tools/i18n/*.test.mjs, testy frontendu dla zmienionych narzędzi, strażniki workflow, mapa bramek, actionlint, KOD-EN z --base <BAZA>, git diff --check zielone.

## ALLOWLISTA
src-tauri/frontend-v2/tools/dom-harness/**, src-tauri/frontend-v2/package.json (tylko skrypty), .github/workflows/frontend-v2.yml, .github/scripts/web-pins.tsv, tools/bramki-przed-push.map.json, katalog runu. Bez zmian w kodzie aplikacji. Komentarze po angielsku.

## PLAN TESTÓW
Z1, Z3, Z4, Z5. Cargo niepotrzebne.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Harness zielony przy zerze porównanych przypadków nic nie znaczy: podawaj liczbę scenariuszy i różnic.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK 2026-12-30, RUNDA 2 (czerwone CI)
Run 52827421726 (frontend-v2, -fc 02d6c6530), krok repin: ui3b „BAZA-ODSTEPSTW: zaobserwowano=36 dopasowano=26 nieoczekiwanych=10 nieaktualnych=9”; wpisy PIX ng-k4-* i siege-*. Lokalnie zielone. Log: gh api repos/maciejsieracki/the-game/actions/runs/52827421726/jobs, potem actions/jobs/<id>/logs (kopia: /tmp/claude-0/s/978716030049/scratchpad/fe55.log).
Zadanie: ustal przyczynę z dowodem (np. NIEOCZEKIWANA i NIEAKTUALNY-WPIS mają ten sam klucz: czym się różnią pola; różnica Chromium/fontów runnera wobec lokalnej). Popraw tak, żeby krok dawał ten sam wynik lokalnie i na runnerze i nadal czerwieniał na prawdziwe odstępstwo. Zakazane: wyłączanie kroku, continue-on-error, szeroka tolerancja, wpisywanie różnic do bazy bez wyjaśnienia. Jeśli zrzutów PIX nie da się uczynić przenośnymi, rozdziel: to, co przenośne (WEKTOR/asercje), bramkuje w CI, a PIX raportowany z jawnym powodem i testem. Sprawdź też pozostałe ui2c, ui3c, ui3d: czy krok w ogóle do nich doszedł w CI (jeśli nie, zmierz). Baza zakresu r2: 308c7182cd84a4fdb9183e577d0bf548a59b907e.
