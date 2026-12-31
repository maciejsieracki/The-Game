STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PERSIST-CREDENTIALS-20261231
GOAL: Każdy actions/checkout, po którym żaden krok nie robi sieciowego git do origin, ma persist-credentials: false; wyjątki są jawne z powodem i pilnuje tego test w tools/.
ZMIANY/COMMIT: commit 4f98a3e10ebf0e0a8764cf59cdb6759d4900ab97 na gałęzi claude-wip/d5-persist (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-persist, baza d9f5d9ac43 = poprzedni commit Operatora).
  Allowlista: tools/ci-persist-credentials.mjs (regex NETWORK_GIT), tools/ci-persist-credentials.test.mjs (dwa nowe testy). Pliki dodane przez `git add` konkretnych ścieżek; bez gra/, bez .github/workflows/ (bez zmian w tej rundzie), bez WERSJE.md.
  Pozostaje niezacommitowany raport Operatora 10-operator-r1.md (świadomie, jak w jego notatce).
TESTY:
  PRZED (regex d9f5d9ac43): zweryfikowano, że stary regex NIE łapie: `git -c protocol.version=2 fetch origin main`, `git submodule update --init`, `git remote update`, `git lfs pull` (wszystkie false) oraz że łapie zwykłe `git fetch`.
  PO:
    - node --test tools/ci-persist-credentials.test.mjs: 11 tests, 11 pass, 0 fail.
      Nowe: "mutation: every network git form in a job without the token is red" (9 form: fetch, -c fetch, -C ... -c fetch, --git-dir fetch, ls-remote, submodule update, remote update, lfs pull, lfs fetch; każda czerwona) oraz "local git commands are not network steps" (archive, show, status, config bez fałszywego alarmu).
    - node tools/ci-persist-credentials.mjs: 0 violation(s), rc=0.
    - node --test tools/*.test.mjs tools/i18n/*.test.mjs: 726 tests, 726 pass, 0 fail, 0 skipped, 0 todo, rc=0.
    - actionlint .github/workflows/*.yml: rc=0 (bez zmian w workflow).
    - node tools/i18n/check-new-code-en.mjs --base be6aa18bd4c5315cdd44a3784865ebd0b5cef4fe: 0 hit(s), 300 linii, rc=0.
    - git diff --check d9f5d9ac43 HEAD: rc=0.
    - Rust/cargo: nie uruchamiano (zmiany tylko node). Nie utworzono CARGO_TARGET_DIR, nic do usunięcia. npm ci: nie uruchamiano (testy tools/ nie wymagają node_modules).
  Dowód czerwieni w CI: NIE wykonano (brak pushu; dział potwierdza po pushu).

ODPOWIEDZI NA ZARZUTY EVALUATORA:
  1. PRZYJMUJĘ — Regex NETWORK_GIT w d9f5d9ac43 nie łapał czterech form (sprawdzone komendą node na stałej z tego commita, wszystkie false). Poprawka w tools/ci-persist-credentials.mjs (linie 44-50): regex buduje się z opcji globalnych `(?:-[Cc]\s+\S+|--[\w-]+(?:=\S+)?)\s+` przed podkomendą, a podkomendy rozszerzono o `remote\s+update`, `submodule\s+update`, `lfs\s+(?:pull|fetch)`. Dowód testowy: tools/ci-persist-credentials.test.mjs, test "mutation: every network git form in a job without the token is red" (9 form, każda musi dać naruszenie); po poprawce node-probe zwraca true dla `git -c protocol.version=2 fetch`, `git submodule update --init`, `git remote update`, `git lfs pull`, `git --git-dir=.git fetch`, a false dla `git -C "$GITHUB_WORKSPACE" archive`. Test lokalnych poleceń ("local git commands are not network steps") potwierdza brak fałszywych alarmów. Wynik: 11/11 testów pliku, 726/726 całego zestawu.
  2. ODRZUCAM — Zarzut nie opisuje wady wytworu: nagłówek tools/ci-persist-credentials.mjs (linie 7-9) jawnie podaje ziarnistość joba: "The granularity is the job: a job that runs a network git command keeps the token for all of its checkouts, because a step may run after any of them." Test "the repository workflows pass the guard" i wyjątki TOKEN_EXCEPTIONS (linie 16-38) są zgodne z tą regułą. Zmiany nie wymaga. Uwaga informacyjna (nie zarzut): GOAL dispatchu mówi o "każdym checkout"; ścisła wersja per-checkout (token zostawiony tylko, gdy sieciowy krok występuje w tym jobie po danym checkoucie) byłaby dokładniejsza, ale w repo obecnie każdy z czterech jobów z wyjątkiem ma jeden checkout przed krokiem fetch, więc wynik jest identyczny. Czy zostać przy ziarnistości jobowej, to decyzja właściciela; nie blokuje PASS.

BLOKADY: brak w zakresie Obrony. Otwarte poza tematem: potwierdzenie w CI po pushu (dział); decyzja o pushu/merge.
  Uwaga dla orkiestratora: dispatch podawał trailer `Co-Authored-By: Claude <noreply@anthropic.com>`, a reguła atrybucji systemu wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano wariant systemowy (commit 4f98a3e10e). Do decyzji orkiestratora, czy to zmienić.
RUNDY: 1/10 (runda 1 Obrony; brak pętli, zarzuty zamknięte).
NASTĘPNY KROK: Evaluator (weryfikacja 4f98a3e10e: regex, dwa nowe testy, pełny zestaw) -> Final Control -> integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
